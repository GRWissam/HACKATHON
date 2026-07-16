import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  Extrapolation,
} from 'react-native-reanimated';
import Svg, { Line, Polygon } from 'react-native-svg';

import { PALETTE } from '../theme/colors';
import {
  APPROACH_MS,
  FADE_IN_MS,
  SLIDE_EXTRA_MS,
  SLIDE_LATE_MS,
} from '../data/levelOneBeatmap';

const R = 30;
const D = R * 2;
const L = 88; // longueur du trait (raccourci : limite les superpositions)
const TRACK_W = 26;
const SS = 2 * (L + R); // taille du canvas (start au centre)
const C = SS / 2;

const DIRS = {
  up: { x: 0, y: -1, angle: 0 },
  down: { x: 0, y: 1, angle: 180 },
  left: { x: -1, y: 0, angle: -90 },
  right: { x: 1, y: 0, angle: 90 },
};

/**
 * Slider DIRECTIONNEL facon OSU pour le glissement. Un TRAIT part du cercle de
 * depart (avec cercle d'approche + numero) et pointe dans la direction a
 * glisser. Une bille file le long du trait -> "glissez dans ce sens".
 */
export default function OsuSlider({ note, songTime, x, y, color = PALETTE.perfect }) {
  const dir = DIRS[note.dir] || DIRS.up;
  const ex = C + dir.x * L;
  const ey = C + dir.y * L;

  const p = useDerivedValue(() => {
    'worklet';
    const start = note.timeMs - APPROACH_MS;
    return (songTime.value - start) / APPROACH_MS;
  });

  // Temps ecoule (ms) par rapport au beat : negatif avant, positif apres.
  // Sert a l'opacite d'un slide-decor BONUS : il apparait 0,3s plus tot avec
  // un fondu doux, reste pleinement visible tant qu'il est faisable, puis
  // s'efface en silence a la fin de sa fenetre (SLIDE_LATE_MS).
  const dt = useDerivedValue(() => {
    'worklet';
    return songTime.value - note.timeMs;
  });

  const wrapStyle = useAnimatedStyle(() => {
    const appearAt = -(APPROACH_MS + SLIDE_EXTRA_MS);
    const opacity = interpolate(
      dt.value,
      [appearAt, appearAt + FADE_IN_MS, SLIDE_LATE_MS - 400, SLIDE_LATE_MS],
      [0, 1, 1, 0],
      Extrapolation.CLAMP
    );
    return { opacity };
  });

  // Comme les cercles : anneau quasi transparent au loin, opaque sur le beat.
  const approachStyle = useAnimatedStyle(() => {
    const scale = interpolate(p.value, [0, 1], [3.2, 1], Extrapolation.CLAMP);
    const opacity = interpolate(p.value, [0, 0.85, 1, 1.05], [0.08, 0.8, 1, 0], Extrapolation.CLAMP);
    return { opacity, transform: [{ scale }] };
  });

  const ballStyle = useAnimatedStyle(() => {
    const f = interpolate(p.value, [0.55, 1.05], [0, 1], Extrapolation.CLAMP);
    const opacity = interpolate(p.value, [0.5, 0.6, 1.1, 1.25], [0, 1, 1, 0], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ translateX: dir.x * L * f }, { translateY: dir.y * L * f }],
    };
  });

  const arrowStyle = useAnimatedStyle(() => {
    const bob = interpolate(p.value % 1, [0, 0.5, 1], [4, -4, 4]);
    return { transform: [{ translateX: dir.x * bob }, { translateY: dir.y * bob }] };
  });

  return (
    <Animated.View style={[styles.wrap, { left: x - C, top: y - C }, wrapStyle]} pointerEvents="none">
      {/* Trait (track) */}
      <Svg width={SS} height={SS} style={StyleSheet.absoluteFill}>
        <Line x1={C} y1={C} x2={ex} y2={ey} stroke={PALETTE.white} strokeWidth={TRACK_W} strokeLinecap="round" opacity={0.26} />
        <Line x1={C} y1={C} x2={ex} y2={ey} stroke={color} strokeWidth={TRACK_W - 10} strokeLinecap="round" opacity={0.5} />
      </Svg>

      {/* Fleche a l'extremite, orientee dans la direction */}
      <Animated.View style={[{ position: 'absolute', left: ex - 14, top: ey - 14 }, arrowStyle]}>
        <View style={{ transform: [{ rotate: `${dir.angle}deg` }] }}>
          <Svg width={28} height={28} viewBox="0 0 28 28">
            <Polygon points="14,2 26,22 14,16 2,22" fill={PALETTE.white} />
          </Svg>
        </View>
      </Animated.View>

      {/* Cercle d'approche + depart (au centre) */}
      <Animated.View style={[styles.approach, { left: C - R, top: C - R, borderColor: color }, approachStyle]} />
      <View style={[styles.hit, { left: C - R, top: C - R, borderColor: color }]}>
        <View style={[styles.fill, { backgroundColor: color }]} />
        <Text style={styles.num}>{note.combo}</Text>
      </View>

      {/* Bille qui glisse */}
      <Animated.View style={[styles.ball, { left: C - 13, top: C - 13, borderColor: color }, ballStyle]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', width: SS, height: SS },
  approach: { position: 'absolute', width: D, height: D, borderRadius: R, borderWidth: 2 },
  hit: { position: 'absolute', width: D, height: D, borderRadius: R, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  fill: { position: 'absolute', width: D - 12, height: D - 12, borderRadius: (D - 12) / 2, opacity: 0.42 },
  num: { color: PALETTE.white, fontSize: 24, fontWeight: '900', textShadowColor: 'rgba(0,0,0,0.5)', textShadowRadius: 4 },
  ball: { position: 'absolute', width: 26, height: 26, borderRadius: 13, borderWidth: 4, backgroundColor: PALETTE.white },
});
