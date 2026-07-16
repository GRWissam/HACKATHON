import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import Svg, { Polygon, Circle, Path } from 'react-native-svg';

import { PALETTE } from '../theme/colors';

/**
 * Particules d'ambiance : poussieres et lueurs dorees qui derivent lentement.
 */
function ParticlesBase({ width, height, count = 16 }) {
  const items = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (i * 61.7) % width,
        size: 2 + (i % 4),
        delay: (i * 273) % 3000,
        dur: 4200 + (i % 5) * 900,
        drift: ((i % 7) - 3) * 12,
        glow: i % 3 === 0,
        top: (i * 89) % height,
      })),
    [width, height, count]
  );

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {items.map((p, i) => (
        <Dust key={i} p={p} height={height} />
      ))}
    </View>
  );
}

// Memoise : la nuee de particules est statique (animation par SharedValues).
export const Particles = React.memo(ParticlesBase);

function Dust({ p, height }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: p.dur, easing: Easing.linear }),
      -1,
      false
    );
  }, []);

  const style = useAnimatedStyle(() => {
    const y = interpolate(t.value, [0, 1], [height * 0.15, -height * 0.15]);
    const x = Math.sin(t.value * Math.PI * 2) * p.drift;
    const opacity = interpolate(t.value, [0, 0.15, 0.85, 1], [0, 0.8, 0.8, 0], Extrapolation.CLAMP);
    return { transform: [{ translateX: x }, { translateY: y }], opacity };
  });

  return (
    <Animated.View style={[{ position: 'absolute', left: p.x, top: p.top }, style]}>
      <Svg width={p.size * 3} height={p.size * 3}>
        {p.glow ? (
          <Circle cx={p.size * 1.5} cy={p.size * 1.5} r={p.size} fill={PALETTE.goldSoft} opacity={0.9} />
        ) : (
          <Circle cx={p.size * 1.5} cy={p.size * 1.5} r={p.size * 0.7} fill={PALETTE.cloud} opacity={0.7} />
        )}
      </Svg>
    </Animated.View>
  );
}

/**
 * Croissant d'energie lance par un coup d'epee : vole du chevalier vers
 * l'ennemi puis se dissipe. Monte, s'anime tout seul, puis est retire de la
 * liste par le parent (comme HitBurst).
 */
export function SlashWave({ from, to, color }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 180, easing: Easing.in(Easing.quad) });
  }, []);

  // Oriente le croissant dans la direction du vol.
  const angle = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;

  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.08, 0.82, 1], [0, 1, 1, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: from.x - 24 + (to.x - from.x) * t.value },
      { translateY: from.y - 24 + (to.y - from.y) * t.value },
      { rotate: `${angle}deg` },
      { scale: 0.8 + t.value * 0.5 },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: 48, height: 48 }, style]}>
      <Svg width={48} height={48} viewBox="0 0 48 48">
        <Path d="M14 4 Q40 24 14 44 Q26 24 14 4 Z" fill={color} />
        <Path d="M14 10 Q34 24 14 38 Q22 24 14 10 Z" fill={PALETTE.white} opacity={0.55} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Onde de choc geometrique (mash reussi) : le dragon est repousse.
 * Pilotee par la SharedValue `shockwave` (0..1).
 */
export function ShockWave({ shockwave, x, y, size = 260 }) {
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(shockwave.value, [0, 0.2, 1], [0, 0.9, 0], Extrapolation.CLAMP),
    transform: [{ scale: 0.2 + shockwave.value * 1.6 }],
  }));

  const c = size / 2;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.shock, { left: x - c, top: y - c, width: size, height: size }, style]}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Polygon
          points={`${c},6 ${size - 6},${c} ${c},${size - 6} 6,${c}`}
          fill="none"
          stroke={PALETTE.white}
          strokeWidth="6"
        />
        <Polygon
          points={`${c},34 ${size - 34},${c} ${c},${size - 34} 34,${c}`}
          fill="none"
          stroke={PALETTE.gold}
          strokeWidth="3"
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shock: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
