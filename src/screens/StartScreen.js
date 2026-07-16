import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Pressable, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import BookBackdrop from '../components/BookBackdrop';
import { PALETTE } from '../theme/colors';

const { width: W, height: H } = Dimensions.get('window');

export default function StartScreen({ onStart, onDev }) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 0.55 + pulse.value * 0.45, transform: [{ scale: 0.98 + pulse.value * 0.04 }] }));

  return (
    <Pressable style={styles.root} onPress={onStart}>
      <BookBackdrop width={W} height={H}>
        <View style={styles.titleWrap} pointerEvents="none">
          <Text style={styles.kicker}>RACONTE-MOI UNE HISTOIRE</Text>
          <Text style={styles.title}>HISTORIZ</Text>
          <View style={styles.rule} />
        </View>

        <View style={styles.ctaWrap} pointerEvents="none">
          <Animated.Text style={[styles.cta, pulseStyle]}>TOUCHEZ POUR COMMENCER</Animated.Text>
        </View>
      </BookBackdrop>

      {/* Acces Dev Mode (enregistreur de beatmap) */}
      <Pressable style={styles.devBtn} onPress={onDev} hitSlop={16}>
        <Text style={styles.devText}>DEV MODE</Text>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  titleWrap: { position: 'absolute', top: H * 0.1, left: 0, right: 0, alignItems: 'center' },
  ctaWrap: { position: 'absolute', bottom: H * 0.1, left: 0, right: 0, alignItems: 'center' },
  kicker: { color: PALETTE.goldSoft, fontSize: 13, letterSpacing: 4, fontWeight: '700', marginBottom: 8 },
  title: {
    color: PALETTE.white,
    fontSize: 64,
    fontWeight: '900',
    letterSpacing: 6,
    textShadowColor: PALETTE.gold,
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 14,
  },
  rule: { width: 120, height: 3, backgroundColor: PALETTE.gold, marginVertical: 18, borderRadius: 2 },
  cta: { color: PALETTE.white, fontSize: 15, letterSpacing: 3, fontWeight: '700' },
  devBtn: {
    position: 'absolute',
    top: 46,
    right: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  devText: { color: PALETTE.white, fontSize: 12, fontWeight: '800', letterSpacing: 2, opacity: 0.8 },
});
