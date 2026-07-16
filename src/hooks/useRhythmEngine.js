import { useCallback, useEffect, useRef, useState } from 'react';
import { useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Audio } from 'expo-av';

import {
  APPROACH_MS,
  FADE_OUT_AT,
  FADE_OUT_MS,
  HIT_WINDOW_MS,
  LEVEL_ONE_BEATMAP,
  MAX_LIVES,
  PHASES,
  SLIDE_EXTRA_MS,
  SLIDE_LATE_MS,
  VICTORY_AT,
} from '../data/levelOneBeatmap';

const MUSIC = require('../../assets/audio/theory_of_everything_2.mp3');

const now = () =>
  global.performance && global.performance.now ? global.performance.now() : Date.now();

/**
 * Moteur de rythme (runner hardcore). Input n'importe ou sur l'ecran :
 *  - registerTap()       : Lame (tap) / Egide (double-tap)
 *  - registerSlide(dir)  : Glissement directionnel ('up'|'down'|'left'|'right')
 * Systeme de vies, phases (biomes), jalons, SharedValues UI.
 */
export default function useRhythmEngine({
  beatmap = LEVEL_ONE_BEATMAP,
  // Overrides pour les niveaux communautaires (defauts = campagne).
  music = MUSIC,
  endMs = VICTORY_AT,
  fadeOutAt = FADE_OUT_AT,
  phases = PHASES,
  onReady,
  onNoteResult,
  onMiss,
  onLifeChange,
  onGameOver,
  onVictory,
  onPhaseChange,
  onFade,
  onComboChange,
  onDoubleStep, // 1re pression validee sur une note double_tap (feedback UI)
  hitTest, // (note, x, y) => bool : le tap doit toucher le BOUTON de la note
} = {}) {
  const songTime = useSharedValue(0);
  const shake = useSharedValue(0);
  const flash = useSharedValue(0);
  const shockwave = useSharedValue(0);

  const [status, setStatus] = useState('idle');

  const soundRef = useRef(null);
  const rafRef = useRef(null);
  const startRef = useRef(0);
  const offsetRef = useRef(0);
  const cursorRef = useRef(0);
  const statusRef = useRef('idle');
  const dtCountRef = useRef(0);
  const flagsRef = useRef({ phase: -1, fade: false, victory: false });
  const comboRef = useRef(0);
  const livesRef = useRef(MAX_LIVES);
  // Deux pistes : la sequence principale (taps/doubles, cursor + vies) et les
  // slides-decor BONUS (faisables a tout moment, jamais penalisants).
  const tracksRef = useRef({ src: null, main: [], bonus: [] });
  const bonusCursorRef = useRef(0);
  const bonusDoneRef = useRef(new Set());

  const setStatusSafe = (s) => {
    statusRef.current = s;
    setStatus(s);
  };
  if (tracksRef.current.src !== beatmap) {
    tracksRef.current = {
      src: beatmap,
      main: beatmap.filter((n) => n.type !== 'slide'),
      bonus: beatmap.filter((n) => n.type === 'slide'),
    };
  }

  const currentTimeMs = useCallback(() => now() - startRef.current + offsetRef.current, []);

  const onPlaybackStatus = useCallback((s) => {
    if (!s || !s.isLoaded || statusRef.current !== 'playing') return;
    if (typeof s.positionMillis !== 'number') return;
    const diff = s.positionMillis - currentTimeMs();
    if (Math.abs(diff) > 90) offsetRef.current += diff;
    else offsetRef.current += diff * 0.08;
  }, [currentTimeMs]);

  const load = useCallback(async () => {
    try {
      setStatusSafe('loading');
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false, shouldDuckAndroid: true });
      const { sound } = await Audio.Sound.createAsync(
        music,
        { shouldPlay: false, volume: 1.0, progressUpdateIntervalMillis: 200 },
        onPlaybackStatus
      );
      soundRef.current = sound;
      setStatusSafe('ready');
      onReady && onReady();
    } catch (e) {
      console.warn('[useRhythmEngine] audio non charge :', e);
      setStatusSafe('ready');
      onReady && onReady();
    }
  }, [onReady, onPlaybackStatus]);

  useEffect(() => {
    load();
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tick = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    const cur = currentTimeMs();
    songTime.value = cur;

    const notes = tracksRef.current.main;

    // Slides-decor bonus : expiration SILENCIEUSE (pas de vie, pas de combo).
    const bonus = tracksRef.current.bonus;
    while (bonusCursorRef.current < bonus.length) {
      const b = bonus[bonusCursorRef.current];
      if (bonusDoneRef.current.has(b.id) || cur > b.timeMs + SLIDE_LATE_MS) {
        bonusCursorRef.current += 1;
      } else {
        break;
      }
    }

    const phase = phases.find((p) => cur >= p.startMs && cur < p.endMs);
    if (phase && flagsRef.current.phase !== phase.id) {
      flagsRef.current.phase = phase.id;
      onPhaseChange && onPhaseChange(phase);
    }
    if (!flagsRef.current.fade && cur >= fadeOutAt) {
      flagsRef.current.fade = true;
      onFade && onFade();
      fadeOut();
    }
    if (!flagsRef.current.victory && cur >= endMs) {
      flagsRef.current.victory = true;
      triggerVictory();
      return;
    }

    const cursor = cursorRef.current;
    if (cursor < notes.length) {
      const nt = notes[cursor];
      if (cur > nt.timeMs + HIT_WINDOW_MS) {
        cursorRef.current += 1;
        dtCountRef.current = 0;
        comboRef.current = 0;
        onComboChange && onComboChange(0);
        onMiss && onMiss(nt);
        loseLife();
      }
    }

    if (statusRef.current === 'playing') rafRef.current = requestAnimationFrame(tick);
  }, [currentTimeMs]);

  const currentNote = () => {
    const notes = tracksRef.current.main;
    const c = cursorRef.current;
    return c < notes.length ? notes[c] : null;
  };

  const registerTap = useCallback((x, y) => {
    if (statusRef.current !== 'playing') return;
    const note = currentNote();
    if (!note) return;
    // Plus de fenetre de timing : seul l'ORDRE compte. La note courante se
    // resout des qu'on la joue, meme en avance (trop tard = miss via le tick).
    // En revanche le tap doit TOUCHER le bouton (hitTest fourni par l'ecran).
    if (hitTest && typeof x === 'number' && !hitTest(note, x, y)) return;

    if (note.type === 'tap') {
      resolvePerfect(note);
      return;
    }
    if (note.type === 'double_tap') {
      dtCountRef.current += 1;
      flash.value = 0;
      flash.value = withSequence(withTiming(0.5, { duration: 40 }), withTiming(0, { duration: 120 }));
      if (dtCountRef.current >= 2) {
        dtCountRef.current = 0;
        resolvePerfect(note);
      } else {
        onDoubleStep && onDoubleStep(note, dtCountRef.current);
      }
    }
    // slide : ignore les taps.
  }, []);

  const registerSlide = useCallback((dir) => {
    if (statusRef.current !== 'playing') return;
    const cur = currentTimeMs();
    const bonus = tracksRef.current.bonus;
    // Slides-decor BONUS : hors sequence, faisables a TOUT MOMENT tant qu'ils
    // sont visibles. On resout le premier actif dont la direction correspond.
    for (let i = bonusCursorRef.current; i < bonus.length; i += 1) {
      const b = bonus[i];
      if (bonusDoneRef.current.has(b.id)) continue;
      if (cur < b.timeMs - APPROACH_MS - SLIDE_EXTRA_MS) break; // pas encore visible
      if (cur > b.timeMs + SLIDE_LATE_MS) continue;
      if (b.dir && dir && b.dir !== dir) continue; // mauvaise direction : suivant
      bonusDoneRef.current.add(b.id);
      comboRef.current += 1;
      onComboChange && onComboChange(comboRef.current);
      flash.value = 0;
      flash.value = withSequence(withTiming(1, { duration: 50 }), withTiming(0, { duration: 160 }));
      onNoteResult && onNoteResult(b, 'perfect');
      return;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTimeMs]);

  const resolvePerfect = (note) => {
    cursorRef.current += 1;
    dtCountRef.current = 0;
    comboRef.current += 1;
    onComboChange && onComboChange(comboRef.current);
    flash.value = 0;
    flash.value = withSequence(withTiming(1, { duration: 50 }), withTiming(0, { duration: 160 }));
    onNoteResult && onNoteResult(note, 'perfect');
  };

  const loseLife = () => {
    livesRef.current -= 1;
    onLifeChange && onLifeChange(Math.max(0, livesRef.current));
    shake.value = withSequence(withTiming(10, { duration: 60 }), withTiming(0, { duration: 240 }));
    if (livesRef.current <= 0) gameOver('no_lives');
  };

  const fadeOut = useCallback(() => {
    const snd = soundRef.current;
    if (!snd) return;
    const steps = 24;
    let i = 0;
    const iv = setInterval(async () => {
      i += 1;
      try {
        await snd.setVolumeAsync(Math.max(0, 1 - i / steps));
      } catch (e) {}
      if (i >= steps) clearInterval(iv);
    }, FADE_OUT_MS / steps);
  }, []);

  const triggerVictory = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    setStatusSafe('victory');
    const snd = soundRef.current;
    if (snd) snd.stopAsync().catch(() => {});
    onVictory && onVictory();
  }, [onVictory]);

  const gameOver = useCallback((reason) => {
    if (statusRef.current !== 'playing') return;
    cancelAnimationFrame(rafRef.current);
    setStatusSafe('gameover');
    const snd = soundRef.current;
    if (snd) snd.stopAsync().catch(() => {});
    shake.value = withSequence(withTiming(14, { duration: 60 }), withTiming(0, { duration: 260 }));
    onGameOver && onGameOver(reason);
  }, [onGameOver]);

  const resetState = () => {
    cancelAnimationFrame(rafRef.current);
    cursorRef.current = 0;
    bonusCursorRef.current = 0;
    bonusDoneRef.current = new Set();
    dtCountRef.current = 0;
    comboRef.current = 0;
    livesRef.current = MAX_LIVES;
    flagsRef.current = { phase: -1, fade: false, victory: false };
    offsetRef.current = 0;
    songTime.value = 0;
    shake.value = 0;
    flash.value = 0;
    shockwave.value = 0;
    onComboChange && onComboChange(0);
    onLifeChange && onLifeChange(MAX_LIVES);
  };

  const start = useCallback(async () => {
    resetState();
    const snd = soundRef.current;
    try {
      if (snd) {
        await snd.setVolumeAsync(1.0);
        await snd.setPositionAsync(0);
        await snd.playAsync();
      }
    } catch (e) {
      console.warn('[useRhythmEngine] lecture impossible :', e);
    }
    startRef.current = now();
    setStatusSafe('playing');
    rafRef.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const restart = useCallback(() => start(), [start]);
  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const snd = soundRef.current;
    if (snd) snd.stopAsync().catch(() => {});
    setStatusSafe('ready');
  }, []);

  return {
    songTime,
    shake,
    flash,
    shockwave,
    status,
    start,
    restart,
    stop,
    registerTap,
    registerSlide,
  };
}
