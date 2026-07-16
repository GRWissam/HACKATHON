import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, {
  Path,
  Ellipse,
  Rect,
  Polygon,
  Circle,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

import { PALETTE } from '../theme/colors';

/**
 * Chevalier COUREUR articule. Chaque membre est un Animated.View (rendu fiable).
 * Course en boucle permanente : jambes, bras qui pompent, cape qui vole.
 *  - running : active la boucle de course rapide
 *  - idle    : boucle lente (menus)
 *  - rig.swing  : coup d'epee (superpose a la course)
 *  - rig.shield : leve du bouclier
 * Oriente vers la droite.
 */
function Knight({ width = 150, rig, running = false, idle = false }) {
  const S = width / 170;
  const height = 240 * S;

  const run = useSharedValue(0);
  const _swing = useSharedValue(0);
  const _shield = useSharedValue(0);
  const swing = rig?.swing ?? _swing;
  const shield = rig?.shield ?? _shield;

  useEffect(() => {
    const active = running || idle;
    if (active) {
      run.value = withRepeat(
        withTiming(1, { duration: running ? 380 : 1500, easing: Easing.linear }),
        -1,
        false
      );
    } else {
      run.value = 0;
    }
  }, [running, idle]);

  const TWO_PI = Math.PI * 2;

  const backLegStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.sin(run.value * TWO_PI) * 32}deg` }],
  }));
  const frontLegStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${-Math.sin(run.value * TWO_PI) * 32}deg` }],
  }));
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -Math.abs(Math.sin(run.value * TWO_PI)) * 6 },
      { rotate: `${running ? 6 : 0}deg` }, // buste legerement penche en avant
    ],
  }));
  const capeStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${8 + Math.sin(run.value * TWO_PI) * 7}deg` },
      { scaleX: 1 + Math.sin(run.value * TWO_PI) * 0.08 },
    ],
  }));
  // Bras-epee : pompe pendant la course, ou coup d'epee si swing declenche.
  const swordStyle = useAnimatedStyle(() => {
    const pump = Math.sin(run.value * TWO_PI + Math.PI) * 16;
    const rot = -12 + pump * (1 - swing.value) + swing.value * 100;
    return { transform: [{ rotate: `${rot}deg` }] };
  });
  // Bras-bouclier : pompe inverse, ou leve pour bloquer.
  const shieldStyle = useAnimatedStyle(() => {
    const pump = Math.sin(run.value * TWO_PI) * 14;
    const rot = pump * (1 - shield.value) - shield.value * 55;
    return { transform: [{ translateY: -shield.value * 8 }, { rotate: `${rot}deg` }] };
  });

  return (
    <View style={{ width, height }}>
      <View style={{ width: 170, height: 240, transform: [{ scale: S }], transformOrigin: '0px 0px' }}>
        {/* Cape (derriere, flotte) */}
        <Animated.View style={[{ position: 'absolute', left: 30, top: 78, width: 90, height: 156, transformOrigin: '60px 6px' }, capeStyle]}>
          <Svg width={90} height={156} viewBox="0 0 90 156">
            <Defs>
              <LinearGradient id="k_cape" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={PALETTE.knightCape} />
                <Stop offset="1" stopColor={PALETTE.knightCapeShade} />
              </LinearGradient>
            </Defs>
            <Path d="M32 4 C-4 34 -6 120 18 152 L66 152 C74 102 76 44 62 12 Z" fill="url(#k_cape)" />
            <Path d="M40 12 C24 60 30 120 44 152 L66 152 C74 102 76 44 62 12 Z" fill={PALETTE.mountainNear} opacity={0.28} />
          </Svg>
        </Animated.View>

        {/* Jambes */}
        <Animated.View style={[{ position: 'absolute', left: 73, top: 147, width: 18, height: 86, transformOrigin: '9px 3px' }, backLegStyle]}>
          <Svg width={18} height={86} viewBox="0 0 18 86">
            <Rect x="2" y="0" width="14" height="74" rx="6" fill={PALETTE.knightArmorShade} />
            <Rect x="0" y="70" width="18" height="16" rx="5" fill="#6E4522" />
          </Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 88, top: 147, width: 18, height: 86, transformOrigin: '9px 3px' }, frontLegStyle]}>
          <Svg width={18} height={86} viewBox="0 0 18 86">
            <Rect x="2" y="0" width="14" height="74" rx="6" fill={PALETTE.knightLeather} />
            <Rect x="0" y="70" width="18" height="16" rx="5" fill="#8A5A2B" />
          </Svg>
        </Animated.View>

        {/* Corps + bras */}
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 170, height: 240 }, bodyStyle]}>
          <Svg width={170} height={240} viewBox="0 0 170 240" style={{ position: 'absolute', left: 0, top: 0 }}>
            <Defs>
              <LinearGradient id="k_armor" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={PALETTE.knightArmor} />
                <Stop offset="1" stopColor={PALETTE.knightArmorShade} />
              </LinearGradient>
            </Defs>
            <Path d="M58 92 C58 76 112 76 114 92 L118 152 C104 164 66 164 54 152 Z" fill="url(#k_armor)" />
            <Path d="M64 100 L112 146" stroke={PALETTE.knightLeather} strokeWidth="8" strokeLinecap="round" />
            <Path d="M112 100 L64 146" stroke={PALETTE.knightLeather} strokeWidth="8" strokeLinecap="round" />
            <Rect x="56" y="148" width="60" height="13" rx="4" fill={PALETTE.knightLeather} />
            <Rect x="80" y="150" width="12" height="9" rx="2" fill={PALETTE.gold} />
            <Polygon points="50,90 64,72 76,88 88,70 100,88 112,72 124,90 110,100 64,100" fill={PALETTE.knightFur} />
            <Ellipse cx="88" cy="52" rx="23" ry="25" fill={PALETTE.knightSkin} />
            <Path d="M65 52 C63 26 115 26 113 52 C113 40 101 32 89 32 C77 32 65 40 65 52 Z" fill={PALETTE.knightHair} />
            <Path d="M71 62 C77 80 101 80 107 62 C101 72 77 72 71 62 Z" fill={PALETTE.knightHair} />
            <Path d="M89 30 C101 30 113 38 113 54 C113 68 103 76 89 76 Z" fill={PALETTE.ink} opacity={0.12} />
          </Svg>

          {/* Bras-epee */}
          <Animated.View style={[{ position: 'absolute', left: 90, top: 8, width: 52, height: 140, transformOrigin: '16px 92px' }, swordStyle]}>
            <Svg width={52} height={140} viewBox="0 0 52 140">
              <Rect x="8" y="82" width="17" height="46" rx="8" fill={PALETTE.knightArmor} />
              <Rect x="4" y="76" width="28" height="8" rx="3" fill={PALETTE.knightLeather} />
              <Rect x="15" y="74" width="6" height="14" rx="3" fill={PALETTE.ink} />
              <Polygon points="13,14 25,14 22,76 16,76" fill={PALETTE.knightSword} />
              <Polygon points="13,14 25,14 19,2" fill={PALETTE.knightSwordEdge} />
            </Svg>
          </Animated.View>

          {/* Bras-bouclier */}
          <Animated.View style={[{ position: 'absolute', left: 88, top: 92, width: 64, height: 68, transformOrigin: '10px 16px' }, shieldStyle]}>
            <Svg width={64} height={68} viewBox="0 0 64 68">
              <Rect x="6" y="8" width="15" height="34" rx="7" fill={PALETTE.knightArmorShade} />
              <Circle cx="40" cy="34" r="22" fill={PALETTE.knightArmor} />
              <Circle cx="40" cy="34" r="22" fill="none" stroke={PALETTE.knightLeather} strokeWidth="4" />
              <Circle cx="40" cy="34" r="7" fill={PALETTE.gold} />
              <Path d="M40 14 L40 54 M20 34 L60 34" stroke={PALETTE.knightArmorShade} strokeWidth="2.5" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

export default React.memo(Knight);
