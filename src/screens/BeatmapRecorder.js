import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, Pressable, ScrollView } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Audio } from 'expo-av';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { PALETTE } from '../theme/colors';
import BASE_BEATMAP from '../data/recordedBeatmap.json';

// Piste du niveau "Le Petit Prince" (fichier audio : Theory of Everything 2, Geometry Dash).
const MUSIC = require('../../assets/audio/theory_of_everything_2.mp3');

// Debut de la prise existante : en mode intro, on n'enregistre QUE 0 -> CUTOFF,
// puis on fusionne avec BASE_BEATMAP (le reste deja capture).
const CUTOFF_MS = BASE_BEATMAP.length ? BASE_BEATMAP[0].timeMs : Infinity;

const now = () =>
  global.performance && global.performance.now ? global.performance.now() : Date.now();

/**
 * DEV MODE — Enregistreur de Beatmap.
 * Ecoute la musique et enregistre les gestes (tap / double-tap / slide dir) avec
 * leur position audio exacte, puis exporte le JSON dans le terminal.
 */
export default function BeatmapRecorder({ onExit }) {
  const [status, setStatus] = useState('loading'); // loading | ready | recording | done
  const [count, setCount] = useState(0);
  const [last, setLast] = useState('—');
  const [exported, setExported] = useState('');
  const [savedUri, setSavedUri] = useState('');
  const [copied, setCopied] = useState(false);
  const [introMode, setIntroMode] = useState(false);

  const soundRef = useRef(null);
  const recordedRef = useRef([]);
  const statusRef = useRef('loading');
  const posRef = useRef({ positionMillis: 0, at: 0, playing: false });
  const introModeRef = useRef(false);

  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  const setStatusSafe = (s) => {
    statusRef.current = s;
    setStatus(s);
  };

  const onPlaybackStatus = useCallback((s) => {
    if (!s || !s.isLoaded) return;
    posRef.current = { positionMillis: s.positionMillis || 0, at: now(), playing: !!s.isPlaying };
    if (statusRef.current === 'recording') {
      // Mode intro : auto-stop pile a la jonction avec la prise existante.
      if (introModeRef.current && (s.positionMillis || 0) >= CUTOFF_MS) {
        stopAndExport();
      } else if (s.didJustFinish) {
        stopAndExport();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    try {
      setStatusSafe('loading');
      await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false });
      const { sound } = await Audio.Sound.createAsync(
        MUSIC,
        { shouldPlay: false, volume: 1.0, progressUpdateIntervalMillis: 30 },
        onPlaybackStatus
      );
      soundRef.current = sound;
      setStatusSafe('ready');
    } catch (e) {
      console.warn('[BeatmapRecorder] audio non charge :', e);
      setStatusSafe('ready');
    }
  }, [onPlaybackStatus]);

  useEffect(() => {
    load();
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
  }, [load]);

  // Position audio interpolee (precise entre 2 updates).
  const currentPos = () => {
    const p = posRef.current;
    if (!p.playing) return Math.round(p.positionMillis);
    return Math.round(p.positionMillis + (now() - p.at));
  };

  const record = useCallback((action, direction) => {
    if (statusRef.current !== 'recording') return;
    const timeMs = currentPos();
    // En mode intro, on ignore tout ce qui depasse la jonction.
    if (introModeRef.current && timeMs >= CUTOFF_MS) return;
    const entry = direction ? { timeMs, action, direction } : { timeMs, action };
    recordedRef.current.push(entry);
    setCount(recordedRef.current.length);
    setLast(direction ? `${action} ${direction}` : action);
    flash.value = withSequence(withTiming(0.5, { duration: 40 }), withTiming(0, { duration: 160 }));
  }, []);

  const startRecording = useCallback(async () => {
    recordedRef.current = [];
    setCount(0);
    setLast('—');
    setExported('');
    const snd = soundRef.current;
    try {
      if (snd) {
        await snd.setPositionAsync(0);
        await snd.playAsync();
      }
    } catch (e) {
      console.warn('[BeatmapRecorder] lecture impossible :', e);
    }
    posRef.current = { positionMillis: 0, at: now(), playing: true };
    setStatusSafe('recording');
  }, []);

  const stopAndExport = useCallback(async () => {
    const snd = soundRef.current;
    try {
      if (snd) await snd.stopAsync();
    } catch (e) {}
    posRef.current.playing = false;

    const recorded = recordedRef.current;
    let beatmap = recorded;

    if (introModeRef.current) {
      // Inputs de l'intro (0 -> CUTOFF), tries.
      const intro = recorded.filter((e) => e.timeMs < CUTOFF_MS).sort((a, b) => a.timeMs - b.timeMs);
      // 2a) Log INTRO SEULE (petit volume -> lisible dans le terminal).
      console.log('=== INTRO EXPORT (' + intro.length + ' inputs, 0 -> ' + CUTOFF_MS + 'ms) ===');
      console.log(JSON.stringify(intro, null, 2));
      console.log('=== FIN INTRO EXPORT ===');
      // Fusion avec la prise existante -> beatmap complete.
      beatmap = [...intro, ...BASE_BEATMAP].sort((a, b) => a.timeMs - b.timeMs);
    }

    const json = JSON.stringify(beatmap, null, 2);

    // 2b) Export terminal (secours).
    console.log('=== BEATMAP EXPORT (' + beatmap.length + ' inputs) ===');
    console.log(json);
    console.log('=== FIN BEATMAP EXPORT ===');
    setExported(json);
    setCopied(false);

    // Copie automatique dans le presse-papier (le plus simple a recuperer).
    try {
      await Clipboard.setStringAsync(json);
      setCopied(true);
    } catch (e) {}

    // Ecriture dans un fichier partageable (aucune troncature possible).
    try {
      const uri = `${FileSystem.documentDirectory}beatmap_${Date.now()}.json`;
      await FileSystem.writeAsStringAsync(uri, json);
      setSavedUri(uri);
    } catch (e) {
      console.warn('[BeatmapRecorder] ecriture fichier impossible :', e);
    }

    // 3) On vide le tableau pour un nouvel essai.
    recordedRef.current = [];
    setStatusSafe('done');
  }, []);

  const copyJson = useCallback(async () => {
    if (!exported) return;
    try {
      await Clipboard.setStringAsync(exported);
      setCopied(true);
    } catch (e) {}
  }, [exported]);

  const shareFile = useCallback(async () => {
    if (!savedUri) return;
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(savedUri, { mimeType: 'application/json', dialogTitle: 'Exporter la beatmap' });
      }
    } catch (e) {
      console.warn('[BeatmapRecorder] partage impossible :', e);
    }
  }, [savedUri]);

  // ---- Gestes : tap / double-tap / slide directionnel ----
  const singleTap = Gesture.Tap()
    .numberOfTaps(1)
    .maxDuration(260)
    .onEnd(() => {
      'worklet';
      runOnJS(record)('tap');
    });
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(260)
    .onEnd(() => {
      'worklet';
      runOnJS(record)('double_tap');
    });
  const pan = Gesture.Pan()
    .minDistance(24)
    .onEnd((e) => {
      'worklet';
      const ax = Math.abs(e.translationX);
      const ay = Math.abs(e.translationY);
      if (Math.max(ax, ay) < 28) return;
      const dir = ax > ay ? (e.translationX > 0 ? 'right' : 'left') : e.translationY > 0 ? 'down' : 'up';
      runOnJS(record)('slide', dir);
    });

  const gesture = Gesture.Simultaneous(pan, Gesture.Exclusive(doubleTap, singleTap));

  const recording = status === 'recording';

  return (
    <View style={styles.root}>
      {/* En-tete */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>DEV MODE</Text>
          <Text style={styles.title}>Beatmap Recorder</Text>
        </View>
        <Pressable style={styles.exitBtn} onPress={() => onExit && onExit()}>
          <Text style={styles.exitText}>✕</Text>
        </Pressable>
      </View>

      {/* Selecteur de mode */}
      {!recording && (
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeBtn, introMode && styles.modeActive]}
            onPress={() => { setIntroMode(true); introModeRef.current = true; }}
          >
            <Text style={[styles.modeText, introMode && styles.modeTextActive]}>INTRO (0 → {Math.round(CUTOFF_MS / 1000)}s)</Text>
          </Pressable>
          <Pressable
            style={[styles.modeBtn, !introMode && styles.modeActive]}
            onPress={() => { setIntroMode(false); introModeRef.current = false; }}
          >
            <Text style={[styles.modeText, !introMode && styles.modeTextActive]}>TOUT LE MORCEAU</Text>
          </Pressable>
        </View>
      )}

      <View style={styles.stats}>
        <Text style={styles.count}>Inputs enregistres : <Text style={styles.countNum}>{count}</Text></Text>
        <Text style={styles.lastAction}>Dernier : {last}</Text>
        <Text style={[styles.state, recording && styles.stateRec]}>
          {status === 'loading'
            ? 'Chargement…'
            : status === 'recording'
            ? introMode ? `● REC INTRO — auto-stop a ${CUTOFF_MS}ms` : '● REC'
            : status === 'done'
            ? introMode ? 'Fusionne avec la prise existante ✓' : 'Exporte ✓'
            : introMode ? `Pret — rejoue l'intro (0 → ${CUTOFF_MS}ms)` : 'Pret'}
        </Text>
      </View>

      {/* Zone d'input plein ecran */}
      <GestureDetector gesture={gesture}>
        <View style={styles.pad}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.flash, flashStyle]} pointerEvents="none" />
          <Text style={styles.padHint}>
            {recording
              ? 'TAPEZ · DOUBLE-TAP · GLISSEZ (↑ ↓ ← →)\nn\'importe ou ici'
              : 'Lancez l\'enregistrement, puis jouez vos gestes ici'}
          </Text>
        </View>
      </GestureDetector>

      {/* Export : copie / partage / apercu */}
      {exported ? (
        <View style={styles.exportBox}>
          <Text style={styles.exportInfo}>
            {copied ? 'JSON copie dans le presse-papier ✓' : 'Export pret'}
            {savedUri ? '  ·  fichier enregistre ✓' : ''}
          </Text>
          <View style={styles.exportRow}>
            <Pressable style={[styles.smallBtn, styles.copyBtn]} onPress={copyJson}>
              <Text style={styles.smallBtnText}>COPIER JSON</Text>
            </Pressable>
            <Pressable style={[styles.smallBtn, styles.shareBtn]} onPress={shareFile}>
              <Text style={styles.smallBtnText}>PARTAGER FICHIER</Text>
            </Pressable>
          </View>
          <ScrollView style={styles.preview} contentContainerStyle={{ padding: 12 }} nestedScrollEnabled>
            <Text selectable style={styles.previewText}>{exported}</Text>
          </ScrollView>
        </View>
      ) : null}

      {/* Boutons */}
      <View style={styles.footer}>
        {!recording ? (
          <Pressable
            style={[styles.bigBtn, styles.startBtn, status === 'loading' && styles.disabled]}
            disabled={status === 'loading'}
            onPress={startRecording}
          >
            <Text style={styles.bigBtnText}>START RECORDING</Text>
          </Pressable>
        ) : (
          <Pressable style={[styles.bigBtn, styles.stopBtn]} onPress={stopAndExport}>
            <Text style={styles.bigBtnText}>{'STOP & EXPORT'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#120A1E', paddingTop: 48 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 6 },
  kicker: { color: PALETTE.gold, fontSize: 12, letterSpacing: 3, fontWeight: '800' },
  title: { color: PALETTE.white, fontSize: 24, fontWeight: '900' },
  exitBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  exitText: { color: PALETTE.white, fontSize: 18, fontWeight: '900' },
  modeRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 12 },
  modeBtn: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center' },
  modeActive: { borderColor: PALETTE.gold, backgroundColor: 'rgba(245,196,81,0.15)' },
  modeText: { color: PALETTE.white, fontSize: 12, fontWeight: '800', letterSpacing: 0.5, opacity: 0.7 },
  modeTextActive: { color: PALETTE.gold, opacity: 1 },
  stats: { paddingHorizontal: 20, marginBottom: 10 },
  count: { color: PALETTE.white, fontSize: 16, fontWeight: '700' },
  countNum: { color: PALETTE.gold, fontSize: 18, fontWeight: '900' },
  lastAction: { color: PALETTE.goldSoft, fontSize: 13, marginTop: 4 },
  state: { color: PALETTE.white, opacity: 0.7, fontSize: 13, marginTop: 4, fontWeight: '700' },
  stateRec: { color: '#FF5252', opacity: 1 },
  pad: {
    flex: 1,
    margin: 20,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: PALETTE.inputZoneBorder,
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  flash: { backgroundColor: PALETTE.white, borderRadius: 20 },
  padHint: { color: PALETTE.white, opacity: 0.6, fontSize: 15, textAlign: 'center', lineHeight: 24, letterSpacing: 1, paddingHorizontal: 20 },
  exportBox: { marginHorizontal: 20, marginBottom: 10 },
  exportInfo: { color: PALETTE.goldSoft, fontSize: 12, marginBottom: 8, fontWeight: '700' },
  exportRow: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  smallBtn: { flex: 1, paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
  copyBtn: { backgroundColor: PALETTE.gold },
  shareBtn: { backgroundColor: '#6EC6FF' },
  smallBtnText: { color: PALETTE.ink, fontSize: 13, fontWeight: '900', letterSpacing: 1 },
  preview: { maxHeight: 150, backgroundColor: '#0A0612', borderRadius: 12 },
  previewText: { color: '#9CFFB0', fontSize: 11, fontFamily: 'monospace' },
  footer: { paddingHorizontal: 20, paddingBottom: 30 },
  bigBtn: { paddingVertical: 20, borderRadius: 30, alignItems: 'center' },
  startBtn: { backgroundColor: PALETTE.gold },
  stopBtn: { backgroundColor: '#FF5252' },
  disabled: { opacity: 0.5 },
  bigBtnText: { color: PALETTE.ink, fontSize: 18, fontWeight: '900', letterSpacing: 2 },
});
