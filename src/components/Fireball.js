import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useDerivedValue,
  Extrapolation,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Defs, RadialGradient, Stop } from 'react-native-svg';

import { PALETTE } from '../theme/colors';

const SIZE = 54;

/**
 * Boule de feu crachee par le dragon. Elle voyage de `from` (gueule) vers
 * `to` (chevalier) et arrive PILE a `arriveTime` = instant de la note,
 * synchronisant l'action du joueur avec l'impact.
 */
export default function Fireball({ fireball, songTime, from, to }) {
  const { spawnTime, arriveTime } = fireball;
  const dur = Math.max(1, arriveTime - spawnTime);

  const p = useDerivedValue(() => {
    'worklet';
    return (songTime.value - spawnTime) / dur;
  });

  const style = useAnimatedStyle(() => {
    const prog = p.value;
    const x = interpolate(prog, [0, 1], [from.x, to.x], Extrapolation.CLAMP);
    // Trajectoire en cloche (lob).
    const baseY = interpolate(prog, [0, 1], [from.y, to.y], Extrapolation.CLAMP);
    const arc = -Math.sin(Math.min(1, Math.max(0, prog)) * Math.PI) * 40;
    const scale = interpolate(prog, [0, 0.2, 1, 1.2], [0.4, 1, 1.15, 1.6], Extrapolation.CLAMP);
    const opacity = interpolate(prog, [0, 0.1, 0.95, 1.15], [0, 1, 1, 0], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [
        { translateX: x - SIZE / 2 },
        { translateY: baseY + arc - SIZE / 2 },
        { scale },
        { rotate: `${prog * 220}deg` },
      ],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, style]}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 54 54">
        <Defs>
          <RadialGradient id="fb" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor="#FFF3C4" />
            <Stop offset="0.45" stopColor={PALETTE.dragonFireCore} />
            <Stop offset="1" stopColor={PALETTE.dragonFire} />
          </RadialGradient>
        </Defs>
        {/* Trainee de flammes */}
        <Path d="M27 6 C34 16 44 20 40 34 C38 44 32 50 27 50 C22 50 15 45 15 35 C15 27 21 24 21 17 C24 21 24 24 27 24 C29 22 28 13 27 6 Z" fill="url(#fb)" />
        <Circle cx="27" cy="34" r="10" fill="#FFE08A" opacity={0.85} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', width: SIZE, height: SIZE, left: 0, top: 0 },
});
