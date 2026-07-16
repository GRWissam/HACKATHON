import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  Easing,
  Extrapolation,
} from 'react-native-reanimated';

import { PALETTE } from '../theme/colors';
import { APPROACH_MS, HIT_WINDOW_MS } from '../data/levelOneBeatmap';

const R = 34; // rayon du cercle
const D = R * 2;

// Le cercle se materialise VITE : pleine opacite a 25% de l'approche (~325ms)...
const FADE_P = 0.25;
// ...et passe au VERT des qu'il est a 100% (signal "note armee").
const READY_GREEN = PALETTE.perfect;
// Les notes doubles sont NETTEMENT plus grosses (difference lisible d'un coup
// d'oeil avec un tap classique) ; a la 1re pression elles retrecissent a la
// taille d'un tap normal (1.6 x 0.62 ~= 1).
const DOUBLE_SIZE = 1.6;
const SHRINK = 0.62;

/**
 * Cercle facon OSU : materialisation rapide, puis le cercle devient VERT a
 * pleine opacite. Un cercle d'approche se referme dessus, un NUMERO indique
 * l'ordre. Quand l'approche colle au cercle -> c'est le moment de taper.
 *  - double_tap : cercle plus GROS + badge du nombre de pressions restantes ;
 *    il retrecit a la 1re pression (via la prop `presses`) et le moteur le
 *    resout (donc il disparait) a la 2e.
 */
export default function OsuHitObject({ note, songTime, x, y, color = PALETTE.tapColor, presses = 0 }) {
  const isDouble = note.type === 'double_tap';
  const size = isDouble ? DOUBLE_SIZE : 1;

  // Retrecissement quand une pression a ete validee sur la note double.
  const shrink = useSharedValue(1);
  useEffect(() => {
    if (presses > 0) {
      shrink.value = withTiming(SHRINK, { duration: 130, easing: Easing.out(Easing.quad) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presses]);

  const p = useDerivedValue(() => {
    'worklet';
    const start = note.timeMs - APPROACH_MS;
    return (songTime.value - start) / APPROACH_MS; // 0 -> 1 a l'instant du tap
  });

  const wrapStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      p.value,
      [0, FADE_P, 1 + HIT_WINDOW_MS / APPROACH_MS, 1.3],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return { opacity, transform: [{ scale: size * shrink.value }] };
  });

  // L'anneau d'approche est d'autant plus opaque qu'on est PROCHE du moment
  // de taper : quasi transparent au loin, pleine opacite sur le beat.
  const approachStyle = useAnimatedStyle(() => {
    const scale = interpolate(p.value, [0, 1], [3.2, 1], Extrapolation.CLAMP);
    const opacity = interpolate(p.value, [0, 0.85, 1, 1.05], [0.08, 0.8, 1, 0], Extrapolation.CLAMP);
    return { opacity, transform: [{ scale }] };
  });

  // Couleur : teinte du biome pendant la materialisation -> VERT a 100%.
  const ringColor = useAnimatedStyle(() => ({
    borderColor: interpolateColor(p.value, [FADE_P - 0.04, FADE_P + 0.04], [color, READY_GREEN]),
  }));
  const fillColor = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(p.value, [FADE_P - 0.04, FADE_P + 0.04], [color, READY_GREEN]),
  }));

  const hitStyle = useAnimatedStyle(() => {
    // Le cercle grandit doucement pendant sa materialisation...
    const grow = interpolate(p.value, [0, FADE_P], [0.72, 1], Extrapolation.CLAMP);
    // ...puis petit "pop" quand on arrive sur le beat.
    const pop = interpolate(p.value, [0.95, 1, 1.1], [1, 1.08, 1], Extrapolation.CLAMP);
    return { transform: [{ scale: grow * pop }] };
  });

  const remaining = Math.max(1, 2 - presses); // pressions restantes affichees

  return (
    <Animated.View style={[styles.wrap, { left: x - R, top: y - R }, wrapStyle]} pointerEvents="none">
      <Animated.View style={[styles.approach, { borderColor: color }, approachStyle]} />
      <Animated.View style={[styles.hit, ringColor, hitStyle]}>
        <Animated.View style={[styles.fill, fillColor]} />
        {/* Ombrage flat : croissant sombre en bas + reflet clair en haut */}
        <View style={styles.shade} />
        <View style={styles.sheen} />
        {isDouble && <View style={[styles.innerRing, { borderColor: PALETTE.white }]} />}
        <Text style={styles.num}>{note.combo}</Text>
      </Animated.View>
      {isDouble && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>x{remaining}</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', width: D, height: D, alignItems: 'center', justifyContent: 'center' },
  approach: { position: 'absolute', width: D, height: D, borderRadius: R, borderWidth: 2 },
  hit: { width: D, height: D, borderRadius: R, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  fill: { position: 'absolute', width: D - 12, height: D - 12, borderRadius: (D - 12) / 2, opacity: 0.42 },
  shade: { position: 'absolute', bottom: 5, width: D - 24, height: (D - 24) / 2.4, borderRadius: (D - 24) / 2, backgroundColor: 'rgba(0,0,0,0.22)' },
  sheen: { position: 'absolute', top: 8, left: 14, width: D * 0.4, height: D * 0.16, borderRadius: D * 0.1, backgroundColor: 'rgba(255,255,255,0.32)', transform: [{ rotate: '-18deg' }] },
  innerRing: { position: 'absolute', width: D - 20, height: D - 20, borderRadius: (D - 20) / 2, borderWidth: 2, opacity: 0.8 },
  num: { color: PALETTE.white, fontSize: 26, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
  badge: { position: 'absolute', bottom: -8, right: -8, backgroundColor: PALETTE.doubleTapColor, borderRadius: 11, minWidth: 30, paddingHorizontal: 6, paddingVertical: 3, alignItems: 'center', borderWidth: 2, borderColor: PALETTE.white },
  badgeText: { color: PALETTE.ink, fontSize: 14, fontWeight: '900' },
});
