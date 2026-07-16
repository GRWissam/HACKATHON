import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';

import ParallaxBackground from './ParallaxBackground';
import { Particles } from './Particles';

/**
 * Fond de scene "Crepuscule d'or" statique pour les menus.
 * dayNight fige l'ambiance (0 jour .. 1 nuit).
 */
export default function Backdrop({ width, height, dayNight = 0.4, children }) {
  const dn = useSharedValue(dayNight);
  const scroll = useSharedValue(0);
  return (
    <View style={[StyleSheet.absoluteFill, { width, height }]}>
      <ParallaxBackground width={width} height={height} dayNight={dn} scroll={scroll} />
      <Particles width={width} height={height} count={14} />
      {children}
    </View>
  );
}
