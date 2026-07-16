import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withDelay,
  withTiming,
  interpolate,
  Easing,
} from 'react-native-reanimated';
import Svg, { Path, Circle, Ellipse, Line } from 'react-native-svg';

import { PALETTE } from '../theme/colors';

/**
 * Faune ambiante qui traverse le ciel pendant un niveau : des OISEAUX qui
 * planent en battant des ailes et de petits INSECTES qui volettent. Purement
 * decoratif (pointerEvents none), teinte selon le biome.
 *  - birdColor : couleur des oiseaux (silhouette)
 *  - bugColor  : couleur des insectes
 *  - birds / bugs : nombre d'elements
 */
function FlyingLife({
  width,
  height,
  birdColor = PALETTE.silhouetteShade,
  bugColor = PALETTE.goldSoft,
  birds = 3,
  bugs = 2,
}) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {BIRDS.slice(0, birds).map((b, i) => (
        <Bird key={`b${i}`} width={width} height={height} color={birdColor} {...b} />
      ))}
      {BUGS.slice(0, bugs).map((b, i) => (
        <Bug key={`g${i}`} width={width} height={height} color={bugColor} {...b} />
      ))}
    </View>
  );
}

// Oiseau : silhouette "mouette" qui traverse l'ecran, monte/descend doucement
// et bat des ailes (on ecrase la silhouette en Y pour simuler le battement).
function Bird({ width, height, color, yf, size, dur, delay, dir, flapMs }) {
  const cross = useSharedValue(0);
  const flap = useSharedValue(0);
  useEffect(() => {
    cross.value = withDelay(delay, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false));
    flap.value = withRepeat(withTiming(1, { duration: flapMs, easing: Easing.inOut(Easing.sin) }), -1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const wrapStyle = useAnimatedStyle(() => {
    const x = dir > 0
      ? interpolate(cross.value, [0, 1], [-60, width + 60])
      : interpolate(cross.value, [0, 1], [width + 60, -60]);
    const y = height * yf + Math.sin(cross.value * Math.PI * 3) * (height * 0.03);
    return { transform: [{ translateX: x }, { translateY: y }, { scaleX: dir > 0 ? 1 : -1 }] };
  });
  const flapStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: interpolate(flap.value, [0, 1], [1, 0.42]) }],
  }));

  return (
    <Animated.View style={[styles.abs, { left: 0, top: 0 }, wrapStyle]}>
      <Animated.View style={flapStyle}>
        <Svg width={size} height={size * 0.5} viewBox="0 0 32 16">
          <Path
            d="M1 11 Q9 1 16 8 Q23 1 31 11"
            stroke={color}
            strokeWidth={2.6}
            fill="none"
            strokeLinecap="round"
          />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

// Insecte : petit point qui volette en boucle (mouvement de Lissajous).
function Bug({ width, height, color, xf, yf, rx, ry, dur, delay, size }) {
  const t = useSharedValue(0);
  const wing = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false));
    wing.value = withRepeat(withTiming(1, { duration: 120, easing: Easing.linear }), -1, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => {
    const a = t.value * Math.PI * 2;
    return {
      transform: [
        { translateX: width * xf + Math.cos(a) * width * rx },
        { translateY: height * yf + Math.sin(a * 1.6) * height * ry },
      ],
    };
  });
  const wingStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: interpolate(wing.value, [0, 1], [1, 0.4]) }] }));
  return (
    <Animated.View style={[styles.abs, { left: 0, top: 0 }, style]}>
      <Animated.View style={wingStyle}>
        <Svg width={size} height={size} viewBox="0 0 12 12">
          <Ellipse cx="3.5" cy="6" rx="3" ry="2" fill={color} opacity={0.5} />
          <Ellipse cx="8.5" cy="6" rx="3" ry="2" fill={color} opacity={0.5} />
          <Circle cx="6" cy="6" r="2" fill={color} />
          <Line x1="6" y1="6" x2="9" y2="3" stroke={color} strokeWidth="0.8" />
        </Svg>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});

const BIRDS = [
  { yf: 0.12, size: 34, dur: 14000, delay: 0, dir: -1, flapMs: 360 },
  { yf: 0.2, size: 24, dur: 18000, delay: 2600, dir: -1, flapMs: 420 },
  { yf: 0.09, size: 20, dur: 22000, delay: 6000, dir: 1, flapMs: 480 },
  { yf: 0.26, size: 28, dur: 16000, delay: 9000, dir: -1, flapMs: 380 },
];

const BUGS = [
  { xf: 0.34, yf: 0.32, rx: 0.08, ry: 0.05, dur: 4200, delay: 0, size: 12 },
  { xf: 0.7, yf: 0.26, rx: 0.06, ry: 0.06, dur: 5200, delay: 1200, size: 10 },
  { xf: 0.52, yf: 0.38, rx: 0.1, ry: 0.04, dur: 6000, delay: 2400, size: 11 },
];

// Memoise : ne se re-rend qu'au changement de biome (couleurs/densite).
export default React.memo(FlyingLife);
