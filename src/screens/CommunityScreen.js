import React, { useMemo, useState } from 'react';
import { StyleSheet, View, Text, Pressable, ScrollView, Dimensions } from 'react-native';

import Backdrop from '../components/Backdrop';
import { PALETTE } from '../theme/colors';
import { themeForPhase } from '../theme/themes';
import { getLevels, getPseudo } from '../data/communityStore';
import { musicById } from '../data/musicLibrary';

const { width: W, height: H } = Dimensions.get('window');

const DIFF_COLORS = {
  Facile: '#8CFFB0',
  Normal: '#6EC6FF',
  Difficile: '#FFB020',
  Extreme: '#FF5252',
};

/**
 * Hub communaute (demo, style Geometry Dash) : niveaux crees par les joueurs,
 * onglets Nouveautes / Les plus joues, et acces a la creation de niveau.
 */
export default function CommunityScreen({ onBack, onCreate, onPlayLevel }) {
  const [tab, setTab] = useState('recent'); // 'recent' | 'top'
  // Recharge la liste a chaque changement d'onglet (et au retour d'une publication).
  const levels = useMemo(() => getLevels(tab), [tab]);
  const pseudo = getPseudo();

  return (
    <View style={styles.root}>
      <Backdrop width={W} height={H} dayNight={0.6} />

      {/* En-tete */}
      <View style={styles.header}>
        <Pressable style={styles.backBtn} onPress={onBack} hitSlop={12}>
          <Text style={styles.backText}>←</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>COMMUNAUTE</Text>
          <Text style={styles.subtitle}>Les niveaux des joueurs</Text>
        </View>
        {pseudo ? <Text style={styles.pseudo}>⚔ {pseudo}</Text> : null}
      </View>

      {/* Onglets */}
      <View style={styles.tabs}>
        <TabButton label="NOUVEAUTES" active={tab === 'recent'} onPress={() => setTab('recent')} />
        <TabButton label="LES PLUS JOUES" active={tab === 'top'} onPress={() => setTab('top')} />
      </View>

      {/* Liste des niveaux */}
      <ScrollView style={styles.list} contentContainerStyle={{ paddingBottom: 110 }}>
        {levels.map((lvl, i) => (
          <LevelCard key={lvl.id} level={lvl} rank={tab === 'top' ? i + 1 : null} onPlay={() => onPlayLevel(lvl)} />
        ))}
      </ScrollView>

      {/* CTA creation */}
      <View style={styles.footer}>
        <Pressable
          style={({ pressed }) => [styles.createBtn, pressed && { transform: [{ scale: 0.97 }] }]}
          onPress={onCreate}
        >
          <Text style={styles.createText}>＋ CREER UN NIVEAU</Text>
        </Pressable>
      </View>
    </View>
  );
}

function TabButton({ label, active, onPress }) {
  return (
    <Pressable style={[styles.tab, active && styles.tabActive]} onPress={onPress}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

function LevelCard({ level, rank, onPlay }) {
  const theme = themeForPhase(level.themeId);
  const music = musicById(level.musicId);
  const mine = level.author === getPseudo();

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
      onPress={onPlay}
    >
      {/* Pastille biome (couleur du theme) + rang eventuel */}
      <View style={[styles.biome, { backgroundColor: theme.accent }]}>
        <Text style={styles.biomeText}>{rank ? `#${rank}` : '▶'}</Text>
      </View>

      <View style={{ flex: 1 }}>
        <View style={styles.cardTop}>
          <Text style={styles.cardName} numberOfLines={1}>{level.name}</Text>
          {mine && <Text style={styles.mine}>VOUS</Text>}
        </View>
        <Text style={styles.cardAuthor}>par {level.author} · {music.title}</Text>
        <View style={styles.cardMeta}>
          <Text style={[styles.diff, { color: DIFF_COLORS[level.difficulty] || PALETTE.white }]}>
            {level.difficulty.toUpperCase()}
          </Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaText}>{level.notes.length} notes</Text>
          <Text style={styles.metaDot}>·</Text>
          <Text style={styles.metaText}>{level.plays} parties</Text>
        </View>
      </View>

      <Text style={styles.playIcon}>▶</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: 20, marginBottom: 14, gap: 12 },
  backBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  backText: { color: PALETTE.white, fontSize: 20, fontWeight: '900' },
  title: { color: PALETTE.white, fontSize: 24, fontWeight: '900', letterSpacing: 2 },
  subtitle: { color: PALETTE.goldSoft, fontSize: 12, letterSpacing: 1, marginTop: 2 },
  pseudo: { color: PALETTE.gold, fontSize: 13, fontWeight: '800' },
  tabs: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 11, borderRadius: 14, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center' },
  tabActive: { borderColor: PALETTE.gold, backgroundColor: 'rgba(245,196,81,0.15)' },
  tabText: { color: PALETTE.white, fontSize: 12, fontWeight: '800', letterSpacing: 1, opacity: 0.7 },
  tabTextActive: { color: PALETTE.gold, opacity: 1 },
  list: { flex: 1, paddingHorizontal: 20 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(26,16,36,0.72)',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 14,
    marginBottom: 12,
  },
  biome: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  biomeText: { color: PALETTE.ink, fontSize: 15, fontWeight: '900' },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardName: { color: PALETTE.white, fontSize: 17, fontWeight: '900', letterSpacing: 0.5, flexShrink: 1 },
  mine: { color: PALETTE.ink, backgroundColor: PALETTE.gold, fontSize: 9, fontWeight: '900', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  cardAuthor: { color: PALETTE.goldSoft, fontSize: 12, marginTop: 2 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 5 },
  diff: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  metaDot: { color: PALETTE.white, opacity: 0.4 },
  metaText: { color: PALETTE.white, opacity: 0.65, fontSize: 11 },
  playIcon: { color: PALETTE.gold, fontSize: 18, fontWeight: '900' },
  footer: { position: 'absolute', left: 20, right: 20, bottom: 26 },
  createBtn: { paddingVertical: 17, borderRadius: 28, alignItems: 'center', backgroundColor: PALETTE.gold, elevation: 6 },
  createText: { color: PALETTE.ink, fontSize: 16, fontWeight: '900', letterSpacing: 2 },
});
