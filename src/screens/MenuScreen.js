import React, { useState } from 'react';
import { StyleSheet, View, Text, Pressable, Dimensions } from 'react-native';

import Backdrop from '../components/Backdrop';
import { PALETTE } from '../theme/colors';
import { getPseudo } from '../data/communityStore';

const { width: W, height: H } = Dimensions.get('window');

export default function MenuScreen({ onPlay, onCommunity }) {
  const [panel, setPanel] = useState(null); // 'options' | 'credits' | null
  const pseudo = getPseudo();

  return (
    <View style={styles.root}>
      <Backdrop width={W} height={H} dayNight={0.5} />

      <View style={styles.content}>
        <Text style={styles.title}>HISTORIZ</Text>
        <Text style={styles.subtitle}>Chapitre 1</Text>
        {pseudo ? <Text style={styles.welcome}>⚔ Chevalier {pseudo}</Text> : null}

        <View style={styles.menu}>
          <MenuButton label="JOUER" primary onPress={onPlay} />
          <MenuButton label="COMMUNAUTE" onPress={onCommunity} />
          <MenuButton label="OPTIONS" onPress={() => setPanel('options')} />
          <MenuButton label="CREDITS" onPress={() => setPanel('credits')} />
        </View>
      </View>

      {panel && (
        <Pressable style={styles.panelWrap} onPress={() => setPanel(null)}>
          <View style={styles.panel}>
            {panel === 'options' ? (
              <>
                <Text style={styles.panelTitle}>OPTIONS</Text>
                <Text style={styles.panelLine}>Difficulte : Die &amp; Retry (stricte)</Text>
                <Text style={styles.panelLine}>Fenetre de precision : +/- 150 ms</Text>
                <Text style={styles.panelLine}>Musique : Exalted Bard Buff</Text>
              </>
            ) : (
              <>
                <Text style={styles.panelTitle}>CREDITS</Text>
                <Text style={styles.panelLine}>Concept &amp; Design : Mukiz</Text>
                <Text style={styles.panelLine}>Musique : [electromedieval] Exalted Bard Buff</Text>
                <Text style={styles.panelLine}>Prototype : HISTORIZ MVP</Text>
              </>
            )}
            <Text style={styles.panelClose}>Toucher pour fermer</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

function MenuButton({ label, onPress, primary }) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.btn,
        primary && styles.btnPrimary,
        pressed && { transform: [{ scale: 0.97 }], opacity: 0.9 },
      ]}
      onPress={onPress}
    >
      <Text style={[styles.btnText, primary && styles.btnTextPrimary]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: H * 0.06 },
  title: { color: PALETTE.white, fontSize: 52, fontWeight: '900', letterSpacing: 5, textShadowColor: PALETTE.gold, textShadowRadius: 12, textShadowOffset: { width: 0, height: 2 } },
  subtitle: { color: PALETTE.goldSoft, fontSize: 15, letterSpacing: 3, marginTop: 4, marginBottom: 8 },
  welcome: { color: PALETTE.white, opacity: 0.75, fontSize: 13, letterSpacing: 1, marginBottom: 34 },
  menu: { width: W * 0.7, gap: 16 },
  btn: {
    paddingVertical: 16,
    borderRadius: 28,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: PALETTE.inputZoneBorder,
    backgroundColor: 'rgba(26,16,36,0.5)',
  },
  btnPrimary: { backgroundColor: PALETTE.gold, borderColor: PALETTE.gold },
  btnText: { color: PALETTE.white, fontSize: 18, fontWeight: '800', letterSpacing: 3 },
  btnTextPrimary: { color: PALETTE.ink },
  panelWrap: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(10,5,16,0.7)', alignItems: 'center', justifyContent: 'center' },
  panel: { width: W * 0.82, backgroundColor: PALETTE.skyNightBottom, borderRadius: 20, padding: 26, borderWidth: 1.5, borderColor: PALETTE.inputZoneBorder },
  panelTitle: { color: PALETTE.gold, fontSize: 22, fontWeight: '900', letterSpacing: 3, marginBottom: 18 },
  panelLine: { color: PALETTE.white, fontSize: 15, marginBottom: 10, opacity: 0.9 },
  panelClose: { color: PALETTE.goldSoft, fontSize: 12, marginTop: 18, textAlign: 'center', opacity: 0.7 },
});
