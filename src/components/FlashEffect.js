import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Polygon } from 'react-native-svg';

import { PALETTE } from '../theme/colors';

/**
 * Scintillement blanc geometrique (etincelle en etoile) declenche sur un
 * "Perfect". Pilote par la SharedValue `flash` (0..1).
 */
export default function FlashEffect({ flash, size = 130, style }) {
  const aStyle = useAnimatedStyle(() => ({
    opacity: flash.value,
    transform: [{ scale: 0.5 + flash.value * 0.9 }, { rotate: `${flash.value * 35}deg` }],
  }));

  const c = size / 2;
  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { width: size, height: size }, style, aStyle]}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Etoile a 4 branches (flash principal) */}
        <Polygon
          points={`${c},0 ${c * 1.18},${c * 0.82} ${size},${c} ${c * 1.18},${c * 1.18} ${c},${size} ${c * 0.82},${c * 1.18} 0,${c} ${c * 0.82},${c * 0.82}`}
          fill={PALETTE.white}
        />
        {/* Croix fine (branche diagonale) */}
        <Polygon
          points={`${c},${c * 0.35} ${c * 1.08},${c * 0.92} ${c * 1.65},${c} ${c * 1.08},${c * 1.08} ${c},${c * 1.65} ${c * 0.92},${c * 1.08} ${c * 0.35},${c} ${c * 0.92},${c * 0.92}`}
          fill={PALETTE.goldSoft}
          opacity={0.9}
        />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
