import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
  Extrapolation,
} from 'react-native-reanimated';

import { PALETTE } from '../theme/colors';

const PARTS = [0, 60, 120, 180, 240, 300];

/**
 * Eclatement facon OSU quand une note est reussie : un anneau qui se dilate +
 * des eclats geometriques qui giclent. S'auto-detruit apres ~450ms.
 */
export default function HitBurst({ x, y, color = PALETTE.perfect }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 450, easing: Easing.out(Easing.quad) });
  }, []);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.2, 1], [0.9, 0.7, 0], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(t.value, [0, 1], [0.4, 2.4], Extrapolation.CLAMP) }],
  }));

  return (
    <View style={[styles.wrap, { left: x - 40, top: y - 40 }]} pointerEvents="none">
      <Animated.View style={[styles.ring, { borderColor: color }, ringStyle]} />
      {PARTS.map((deg) => (
        <Shard key={deg} t={t} deg={deg} color={color} />
      ))}
    </View>
  );
}

function Shard({ t, deg, color }) {
  const rad = (deg * Math.PI) / 180;
  const style = useAnimatedStyle(() => {
    const dist = interpolate(t.value, [0, 1], [8, 48], Extrapolation.CLAMP);
    return {
      opacity: interpolate(t.value, [0, 0.7, 1], [1, 0.8, 0], Extrapolation.CLAMP),
      transform: [
        { translateX: Math.cos(rad) * dist },
        { translateY: Math.sin(rad) * dist },
        { rotate: `${t.value * 260}deg` },
        { scale: interpolate(t.value, [0, 1], [1, 0.3], Extrapolation.CLAMP) },
      ],
    };
  });
  return <Animated.View style={[styles.shard, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', width: 80, height: 80, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 64, height: 64, borderRadius: 32, borderWidth: 4 },
  shard: { position: 'absolute', width: 10, height: 10, borderRadius: 2 },
});
