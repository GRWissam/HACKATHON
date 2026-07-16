import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { PALETTE } from '../theme/colors';

/**
 * Petite barre de progression (avec pourcentage) affichee en haut pendant le
 * niveau : indique ou l'on en est dans la piste (temps ecoule / duree totale).
 */
export default function LevelProgress({ songTime, total, accent = PALETTE.gold, top = 46 }) {
  const [pct, setPct] = useState(0);

  useEffect(() => {
    const iv = setInterval(() => {
      const p = total > 0 ? Math.min(1, Math.max(0, songTime.value / total)) : 0;
      setPct(Math.round(p * 100));
    }, 150);
    return () => clearInterval(iv);
  }, [songTime, total]);

  // On anime scaleX (transform, sur le thread UI) plutot que width : eviter un
  // relayout a chaque frame = beaucoup moins de charge / de jank.
  const fillStyle = useAnimatedStyle(() => {
    const p = total > 0 ? Math.min(1, Math.max(0, songTime.value / total)) : 0;
    return { transform: [{ scaleX: p }] };
  });

  return (
    <View style={[styles.wrap, { top }]} pointerEvents="none">
      <Text style={[styles.label, { color: accent }]}>{pct}%</Text>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, { backgroundColor: accent }, fillStyle]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  label: { fontSize: 10, fontWeight: '800', letterSpacing: 1, marginBottom: 3, opacity: 0.95 },
  track: {
    width: 132,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.16)',
    overflow: 'hidden',
  },
  // width:100% + transformOrigin gauche : scaleX part de la gauche et remplit.
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 132, borderRadius: 3, transformOrigin: 'left center' },
});
