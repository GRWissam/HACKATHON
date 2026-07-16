import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View, Dimensions } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
  Extrapolation,
} from 'react-native-reanimated';

import { PALETTE } from '../theme/colors';

const { height: H } = Dimensions.get('window');

// Paliers de combo : plus la serie monte, plus c'est chaud.
const TIERS = [
  { min: 30, label: 'LEGENDAIRE !', color: '#C79BFF' },
  { min: 20, label: 'EN FEU !', color: '#FF5A2A' },
  { min: 10, label: 'SUPER !', color: '#FFB020' },
  { min: 5, label: 'BIEN !', color: '#F5C451' },
];
const tierFor = (c) => TIERS.find((t) => c >= t.min) || null;

/**
 * Compteur de combo stylise (campagne + niveaux communautaires).
 *  - pop + petite rotation aleatoire a chaque hit
 *  - paliers colores avec label (x5 BIEN ! -> x30 LEGENDAIRE !)
 *  - onde de choc quand on franchit un palier
 *  - "COMBO BRISE !" qui tombe quand une serie >= 5 est perdue
 * Se positionne tout seul en bas-centre de l'ecran.
 */
export default function ComboMeter({ combo, accent = PALETTE.gold }) {
  const prevRef = useRef(0);
  const timerRef = useRef(null);
  const [broken, setBroken] = useState(0); // valeur de la serie perdue

  const pop = useSharedValue(1);
  const rot = useSharedValue(0);
  const burst = useSharedValue(1); // 1 = onde terminee/invisible
  const brk = useSharedValue(1); // 1 = texte de casse invisible

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = combo;

    if (combo > prev) {
      // Hit : pop + inclinaison aleatoire, plus violent au changement de palier.
      const milestone = tierFor(combo) !== tierFor(prev);
      pop.value = withSequence(
        withTiming(milestone ? 1.6 : 1.26, { duration: 90, easing: Easing.out(Easing.quad) }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
      rot.value = withSequence(
        withTiming((Math.random() - 0.5) * 14, { duration: 90 }),
        withTiming(0, { duration: 240 })
      );
      if (milestone) {
        burst.value = 0;
        burst.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) });
      }
    } else if (combo === 0 && prev >= 5) {
      // Serie perdue : le compteur tombe et s'efface.
      setBroken(prev);
      brk.value = 0;
      brk.value = withTiming(1, { duration: 650, easing: Easing.in(Easing.quad) });
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setBroken(0), 680);
    }
    return () => clearTimeout(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combo]);

  const numStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }, { rotate: `${rot.value}deg` }],
  }));
  const burstStyle = useAnimatedStyle(() => ({
    opacity: interpolate(burst.value, [0, 0.7, 1], [0.85, 0.35, 0], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(burst.value, [0, 1], [0.5, 2.8], Extrapolation.CLAMP) }],
  }));
  const brokenStyle = useAnimatedStyle(() => ({
    opacity: 1 - brk.value,
    transform: [{ translateY: brk.value * 36 }, { rotate: `${brk.value * -10}deg` }],
  }));

  const tier = tierFor(combo);
  const color = tier ? tier.color : accent;
  // Le chiffre grossit doucement avec la serie.
  const fontSize = 27 + Math.min(combo, 40) * 0.45;

  if (combo < 2 && !broken) return null;

  return (
    <View style={styles.wrap} pointerEvents="none">
      {combo >= 2 && (
        <>
          {/* Onde de choc au franchissement de palier */}
          <Animated.View style={[styles.burst, { borderColor: color }, burstStyle]} />
          <Animated.View style={[styles.center, numStyle]}>
            <Text
              style={[
                styles.num,
                { color, fontSize, textShadowColor: color, textShadowRadius: tier ? 14 : 8 },
              ]}
            >
              x{combo}
            </Text>
            {tier && <Text style={[styles.label, { color }]}>{tier.label}</Text>}
          </Animated.View>
        </>
      )}
      {broken > 0 && combo < 2 && (
        <Animated.View style={[styles.center, brokenStyle]}>
          <Text style={styles.brokenNum}>x{broken}</Text>
          <Text style={styles.brokenLabel}>COMBO BRISE !</Text>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    // Au-dessus de la barre d'indice du bas de l'ecran de jeu (~66px).
    bottom: H * 0.09,
    alignItems: 'center',
    justifyContent: 'center',
    height: 96,
  },
  center: { alignItems: 'center' },
  burst: { position: 'absolute', width: 74, height: 74, borderRadius: 37, borderWidth: 3 },
  num: {
    fontWeight: '900',
    letterSpacing: 1.5,
    textShadowOffset: { width: 0, height: 0 },
  },
  label: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 3,
    marginTop: -2,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowRadius: 6,
  },
  brokenNum: {
    color: PALETTE.danger,
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 1.5,
    textShadowColor: PALETTE.danger,
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
  brokenLabel: { color: PALETTE.danger, fontSize: 12, fontWeight: '900', letterSpacing: 3, marginTop: -1 },
});
