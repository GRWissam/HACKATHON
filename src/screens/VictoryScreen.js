import React, { useEffect } from 'react';
import { StyleSheet, View, Text, Pressable, Dimensions } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import Backdrop from '../components/Backdrop';
import Knight from '../components/Knight';
import Dragon from '../components/Dragon';
import { PALETTE } from '../theme/colors';

const { width: W, height: H } = Dimensions.get('window');

export default function VictoryScreen({ onReplay, onMenu }) {
  const rise = useSharedValue(0);
  const glow = useSharedValue(0);
  useEffect(() => {
    rise.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.4)) });
    glow.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);

  const titleStyle = useAnimatedStyle(() => ({
    opacity: rise.value,
    transform: [{ translateY: (1 - rise.value) * 30 }, { scale: 0.9 + rise.value * 0.1 }],
  }));
  const glowStyle = useAnimatedStyle(() => ({ opacity: 0.4 + glow.value * 0.6 }));

  return (
    <View style={styles.root}>
      {/* Decor lumineux (jour eclatant) */}
      <Backdrop width={W} height={H} dayNight={0.05}>
        {/* Chevalier victorieux */}
        <View style={styles.knight} pointerEvents="none">
          <Knight width={W * 0.4} idle />
        </View>
        {/* Dragon vaincu (renverse) */}
        <View style={styles.dragon} pointerEvents="none">
          <Dragon width={W * 0.6} />
        </View>
      </Backdrop>

      <Animated.View style={[styles.titleWrap, titleStyle]} pointerEvents="none">
        <Animated.Text style={[styles.halo, glowStyle]}>★</Animated.Text>
        <Text style={styles.title}>VICTOIRE</Text>
        <Text style={styles.subtitle}>Le dragon est vaincu. L'histoire est ecrite.</Text>
      </Animated.View>

      <View style={styles.buttons}>
        <Pressable style={styles.replay} onPress={onReplay}>
          <Text style={styles.replayText}>REJOUER</Text>
        </Pressable>
        <Pressable style={styles.menu} onPress={onMenu}>
          <Text style={styles.menuText}>Menu principal</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyDayTop },
  knight: { position: 'absolute', bottom: H * 0.16, left: W * 0.08 },
  dragon: {
    position: 'absolute',
    bottom: H * 0.1,
    right: W * 0.02,
    opacity: 0.45,
    transform: [{ rotate: '82deg' }, { scaleY: 0.9 }],
  },
  titleWrap: { position: 'absolute', top: H * 0.14, left: 0, right: 0, alignItems: 'center' },
  halo: { color: PALETTE.gold, fontSize: 46, marginBottom: 6 },
  title: {
    color: PALETTE.white,
    fontSize: 60,
    fontWeight: '900',
    letterSpacing: 6,
    textShadowColor: PALETTE.gold,
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 3 },
  },
  subtitle: { color: PALETTE.ink, fontSize: 15, marginTop: 12, fontWeight: '600', opacity: 0.85 },
  buttons: { position: 'absolute', bottom: H * 0.06, left: 26, right: 26, alignItems: 'center' },
  replay: { backgroundColor: PALETTE.gold, paddingVertical: 17, paddingHorizontal: 64, borderRadius: 30 },
  replayText: { color: PALETTE.ink, fontSize: 19, fontWeight: '900', letterSpacing: 3 },
  menu: { marginTop: 16, padding: 10 },
  menuText: { color: PALETTE.ink, fontSize: 14, opacity: 0.7, letterSpacing: 1, fontWeight: '600' },
});
