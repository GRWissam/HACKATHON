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
  Circle,
  Polygon,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { PALETTE } from '../theme/colors';

/**
 * Dragon ARTICULE (membres en Animated.View, rendu fiable).
 *  - rig.flap  : battement d'ailes (boucle)
 *  - rig.mouth : ouverture de la gueule (crache le feu)
 * `idle` fait battre les ailes automatiquement (menus).
 * Oriente vers la gauche (face au chevalier).
 */
function Dragon({ width = 300, rig, idle = false }) {
  const S = width / 320;
  const height = 300 * S;

  const _flap = useSharedValue(0);
  const _mouth = useSharedValue(0);
  const flap = rig?.flap ?? _flap;
  const mouth = rig?.mouth ?? _mouth;

  useEffect(() => {
    if (idle) {
      _flap.value = withRepeat(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        -1,
        false
      );
    }
  }, [idle]);

  const wingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${Math.sin(flap.value * Math.PI * 2) * 18 - 4}deg` }],
  }));
  const jawStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${mouth.value * 26}deg` }],
  }));

  return (
    <View style={{ width, height }}>
      <View style={{ width: 320, height: 300, transform: [{ scale: S }], transformOrigin: '0px 0px' }}>
        {/* Aile (derriere, bat) */}
        <Animated.View
          style={[{ position: 'absolute', left: 210, top: 108, width: 120, height: 100, transformOrigin: '28px 44px' }, wingStyle]}
        >
          <Svg width={120} height={100} viewBox="0 0 120 100">
            <Path d="M22 44 C70 -6 110 14 105 68 C78 52 48 58 30 84 C42 62 40 50 22 52 Z" fill={PALETTE.dragonBelly} />
            <Path d="M26 46 C66 12 96 26 104 66" stroke={PALETTE.dragonBodyShade} strokeWidth="3" fill="none" />
            <Path d="M48 44 L56 76 M70 42 L82 70" stroke={PALETTE.dragonBodyShade} strokeWidth="2.5" fill="none" />
          </Svg>
        </Animated.View>

        {/* Corps + cou + tete (base) */}
        <Svg width={320} height={300} viewBox="0 0 320 300" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Defs>
            <LinearGradient id="d_body" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={PALETTE.dragonBody} />
              <Stop offset="1" stopColor={PALETTE.dragonBodyShade} />
            </LinearGradient>
            <RadialGradient id="d_eye" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFF3C4" />
              <Stop offset="0.5" stopColor={PALETTE.dragonEye} />
              <Stop offset="1" stopColor="#B25A00" />
            </RadialGradient>
          </Defs>

          <Path
            d="M118 300 C88 250 96 182 140 152 C150 112 150 72 176 62
               C212 48 238 72 232 98 C272 112 300 152 300 212
               C300 262 280 300 250 300 Z"
            fill="url(#d_body)"
          />
          <Path d="M136 300 C118 260 126 202 156 180 C148 222 154 272 174 300 Z" fill={PALETTE.dragonBelly} opacity={0.5} />
          <Path
            d="M176 62 C150 68 150 110 142 150 C140 172 156 178 172 170
               C176 132 182 98 200 94 C214 78 200 54 176 62 Z"
            fill="url(#d_body)"
          />
          <Path d="M176 76 C150 80 128 86 120 98 C116 104 122 110 132 108 C150 104 170 102 184 98 Z" fill="url(#d_body)" />
          <Circle cx="128" cy="99" r="3" fill={PALETTE.dragonBodyShade} />
          {/* Cornes */}
          <Polygon points="188,66 196,22 202,68" fill={PALETTE.dragonBody} />
          <Polygon points="200,68 214,30 214,72" fill={PALETTE.dragonBodyShade} />
          {/* Oeil */}
          <Circle cx="176" cy="88" r="9" fill="url(#d_eye)" />
          <Circle cx="176" cy="88" r="3.5" fill={PALETTE.ink} />
          {/* Crete */}
          <G fill={PALETTE.dragonBody}>
            <Polygon points="196,62 208,46 208,68" />
            <Polygon points="188,94 200,76 200,100" />
            <Polygon points="178,122 190,104 190,128" />
            <Polygon points="168,152 180,134 180,158" />
            <Polygon points="148,188 162,170 160,194" />
            <Polygon points="130,222 144,206 142,230" />
          </G>
          {/* Ecailles */}
          <G stroke={PALETTE.dragonBelly} strokeWidth="2.5" fill="none" opacity={0.9}>
            <Path d="M164 120 q8 8 16 0" />
            <Path d="M180 120 q8 8 16 0" />
            <Path d="M158 140 q8 8 16 0" />
            <Path d="M174 140 q8 8 16 0" />
            <Path d="M168 162 q8 8 16 0" />
          </G>
        </Svg>

        {/* Gueule inferieure (s'ouvre) + feu */}
        <Animated.View
          style={[{ position: 'absolute', left: 116, top: 102, width: 80, height: 34, transformOrigin: '34px 4px' }, jawStyle]}
        >
          <Svg width={80} height={34} viewBox="0 0 80 34">
            <Defs>
              <RadialGradient id="d_fire2" cx="30%" cy="50%" r="70%">
                <Stop offset="0" stopColor="#FFE08A" />
                <Stop offset="0.5" stopColor={PALETTE.dragonFireCore} />
                <Stop offset="1" stopColor={PALETTE.dragonFire} />
              </RadialGradient>
            </Defs>
            <Path d="M6 6 C24 10 46 8 60 2 C52 20 24 24 8 18 Z" fill={PALETTE.dragonBodyShade} />
            <Polygon points="4,8 34,6 30,16 8,16" fill="url(#d_fire2)" />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

export default React.memo(Dragon);
