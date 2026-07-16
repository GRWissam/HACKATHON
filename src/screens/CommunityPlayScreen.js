import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, Text, Dimensions, Pressable } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  runOnJS,
  Easing,
} from 'react-native-reanimated';

import useRhythmEngine from '../hooks/useRhythmEngine';
import {
  APPROACH_MS,
  HIT_WINDOW_MS,
  SLIDE_EXTRA_MS,
  SLIDE_LATE_MS,
} from '../data/levelOneBeatmap';
import { PALETTE } from '../theme/colors';
import { themeForPhase, noteColor } from '../theme/themes';
import ParallaxBackground, { GROUND_RATIO } from '../components/ParallaxBackground';
import DecorEvents, { useDecorRig } from '../components/DecorEvents';
import Knight from '../components/Knight';
import OsuHitObject from '../components/OsuHitObject';
import OsuSlider from '../components/OsuSlider';
import HitBurst from '../components/HitBurst';
import ComboMeter from '../components/ComboMeter';
import LevelProgress from '../components/LevelProgress';
import FlyingLife from '../components/FlyingLife';
import { Particles } from '../components/Particles';
import { musicById } from '../data/musicLibrary';
import { registerPlay } from '../data/communityStore';

const { width: W, height: H } = Dimensions.get('window');
const GROUND_Y = H * GROUND_RATIO;

const KNIGHT_W = W * 0.28;
const KNIGHT_H = (KNIGHT_W * 240) / 170;
const KNIGHT_LEFT = W * 0.08;
const KNIGHT_TOP = GROUND_Y - KNIGHT_H + 12;

// Zone de jeu des cercles OSU (comme la campagne).
const PF = { x0: W * 0.22, x1: W * 0.94, y0: H * 0.14, y1: H * 0.6 };
const sx = (n) => PF.x0 + n.nx * (PF.x1 - PF.x0);
const sy = (n) => PF.y0 + n.ny * (PF.y1 - PF.y0);

// Visee obligatoire : memes regles que la campagne (petite zone de tolerance).
const TAP_HIT_R = 82;
const DOUBLE_HIT_R = 108;
const noteHitTest = (note, x, y) => {
  if (note.type === 'slide') return true; // geste directionnel : pas de visee
  const r = note.type === 'double_tap' ? DOUBLE_HIT_R : TAP_HIT_R;
  return Math.hypot(sx(note) - x, sy(note) - y) <= r;
};

const SCROLL_SPEED = 0.1;

/**
 * Gameplay des niveaux COMMUNAUTAIRES : version allegee de la campagne.
 * Un seul biome (celui choisi par le createur), pas d'ennemi scenarise —
 * le chevalier court, frappe les notes, et les slides font jaillir les
 * assets de decor poses dans l'editeur.
 */
export default function CommunityPlayScreen({ level, onExit }) {
  const theme = themeForPhase(level.themeId);
  const music = musicById(level.musicId);

  const [combo, setCombo] = useState(0);
  const [activeNotes, setActiveNotes] = useState([]);
  const [bursts, setBursts] = useState([]);
  const [outcome, setOutcome] = useState(null); // null | 'won' | 'lost'
  // Pressions validees sur les notes doubles (id -> 1) : fait retrecir le cercle.
  const [dtSteps, setDtSteps] = useState({});

  const resolvedRef = useRef(new Set());
  const burstIdRef = useRef(0);

  // Rigs visuels
  const kSwing = useSharedValue(0);
  const kShield = useSharedValue(0);
  const knightRig = useMemo(() => ({ swing: kSwing, shield: kShield }), []);
  const knightX = useSharedValue(0);
  const knightY = useSharedValue(0);
  const dayNight = useSharedValue(theme.dayNight);
  const build = useSharedValue(1); // monde deja construit
  const decorRig = useDecorRig();

  const endMs = level.durationMs;

  const engine = useRhythmEngine({
    beatmap: level.notes,
    music: music.source,
    endMs,
    fadeOutAt: Math.max(0, endMs - 1200),
    phases: [], // un seul biome, pas de changement de phase
    onNoteResult: (n) => onHit(n),
    onMiss: (n) => onMissNote(n),
    onComboChange: (c) => setCombo(c),
    onGameOver: () => setOutcome('lost'),
    onVictory: () => setOutcome('won'),
    onDoubleStep: (n, c) => setDtSteps((m) => ({ ...m, [n.id]: c })),
    hitTest: noteHitTest,
    onReady: () => launch(),
  });

  const { songTime, shake, flash, status, start, registerTap, registerSlide } = engine;

  // Le decor derive avec le temps de la musique.
  const scroll = useDerivedValue(() => songTime.value * SCROLL_SPEED);

  const launch = () => {
    registerPlay(level.id); // chaque tentative compte (onglet "les plus joues")
    resolvedRef.current = new Set();
    setBursts([]);
    setOutcome(null);
    setDtSteps({});
    Object.values(decorRig).forEach((r) => {
      r.pop.value = 0;
      r.born.value = 0;
    });
    start();
  };

  // ---- Notes visibles (fenetre d'approche OSU) ----
  useEffect(() => {
    const iv = setInterval(() => {
      const t = songTime.value;
      const visible = level.notes.filter((n) => {
        if (resolvedRef.current.has(n.id)) return false;
        // Slides-decor BONUS : visibles 0,3s plus tot et faisables toute la
        // fenetre (jamais penalisants, cf. useRhythmEngine).
        if (n.type === 'slide') {
          return t >= n.timeMs - APPROACH_MS - SLIDE_EXTRA_MS && t <= n.timeMs + SLIDE_LATE_MS;
        }
        return t >= n.timeMs - APPROACH_MS && t <= n.timeMs + HIT_WINDOW_MS + 250;
      });
      setActiveNotes(visible);
    }, 80);
    return () => clearInterval(iv);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addBurst = (x, y, color) => {
    const id = burstIdRef.current++;
    setBursts((b) => [...b.slice(-6), { id, x, y, color }]);
  };

  // Fait jaillir l'asset de decor pose dans l'editeur.
  const fireDecor = (key) => {
    const r = decorRig[key];
    if (!r) return;
    r.born.value = scroll.value;
    r.pop.value = withSpring(1, { damping: 13, stiffness: 60 });
  };

  // Petit mouvement du chevalier selon la note reussie.
  const moveKnight = (n) => {
    if (n.type === 'tap') {
      kSwing.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 200 }));
      return;
    }
    if (n.type === 'double_tap') {
      kShield.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 320 }));
      return;
    }
    // Slide : saut / glissade / ruee avant selon la direction.
    if (n.dir === 'up') {
      knightY.value = withSequence(
        withTiming(-H * 0.09, { duration: 240, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) })
      );
    } else if (n.dir === 'down') {
      knightY.value = withSequence(withTiming(H * 0.03, { duration: 160 }), withTiming(0, { duration: 220 }));
    } else {
      knightX.value = withSequence(
        withTiming(W * 0.16, { duration: 150, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 280, easing: Easing.inOut(Easing.quad) })
      );
      kSwing.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 200 }));
    }
  };

  const onHit = (n) => {
    resolvedRef.current.add(n.id);
    const col = noteColor(n.type, theme);
    addBurst(sx(n), sy(n), col);
    moveKnight(n);
    if (n.type === 'slide' && n.decor) fireDecor(n.decor);
  };

  const onMissNote = (n) => {
    resolvedRef.current.add(n.id);
    addBurst(sx(n), sy(n), PALETTE.danger);
  };

  // ---- Gestes joueur (memes reglages que la campagne : chaque touche
  // part au moteur via onBegin, le moteur compte lui-meme les double-taps) ----
  const tap = Gesture.Tap()
    .maxDuration(100000)
    .maxDistance(9999)
    .onBegin((e) => {
      'worklet';
      runOnJS(registerTap)(e.x, e.y);
    });
  const pan = Gesture.Pan().minDistance(24).onEnd((e) => {
    'worklet';
    const ax = Math.abs(e.translationX);
    const ay = Math.abs(e.translationY);
    if (Math.max(ax, ay) < 30) return;
    const dir = ax > ay ? (e.translationX > 0 ? 'right' : 'left') : e.translationY > 0 ? 'down' : 'up';
    runOnJS(registerSlide)(dir);
  });
  const gesture = Gesture.Simultaneous(tap, pan);

  // ---- Styles animes ----
  const sceneStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: (Math.random() - 0.5) * shake.value }, { translateY: (Math.random() - 0.5) * shake.value }],
  }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.35 }));
  const knightStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: knightX.value }, { translateY: knightY.value }],
  }));

  const running = status === 'playing';

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, sceneStyle]}>
          <ParallaxBackground width={W} height={H} dayNight={dayNight} scroll={scroll} build={build} />
          <FlyingLife width={W} height={H} birdColor={PALETTE.silhouetteShade} bugColor={theme.accent} birds={3} bugs={2} />
          <DecorEvents width={W} height={H} scroll={scroll} rig={decorRig} />
          {/* Teinte du biome choisi par le createur */}
          <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.tint }]} pointerEvents="none" />
          <Particles width={W} height={H} count={8} />

          {/* Chevalier */}
          <Animated.View style={[styles.knight, knightStyle]} pointerEvents="none">
            <Knight width={KNIGHT_W} rig={knightRig} running={running} />
          </Animated.View>

          {/* Cercles OSU */}
          {activeNotes.map((n) =>
            n.type === 'slide' ? (
              <OsuSlider key={n.id} note={n} songTime={songTime} x={sx(n)} y={sy(n)} color={noteColor(n.type, theme)} />
            ) : (
              <OsuHitObject key={n.id} note={n} songTime={songTime} x={sx(n)} y={sy(n)} color={noteColor(n.type, theme)} presses={dtSteps[n.id] || 0} />
            )
          )}
          {bursts.map((b) => (
            <HitBurst key={b.id} x={b.x} y={b.y} color={b.color} />
          ))}

          {/* Flash de frappe */}
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.flash }, flashStyle]} pointerEvents="none" />
        </Animated.View>

        {/* HUD */}
        <View style={styles.hud} pointerEvents="none">
          <View style={{ flex: 1 }}>
            <Text style={styles.hudName} numberOfLines={1}>{level.name}</Text>
            <Text style={styles.hudAuthor}>par {level.author}</Text>
          </View>
        </View>
        {/* Progression du niveau (haut-centre) */}
        <LevelProgress songTime={songTime} total={endMs} accent={theme.accent} top={14} />

        {/* Compteur de combo stylise (bas-centre) */}
        <ComboMeter combo={combo} accent={theme.accent} />

        {/* Fin de partie */}
        {outcome && (
          <View style={styles.overlay}>
            <Text style={[styles.overlayTitle, { color: outcome === 'won' ? theme.accent : PALETTE.danger }]}>
              {outcome === 'won' ? 'NIVEAU TERMINE !' : 'ECHEC…'}
            </Text>
            <Text style={styles.overlaySub}>
              {outcome === 'won'
                ? `Tu as vaincu « ${level.name} » de ${level.author}`
                : 'Die & retry — tout se rejoue depuis le debut.'}
            </Text>
            <Pressable style={[styles.overlayBtn, { backgroundColor: theme.accent }]} onPress={launch}>
              <Text style={styles.overlayBtnText}>{outcome === 'won' ? 'REJOUER' : 'REESSAYER'}</Text>
            </Pressable>
            <Pressable style={[styles.overlayBtn, styles.overlayGhost]} onPress={onExit}>
              <Text style={[styles.overlayBtnText, { color: PALETTE.white }]}>RETOUR COMMUNAUTE</Text>
            </Pressable>
          </View>
        )}

        {/* Bouton quitter (pendant la partie) */}
        {!outcome && (
          <Pressable style={styles.exitBtn} onPress={onExit} hitSlop={12}>
            <Text style={styles.exitText}>✕</Text>
          </Pressable>
        )}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  knight: { position: 'absolute', left: KNIGHT_LEFT, top: KNIGHT_TOP },
  hud: {
    position: 'absolute',
    top: 48,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PALETTE.hudBg,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  hudName: { color: PALETTE.white, fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
  hudAuthor: { color: PALETTE.goldSoft, fontSize: 11, marginTop: 1 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,5,16,0.82)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 36,
  },
  overlayTitle: { fontSize: 32, fontWeight: '900', letterSpacing: 2, textAlign: 'center' },
  overlaySub: { color: PALETTE.white, opacity: 0.8, fontSize: 14, textAlign: 'center', marginTop: 12, marginBottom: 30, lineHeight: 21 },
  overlayBtn: { width: '100%', paddingVertical: 16, borderRadius: 28, alignItems: 'center', marginBottom: 12 },
  overlayGhost: { backgroundColor: 'rgba(255,255,255,0.12)' },
  overlayBtnText: { color: PALETTE.ink, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
  exitBtn: {
    position: 'absolute',
    bottom: 26,
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exitText: { color: PALETTE.white, fontSize: 16, fontWeight: '900', opacity: 0.8 },
});
