import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, Text, TextInput, Pressable, ScrollView, Dimensions } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Audio } from 'expo-av';

import { PALETTE } from '../theme/colors';
import { THEMES } from '../theme/themes';
import { musicById } from '../data/musicLibrary';
import { addLevel, osuPos, estimateDifficulty } from '../data/communityStore';

const { width: W } = Dimensions.get('window');
const BAR_W = W - 40; // largeur de la timeline (marges 20 de chaque cote)

const now = () =>
  global.performance && global.performance.now ? global.performance.now() : Date.now();

// Assets de decor predefinis (les memes set-pieces que la campagne).
const ASSETS = [
  { key: 'pines', icon: '🌲', label: 'Sapins' },
  { key: 'ruins', icon: '🏛️', label: 'Ruines' },
  { key: 'crystals', icon: '💎', label: 'Cristaux' },
  { key: 'crystalTunnel', icon: '🔮', label: 'Tunnel' },
  { key: 'obsidian', icon: '🗿', label: 'Obsidienne' },
  { key: 'lavaBridge', icon: '🌋', label: 'Pont de lave' },
  { key: 'crevasse', icon: '🕳️', label: 'Crevasse' },
  { key: 'iceSpikes', icon: '⛏️', label: 'Pics de glace' },
  { key: 'iceCastle', icon: '🏰', label: 'Chateau' },
  { key: 'icePlatform', icon: '🧊', label: 'Plateforme' },
  { key: 'lanterns', icon: '🏮', label: 'Lanternes' },
  { key: 'windmill', icon: '🌀', label: 'Moulin' },
  { key: 'crystalArch', icon: '⛩️', label: 'Arche' },
  { key: 'geode', icon: '💠', label: 'Geode' },
  { key: 'lavaFalls', icon: '🔥', label: 'Cascade lave' },
  { key: 'emberVents', icon: '♨️', label: 'Fumerolles' },
  { key: 'magmaSpires', icon: '⛰️', label: 'Aiguilles' },
  { key: 'aurora', icon: '🌌', label: 'Aurore' },
  { key: 'frozenStatues', icon: '⛄', label: 'Statues' },
];

const DIRS = [
  { dir: 'up', icon: '↑' },
  { dir: 'down', icon: '↓' },
  { dir: 'left', icon: '←' },
  { dir: 'right', icon: '→' },
];

const fmt = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const ss = s % 60;
  const cs = Math.floor((Math.max(0, ms) % 1000) / 10);
  return `${m}:${String(ss).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
};

/**
 * Editeur de niveau MANUEL (etape 2/2).
 * On ne "joue" plus le niveau en direct : on deplace un curseur sur la timeline
 * et on POSE les notes (tap / double / slide+asset) a l'instant voulu. Le
 * placement a l'ecran est automatique. La musique ne joue qu'au moment ou on
 * pose une note (court extrait) ou quand on appuie sur Ecouter.
 * 3 etapes : setup (biome) -> edit (timeline) -> publish.
 */
export default function LevelEditorScreen({ musicId, onBack, onPublished }) {
  const music = musicById(musicId);
  const [step, setStep] = useState('setup'); // 'setup' | 'edit' | 'publish'
  const [themeId, setThemeId] = useState(1);
  const [audioReady, setAudioReady] = useState(false);
  const [durationMs, setDurationMs] = useState(0);
  const [cursorMs, setCursorMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [events, setEvents] = useState([]);
  const [selectedAsset, setSelectedAsset] = useState(ASSETS[0].key);
  const [name, setName] = useState('');

  const soundRef = useRef(null);
  const rafRef = useRef(null);
  const previewTimerRef = useRef(null);
  const posRef = useRef({ positionMillis: 0, at: 0, playing: false });
  const durationRef = useRef(0);
  const playingRef = useRef(false);
  const cursorRef = useRef(0);
  const idRef = useRef(0);

  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));

  const setCursorSafe = (ms) => {
    const v = Math.max(0, Math.min(durationRef.current || ms, ms));
    cursorRef.current = v;
    setCursorMs(v);
  };

  // ---- Audio ----
  const onPlaybackStatus = useCallback((s) => {
    if (!s || !s.isLoaded) return;
    if (typeof s.durationMillis === 'number' && s.durationMillis > 0 && durationRef.current === 0) {
      durationRef.current = s.durationMillis;
      setDurationMs(s.durationMillis);
    }
    posRef.current = { positionMillis: s.positionMillis || 0, at: now(), playing: !!s.isPlaying };
    if (s.didJustFinish) stopPlayback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: false });
        const { sound } = await Audio.Sound.createAsync(
          music.source,
          { shouldPlay: false, volume: 1.0, progressUpdateIntervalMillis: 100 },
          onPlaybackStatus
        );
        if (!mounted) {
          sound.unloadAsync().catch(() => {});
          return;
        }
        soundRef.current = sound;
        const st = await sound.getStatusAsync();
        if (st.isLoaded && st.durationMillis) {
          durationRef.current = st.durationMillis;
          setDurationMs(st.durationMillis);
        }
        setAudioReady(true);
      } catch (e) {
        console.warn('[LevelEditor] audio non charge :', e);
        setAudioReady(true);
      }
    })();
    return () => {
      mounted = false;
      cancelAnimationFrame(rafRef.current);
      clearTimeout(previewTimerRef.current);
      if (soundRef.current) {
        soundRef.current.unloadAsync().catch(() => {});
        soundRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const interpolatedPos = () => {
    const p = posRef.current;
    if (!p.playing) return p.positionMillis;
    return p.positionMillis + (now() - p.at);
  };

  // Boucle de suivi du curseur pendant l'ecoute.
  const followLoop = () => {
    if (!playingRef.current) return;
    setCursorSafe(interpolatedPos());
    rafRef.current = requestAnimationFrame(followLoop);
  };

  const startPlayback = async () => {
    const snd = soundRef.current;
    if (!snd) return;
    clearTimeout(previewTimerRef.current);
    try {
      await snd.setPositionAsync(Math.round(cursorRef.current));
      await snd.playAsync();
    } catch (e) {}
    playingRef.current = true;
    setPlaying(true);
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(followLoop);
  };

  const stopPlayback = async () => {
    playingRef.current = false;
    setPlaying(false);
    cancelAnimationFrame(rafRef.current);
    const snd = soundRef.current;
    try {
      if (snd) await snd.pauseAsync();
    } catch (e) {}
  };

  const togglePlay = () => {
    if (playingRef.current) stopPlayback();
    else startPlayback();
  };

  // Court extrait joue au moment ou l'on pose une note (si pas deja en ecoute).
  const previewAt = async (ms) => {
    const snd = soundRef.current;
    if (!snd) return;
    try {
      await snd.setPositionAsync(Math.round(ms));
      await snd.playAsync();
    } catch (e) {}
    clearTimeout(previewTimerRef.current);
    previewTimerRef.current = setTimeout(async () => {
      try {
        if (!playingRef.current) await snd.pauseAsync();
      } catch (e) {}
    }, 750);
  };

  // ---- Pose / suppression de notes ----
  const addNote = (type, dir) => {
    const timeMs = Math.round(cursorRef.current);
    const ev = { id: `e${idRef.current++}`, timeMs, type };
    if (type === 'slide') {
      ev.dir = dir || 'right';
      ev.decor = selectedAsset;
    }
    setEvents((prev) => [...prev, ev].sort((a, b) => a.timeMs - b.timeMs));
    flash.value = withSequence(withTiming(0.5, { duration: 40 }), withTiming(0, { duration: 160 }));
    if (!playingRef.current) previewAt(timeMs);
  };

  const removeEvent = (id) => setEvents((prev) => prev.filter((e) => e.id !== id));
  const clearAll = () => setEvents([]);

  const nudge = (delta) => {
    if (playingRef.current) stopPlayback();
    setCursorSafe(cursorRef.current + delta);
  };

  // ---- Timeline : scrub (drag) + tap pour sauter ----
  const scrub = Gesture.Pan()
    .onBegin((e) => {
      'worklet';
      runOnJS(scrubTo)(e.x);
    })
    .onUpdate((e) => {
      'worklet';
      runOnJS(scrubTo)(e.x);
    });
  const tapSeek = Gesture.Tap().onEnd((e) => {
    'worklet';
    runOnJS(scrubTo)(e.x);
  });
  const timelineGesture = Gesture.Simultaneous(scrub, tapSeek);

  function scrubTo(x) {
    if (playingRef.current) stopPlayback();
    const frac = Math.max(0, Math.min(1, x / BAR_W));
    setCursorSafe(frac * (durationRef.current || 0));
  }

  // ---- Publication ----
  const publish = () => {
    const notes = [...events]
      .sort((a, b) => a.timeMs - b.timeMs)
      .map((e, i) => {
        const note = { id: `u${i}`, timeMs: Math.round(e.timeMs), type: e.type, ...osuPos(i) };
        if (e.dir) note.dir = e.dir;
        if (e.decor) note.decor = e.decor;
        return note;
      });
    const level = addLevel({ name, musicId, themeId, notes });
    onPublished && onPublished(level);
  };

  const theme = THEMES[themeId];
  const notesCount = events.length;
  const lastMs = notesCount ? events[notesCount - 1].timeMs : 0;
  const levelDurationMs = notesCount ? Math.min(durationMs || lastMs + 2500, lastMs + 2500) : 0;
  const cursorLeft = durationMs ? (cursorMs / durationMs) * BAR_W : 0;

  return (
    <View style={styles.root}>
      {/* En-tete */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.kicker}>CREER UN NIVEAU — ETAPE 2/2</Text>
          <Text style={styles.title}>♪ {music.title}</Text>
        </View>
        <Pressable style={styles.exitBtn} onPress={onBack} hitSlop={12}>
          <Text style={styles.exitText}>✕</Text>
        </Pressable>
      </View>

      {/* ---------- SETUP : choix du biome ---------- */}
      {step === 'setup' && (
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>CHOISIS TON BIOME</Text>
          <Text style={styles.sectionHint}>Il donne l'ambiance et les couleurs de ton niveau.</Text>
          <View style={styles.biomes}>
            {Object.values(THEMES).map((t) => (
              <Pressable
                key={t.id}
                style={[styles.biomeChip, { borderColor: t.accent }, themeId === t.id && { backgroundColor: t.accent }]}
                onPress={() => setThemeId(t.id)}
              >
                <Text style={[styles.biomeChipText, themeId === t.id && { color: PALETTE.ink }]}>{t.name}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 26 }]}>COMMENT CA MARCHE</Text>
          <Text style={styles.sectionHint}>
            Construis ton scenario a la main :{'\n\n'}
            🎚️  Deplace le curseur sur la timeline{'\n'}
            👆  Pose une note LAME (tap){'\n'}
            ✌️  Pose une note EGIDE (double){'\n'}
            👉  Pose un SLIDE + son asset de decor{'\n\n'}
            La musique joue un court extrait a chaque note posee (ou en continu avec Ecouter).
          </Text>

          <View style={styles.footer}>
            <Pressable
              style={[styles.bigBtn, { backgroundColor: theme.accent }, !audioReady && styles.disabled]}
              disabled={!audioReady}
              onPress={() => setStep('edit')}
            >
              <Text style={styles.bigBtnText}>{audioReady ? '✎ OUVRIR L\'EDITEUR' : 'Chargement…'}</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* ---------- EDIT : timeline manuelle ---------- */}
      {step === 'edit' && (
        <View style={styles.flex}>
          {/* Timeline */}
          <View style={styles.timelineWrap}>
            <View style={styles.timeRow}>
              <Text style={[styles.timeCur, { color: theme.accent }]}>{fmt(cursorMs)}</Text>
              <Text style={styles.timeDur}>/ {fmt(durationMs)}</Text>
            </View>
            <GestureDetector gesture={timelineGesture}>
              <View style={styles.track}>
                <View style={[styles.trackFill, { width: cursorLeft, backgroundColor: theme.accent }]} />
                {/* Marqueurs des notes posees */}
                {durationMs > 0 &&
                  events.map((e) => (
                    <View
                      key={e.id}
                      style={[
                        styles.tick,
                        {
                          left: Math.max(0, Math.min(BAR_W - 2, (e.timeMs / durationMs) * BAR_W)),
                          backgroundColor: e.type === 'slide' ? PALETTE.gold : e.type === 'double_tap' ? PALETTE.doubleTapColor : PALETTE.white,
                        },
                      ]}
                    />
                  ))}
                <View style={[styles.cursor, { left: Math.max(0, Math.min(BAR_W - 2, cursorLeft)), borderColor: theme.accent }]} />
              </View>
            </GestureDetector>

            {/* Reglage fin + ecoute */}
            <View style={styles.transport}>
              <SmallBtn label="⏮" onPress={() => nudge(-999999)} />
              <SmallBtn label="-1s" onPress={() => nudge(-1000)} />
              <SmallBtn label="-.1" onPress={() => nudge(-100)} />
              <Pressable style={[styles.playBtn, { backgroundColor: theme.accent }]} onPress={togglePlay}>
                <Text style={styles.playBtnText}>{playing ? '❚❚ Pause' : '▶ Ecouter'}</Text>
              </Pressable>
              <SmallBtn label="+.1" onPress={() => nudge(100)} />
              <SmallBtn label="+1s" onPress={() => nudge(1000)} />
            </View>
          </View>

          {/* Boutons de pose */}
          <Animated.View style={[StyleSheet.absoluteFill, styles.flash, flashStyle]} pointerEvents="none" />
          <Text style={styles.blockLabel}>POSER UNE NOTE AU CURSEUR</Text>
          <View style={styles.addRow}>
            <Pressable style={[styles.addBtn, { borderColor: PALETTE.white }]} onPress={() => addNote('tap')}>
              <Text style={styles.addIcon}>👆</Text>
              <Text style={styles.addTxt}>Lame</Text>
            </Pressable>
            <Pressable style={[styles.addBtn, { borderColor: PALETTE.doubleTapColor }]} onPress={() => addNote('double_tap')}>
              <Text style={styles.addIcon}>✌️</Text>
              <Text style={styles.addTxt}>Egide</Text>
            </Pressable>
          </View>

          <Text style={styles.blockLabel}>SLIDE + ASSET (direction) :</Text>
          <View style={styles.addRow}>
            {DIRS.map((d) => (
              <Pressable key={d.dir} style={[styles.dirBtn, { borderColor: theme.accent }]} onPress={() => addNote('slide', d.dir)}>
                <Text style={[styles.dirIcon, { color: theme.accent }]}>{d.icon}</Text>
              </Pressable>
            ))}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.palette} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {ASSETS.map((a) => (
              <Pressable
                key={a.key}
                style={[styles.asset, selectedAsset === a.key && { borderColor: theme.accent, backgroundColor: 'rgba(255,255,255,0.12)' }]}
                onPress={() => setSelectedAsset(a.key)}
              >
                <Text style={styles.assetIcon}>{a.icon}</Text>
                <Text style={[styles.assetLabel, selectedAsset === a.key && { color: theme.accent, opacity: 1 }]}>{a.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Liste des notes posees */}
          <View style={styles.listHeader}>
            <Text style={styles.blockLabel}>NOTES POSEES : {notesCount}</Text>
            {notesCount > 0 && (
              <Pressable onPress={clearAll} hitSlop={8}>
                <Text style={styles.clearTxt}>Tout effacer</Text>
              </Pressable>
            )}
          </View>
          <ScrollView style={styles.list} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 6 }}>
            {events.length === 0 ? (
              <Text style={styles.emptyTxt}>Aucune note. Deplace le curseur et pose tes notes.</Text>
            ) : (
              events.map((e) => (
                <Pressable key={e.id} style={styles.listItem} onPress={() => setCursorSafe(e.timeMs)}>
                  <Text style={styles.listTime}>{fmt(e.timeMs)}</Text>
                  <Text style={styles.listType}>{labelFor(e)}</Text>
                  <Pressable onPress={() => removeEvent(e.id)} hitSlop={10}>
                    <Text style={styles.listDel}>✕</Text>
                  </Pressable>
                </Pressable>
              ))
            )}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              style={[styles.bigBtn, { backgroundColor: theme.accent }, notesCount === 0 && styles.disabled]}
              disabled={notesCount === 0}
              onPress={() => {
                stopPlayback();
                setStep('publish');
              }}
            >
              <Text style={styles.bigBtnText}>SUITE — PUBLIER ▶</Text>
            </Pressable>
          </View>
        </View>
      )}

      {/* ---------- PUBLISH ---------- */}
      {step === 'publish' && (
        <View style={styles.flex}>
          <Text style={styles.sectionTitle}>PUBLIE TON NIVEAU</Text>

          <View style={styles.summary}>
            <SummaryLine label="Musique" value={music.title} />
            <SummaryLine label="Biome" value={theme.name} />
            <SummaryLine label="Notes" value={`${notesCount}`} />
            <SummaryLine label="Duree" value={`${Math.round(levelDurationMs / 1000)}s`} />
            <SummaryLine label="Difficulte estimee" value={notesCount ? estimateDifficulty(events, levelDurationMs) : '—'} />
          </View>

          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Nom du niveau…"
            placeholderTextColor="rgba(255,255,255,0.35)"
            maxLength={24}
            autoCorrect={false}
          />

          {notesCount === 0 && <Text style={styles.warn}>Aucune note posee — retourne a l'editeur.</Text>}

          <View style={styles.footer}>
            <Pressable style={[styles.bigBtn, styles.retryBtn]} onPress={() => setStep('edit')}>
              <Text style={[styles.bigBtnText, { color: PALETTE.white }]}>◀ RETOUR EDITEUR</Text>
            </Pressable>
            <Pressable
              style={[styles.bigBtn, { backgroundColor: theme.accent, marginTop: 12 }, (notesCount === 0 || !name.trim()) && styles.disabled]}
              disabled={notesCount === 0 || !name.trim()}
              onPress={publish}
            >
              <Text style={styles.bigBtnText}>🚀 PUBLIER</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

function SmallBtn({ label, onPress }) {
  return (
    <Pressable style={styles.smallBtn} onPress={onPress} hitSlop={6}>
      <Text style={styles.smallBtnText}>{label}</Text>
    </Pressable>
  );
}

function SummaryLine({ label, value }) {
  return (
    <View style={styles.summaryLine}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

function labelFor(e) {
  if (e.type === 'tap') return '👆 Lame';
  if (e.type === 'double_tap') return '✌️ Egide';
  const asset = ASSETS.find((a) => a.key === e.decor);
  const arrow = DIRS.find((d) => d.dir === e.dir)?.icon || '→';
  return `${arrow} Slide · ${asset ? asset.label : e.decor || '—'}`;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#120A1E', paddingTop: 48 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 10 },
  kicker: { color: PALETTE.gold, fontSize: 11, letterSpacing: 2, fontWeight: '800' },
  title: { color: PALETTE.white, fontSize: 20, fontWeight: '900', marginTop: 2 },
  exitBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  exitText: { color: PALETTE.white, fontSize: 18, fontWeight: '900' },
  sectionTitle: { color: PALETTE.white, fontSize: 15, fontWeight: '900', letterSpacing: 2, paddingHorizontal: 20, marginTop: 12 },
  sectionHint: { color: PALETTE.white, opacity: 0.65, fontSize: 13, lineHeight: 21, paddingHorizontal: 20, marginTop: 8 },
  biomes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 20, marginTop: 14 },
  biomeChip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 1.5 },
  biomeChipText: { color: PALETTE.white, fontSize: 12, fontWeight: '800' },

  // Timeline
  timelineWrap: { paddingHorizontal: 20, marginBottom: 6 },
  timeRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8, marginBottom: 8 },
  timeCur: { fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  timeDur: { color: PALETTE.white, opacity: 0.5, fontSize: 13, fontWeight: '700' },
  track: { width: BAR_W, height: 26, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.09)', justifyContent: 'center', overflow: 'hidden' },
  trackFill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.25 },
  tick: { position: 'absolute', top: 3, width: 2.5, height: 20, borderRadius: 2, opacity: 0.95 },
  cursor: { position: 'absolute', top: -3, width: 3, height: 32, borderRadius: 2, borderWidth: 1.5, backgroundColor: PALETTE.white },
  transport: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, gap: 6 },
  smallBtn: { paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)' },
  smallBtnText: { color: PALETTE.white, fontSize: 12, fontWeight: '800' },
  playBtn: { flex: 1, paddingVertical: 10, borderRadius: 14, alignItems: 'center' },
  playBtnText: { color: PALETTE.ink, fontSize: 14, fontWeight: '900', letterSpacing: 1 },

  blockLabel: { color: PALETTE.goldSoft, fontSize: 10.5, fontWeight: '800', letterSpacing: 1.5, paddingHorizontal: 20, marginTop: 12, marginBottom: 8 },
  addRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20 },
  addBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 16, borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.05)' },
  addIcon: { fontSize: 20 },
  addTxt: { color: PALETTE.white, fontSize: 14, fontWeight: '800' },
  dirBtn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 14, borderWidth: 1.5, backgroundColor: 'rgba(255,255,255,0.05)' },
  dirIcon: { fontSize: 22, fontWeight: '900' },

  palette: { maxHeight: 74, flexGrow: 0, marginTop: 10 },
  asset: { width: 76, paddingVertical: 8, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center' },
  assetIcon: { fontSize: 22 },
  assetLabel: { color: PALETTE.white, fontSize: 9, fontWeight: '700', marginTop: 3, opacity: 0.7 },

  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 20 },
  clearTxt: { color: '#FF8A80', fontSize: 12, fontWeight: '800' },
  list: { flex: 1, marginTop: 2 },
  emptyTxt: { color: PALETTE.white, opacity: 0.4, fontSize: 13, fontStyle: 'italic', paddingVertical: 10 },
  listItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)' },
  listTime: { color: PALETTE.goldSoft, fontSize: 13, fontWeight: '800', width: 74 },
  listType: { color: PALETTE.white, fontSize: 13, flex: 1 },
  listDel: { color: '#FF8A80', fontSize: 16, fontWeight: '900', paddingHorizontal: 6 },

  summary: { marginHorizontal: 20, marginTop: 14, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 16, padding: 16, gap: 10 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { color: PALETTE.white, opacity: 0.6, fontSize: 13 },
  summaryValue: { color: PALETTE.white, fontSize: 13, fontWeight: '800' },
  input: {
    marginHorizontal: 20,
    marginTop: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: PALETTE.inputZoneBorder,
    backgroundColor: 'rgba(255,255,255,0.05)',
    color: PALETTE.white,
    fontSize: 16,
    fontWeight: '700',
  },
  warn: { color: '#FF8A80', fontSize: 12, paddingHorizontal: 22, marginTop: 10 },
  footer: { paddingHorizontal: 20, paddingBottom: 28, marginTop: 'auto', paddingTop: 14 },
  bigBtn: { paddingVertical: 18, borderRadius: 28, alignItems: 'center', backgroundColor: PALETTE.gold },
  retryBtn: { backgroundColor: 'rgba(255,255,255,0.12)' },
  disabled: { opacity: 0.4 },
  bigBtnText: { color: PALETTE.ink, fontSize: 15, fontWeight: '900', letterSpacing: 1.5 },
  flash: { backgroundColor: PALETTE.white },
});
