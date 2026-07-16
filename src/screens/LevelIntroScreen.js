import React from 'react';
import { StyleSheet, View, Text, Pressable, Dimensions } from 'react-native';

import Backdrop from '../components/Backdrop';
import Knight from '../components/Knight';
import Dragon from '../components/Dragon';
import { PALETTE } from '../theme/colors';

const { width: W, height: H } = Dimensions.get('window');

export default function LevelIntroScreen({ onBegin, onBack }) {
  return (
    <View style={styles.root}>
      <Backdrop width={W} height={H} dayNight={0.3}>
        <View style={styles.duel} pointerEvents="none">
          {/* Chevalier STATIQUE (idle = cycle de marche, bizarre a l'arret) */}
          <Knight width={W * 0.32} />
          <Dragon width={W * 0.5} idle />
        </View>
      </Backdrop>

      <View style={styles.top}>
        <Text style={styles.chapter}>CHAPITRE 1  ·  HARDCORE</Text>
        <Text style={styles.title}>Le Petit{'\n'}Prince</Text>
        <Text style={styles.blurb}>
          Le chevalier court sans fin a travers 5 biomes. Batissez le monde et
          survivez au rythme :
        </Text>
        <View style={styles.controls}>
          <Text style={styles.ctrl}>TAP  —  la Lame : trancher projectiles & obstacles</Text>
          <Text style={styles.ctrl}>DOUBLE-TAP  —  l'Egide : parer coups lourds & lasers</Text>
          <Text style={styles.ctrl}>GLISSER  —  batir le decor (bonus, sans risque)</Text>
          <Text style={styles.ctrlWarn}>1 seule vie — la moindre erreur = mort. Die & retry.</Text>
        </View>
      </View>

      <View style={styles.bottom}>
        <Pressable style={styles.begin} onPress={onBegin}>
          <Text style={styles.beginText}>COMMENCER</Text>
        </Pressable>
        <Pressable style={styles.back} onPress={onBack}>
          <Text style={styles.backText}>Retour</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  duel: { position: 'absolute', bottom: H * 0.20, left: 0, right: 0, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', opacity: 0.95 },
  top: { position: 'absolute', top: H * 0.1, left: 26, right: 26 },
  chapter: { color: PALETTE.gold, fontSize: 15, letterSpacing: 5, fontWeight: '800' },
  title: { color: PALETTE.white, fontSize: 40, fontWeight: '900', marginTop: 8, lineHeight: 44 },
  blurb: { color: PALETTE.goldSoft, fontSize: 15, lineHeight: 22, marginTop: 18, opacity: 0.95 },
  controls: { marginTop: 16, gap: 8 },
  ctrl: { color: PALETTE.white, fontSize: 12.5, opacity: 0.9, letterSpacing: 0.5 },
  ctrlWarn: { color: PALETTE.danger, fontSize: 12.5, fontWeight: '800', letterSpacing: 0.5, marginTop: 6 },
  bottom: { position: 'absolute', bottom: H * 0.06, left: 26, right: 26, alignItems: 'center' },
  begin: { backgroundColor: PALETTE.gold, paddingVertical: 17, paddingHorizontal: 70, borderRadius: 30 },
  beginText: { color: PALETTE.ink, fontSize: 19, fontWeight: '900', letterSpacing: 3 },
  back: { marginTop: 16, padding: 10 },
  backText: { color: PALETTE.white, fontSize: 14, opacity: 0.7, letterSpacing: 1 },
});
