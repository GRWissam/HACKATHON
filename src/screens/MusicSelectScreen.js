import React from 'react';
import { StyleSheet, View, Text, Pressable, Dimensions } from 'react-native';

import Backdrop from '../components/Backdrop';
import { PALETTE } from '../theme/colors';
import { MUSIC_LIBRARY } from '../data/musicLibrary';

const { width: W, height: H } = Dimensions.get('window');

/**
 * Etape 1 de la creation : le choix de la musique.
 * Tout le niveau sera construit sur cette piste.
 */
export default function MusicSelectScreen({ onBack, onSelect }) {
  return (
    <View style={styles.root}>
      <Backdrop width={W} height={H} dayNight={0.5} />

      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack} hitSlop={12}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <View>
          <Text style={styles.kicker}>CREER UN NIVEAU — ETAPE 1/2</Text>
          <Text style={styles.title}>CHOISIS TA MUSIQUE</Text>
        </View>
      </View>

      <Text style={styles.hint}>
        Ton niveau sera construit sur cette piste : chaque geste que tu
        enregistreras deviendra une note a jouer en rythme.
      </Text>

      <View style={styles.list}>
        {MUSIC_LIBRARY.map((m) => (
          <Pressable
            key={m.id}
            style={({ pressed }) => [styles.card, { borderColor: m.accent }, pressed && { transform: [{ scale: 0.98 }] }]}
            onPress={() => onSelect(m.id)}
          >
            <View style={[styles.note, { backgroundColor: m.accent }]}>
              <Text style={styles.noteText}>♪</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{m.title}</Text>
              <Text style={styles.cardSub}>{m.subtitle}</Text>
            </View>
            <Text style={[styles.chevron, { color: m.accent }]}>›</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 52, paddingHorizontal: 20, marginBottom: 16 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: PALETTE.white, fontSize: 20, fontWeight: '900' },
  kicker: { color: PALETTE.goldSoft, fontSize: 11, letterSpacing: 2, fontWeight: '800' },
  title: { color: PALETTE.white, fontSize: 22, fontWeight: '900', letterSpacing: 1.5, marginTop: 2 },
  hint: { color: PALETTE.white, opacity: 0.7, fontSize: 13, lineHeight: 20, paddingHorizontal: 22, marginBottom: 24 },
  list: { paddingHorizontal: 20, gap: 14 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(26,16,36,0.72)',
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 16,
  },
  note: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  noteText: { color: PALETTE.ink, fontSize: 22, fontWeight: '900' },
  cardTitle: { color: PALETTE.white, fontSize: 17, fontWeight: '900' },
  cardSub: { color: PALETTE.goldSoft, fontSize: 12, marginTop: 3 },
  chevron: { fontSize: 30, fontWeight: '900' },
});
