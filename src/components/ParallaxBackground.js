import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
  interpolate,
  Easing,
  Extrapolation,
} from 'react-native-reanimated';
import Svg, {
  Rect,
  Path,
  Circle,
  Ellipse,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Polygon,
  G,
  Line,
} from 'react-native-svg';

import { PALETTE } from '../theme/colors';

const AView = Animated.View;
export const GROUND_RATIO = 0.72;

/**
 * Paysage "Crepuscule d'or" riche et anime.
 *  - dayNight : 0 (jour) .. 1 (nuit)
 *  - scroll   : px de defilement parallax (fige = arene)
 *  - build    : 0..1, hisse progressivement les couches du decor (drag)
 */
function ParallaxBackground({ width, height, dayNight, scroll, build }) {
  const _build = useSharedValue(1);
  const bld = build ?? _build;
  const groundY = height * GROUND_RATIO;
  const fromBottom = height - groundY;

  const stars = useMemo(
    () => Array.from({ length: 54 }, (_, i) => ({ x: (i * 97.13) % width, y: (i * 53.7) % (groundY * 0.8), r: (i % 3) * 0.6 + 0.7 })),
    [width, groundY]
  );

  const nightStyle = useAnimatedStyle(() => ({ opacity: dayNight.value }));
  const starsStyle = useAnimatedStyle(() => ({ opacity: Math.max(0, dayNight.value * 1.2 - 0.15) }));
  const sunStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: dayNight.value * height * 0.34 }],
    opacity: 1 - dayNight.value * 0.7,
  }));
  const moonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - dayNight.value) * height * 0.18 }],
    opacity: Math.max(0, dayNight.value * 1.4 - 0.5),
  }));

  const sunSize = width * 0.4;

  return (
    <View style={[StyleSheet.absoluteFill, { width, height, overflow: 'hidden' }]}>
      {/* Ciel de jour */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="dayGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={PALETTE.skyDuskTop} />
            <Stop offset="0.42" stopColor={PALETTE.skyDayTop} />
            <Stop offset="1" stopColor={PALETTE.skyDayBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#dayGrad)" />
        {/* Bandes de brume a l'horizon (texture atmospherique) */}
        <Rect x="0" y={height * 0.5} width={width} height={height * 0.05} fill="#FFFFFF" opacity={0.06} />
        <Rect x="0" y={height * 0.58} width={width} height={height * 0.035} fill="#FFFFFF" opacity={0.05} />
        <Rect x="0" y={height * 0.65} width={width} height={height * 0.025} fill="#FFFFFF" opacity={0.04} />
      </Svg>

      {/* Ciel de nuit */}
      <AView style={[StyleSheet.absoluteFill, nightStyle]}>
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="nightGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={PALETTE.skyNightTop} />
              <Stop offset="1" stopColor={PALETTE.skyNightBottom} />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={width} height={height} fill="url(#nightGrad)" />
        </Svg>
      </AView>

      {/* Etoiles */}
      <AView style={[StyleSheet.absoluteFill, starsStyle]}>
        <Svg width={width} height={height}>
          {stars.map((s, i) => (
            <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill={PALETTE.star} />
          ))}
        </Svg>
      </AView>

      {/* Soleil */}
      <AView style={[styles.abs, { left: width * 0.6, top: height * 0.1 }, sunStyle]}>
        <Svg width={sunSize} height={sunSize}>
          <Defs>
            <RadialGradient id="sunGrad" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={PALETTE.sun} />
              <Stop offset="0.7" stopColor={PALETTE.sunGlow} />
              <Stop offset="1" stopColor={PALETTE.sunGlow} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={sunSize / 2} cy={sunSize / 2} r={sunSize / 2} fill="url(#sunGrad)" />
          <Circle cx={sunSize / 2} cy={sunSize / 2} r={sunSize / 3} fill={PALETTE.sun} />
        </Svg>
      </AView>

      {/* Lune */}
      <AView style={[styles.abs, { left: width * 0.16, top: height * 0.09 }, moonStyle]}>
        <Svg width={sunSize * 0.5} height={sunSize * 0.5}>
          <Circle cx={sunSize * 0.25} cy={sunSize * 0.25} r={sunSize * 0.22} fill={PALETTE.moon} />
          <Circle cx={sunSize * 0.32} cy={sunSize * 0.2} r={sunSize * 0.18} fill={PALETTE.skyNightTop} opacity={0.35} />
        </Svg>
      </AView>

      {/* Nuages */}
      <Cloud width={width} y={height * 0.16} scale={1} dur={26000} tint={PALETTE.cloud} />
      <Cloud width={width} y={height * 0.28} scale={0.7} dur={34000} tint={PALETTE.cloud} offset={width * 0.5} />
      <Cloud width={width} y={height * 0.1} scale={0.5} dur={44000} tint="#FFCBA8" offset={width * 0.8} />

      {/* --- Couches de decor (se hissent au drag) --- */}
      {/* Montagnes lointaines + chateau (ancre sur la crete) */}
      <RiseLayer scroll={scroll} factor={0.1} width={width} build={bld} lo={0.18} hi={0.4} rise={height * 0.5}
        style={{ bottom: fromBottom - 2, height: height * 0.34 }}>
        <FarMountains width={width} h={height * 0.34} />
      </RiseLayer>

      {/* Collines + petits arbres */}
      <RiseLayer scroll={scroll} factor={0.22} width={width} build={bld} lo={0.35} hi={0.55} rise={height * 0.5}
        style={{ bottom: fromBottom - 6, height: height * 0.22 }}>
        <MidHills width={width} h={height * 0.22} />
      </RiseLayer>

      {/* Grands arbres d'avant-plan */}
      <RiseLayer scroll={scroll} factor={0.42} width={width} build={bld} lo={0.5} hi={0.72} rise={height * 0.5}
        style={{ bottom: fromBottom - 10, height: height * 0.2 }}>
        <TreeRow width={width} h={height * 0.2} />
      </RiseLayer>

      {/* Sol + chemin pave — PREMIER a se hisser */}
      <RiseLayer scroll={scroll} factor={0.7} width={width} build={bld} lo={0} hi={0.18} rise={height * 0.4}
        style={{ bottom: 0, height: fromBottom + 4 }}>
        <GroundPath width={width} h={fromBottom + 4} />
      </RiseLayer>

      {/* Herbes / cailloux / fleurs (avant-plan) */}
      <RiseLayer scroll={scroll} factor={0.95} width={width} build={bld} lo={0.72} hi={1} rise={height * 0.3}
        style={{ bottom: fromBottom - 20, height: 40 }}>
        <GroundDetails width={width} />
      </RiseLayer>
    </View>
  );
}

// Couche paralaxe qui se hisse (translateY) selon build, et defile (translateX).
function RiseLayer({ scroll, factor, width, build, lo, hi, rise, style, children }) {
  const aStyle = useAnimatedStyle(() => {
    const tx = -((scroll.value * factor) % width);
    const ty = interpolate(build.value, [lo, hi], [rise, 0], Extrapolation.CLAMP);
    return { transform: [{ translateX: tx }, { translateY: ty }] };
  });
  return <AView style={[styles.layer, style, aStyle]}>{children}</AView>;
}

function Cloud({ width, y, scale, dur, tint, offset = 0 }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false);
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: width - t.value * (width + 200) + offset - 100 }] }));
  const w = 160 * scale;
  const h = 70 * scale;
  return (
    <AView style={[styles.abs, { top: y }, style]} pointerEvents="none">
      <Svg width={w} height={h} viewBox="0 0 160 70">
        <Ellipse cx="50" cy="45" rx="46" ry="24" fill={tint} opacity={0.85} />
        <Ellipse cx="92" cy="38" rx="40" ry="28" fill={tint} opacity={0.85} />
        <Ellipse cx="120" cy="48" rx="34" ry="20" fill={tint} opacity={0.85} />
        {/* Dessous du nuage dans l'ombre (flat shading) */}
        <Ellipse cx="60" cy="56" rx="42" ry="10" fill={PALETTE.cloudShade} opacity={0.5} />
        <Ellipse cx="112" cy="58" rx="30" ry="8" fill={PALETTE.cloudShade} opacity={0.5} />
      </Svg>
    </AView>
  );
}

function FarMountains({ width, h }) {
  return (
    <Svg width={width * 2} height={h}>
      {[0, width].map((x) => (
        <G key={x}>
          {/* Chaine de montagnes : versant droit dans l'ombre */}
          <Polygon points={`${x},${h} ${x + width * 0.18},${h * 0.3} ${x + width * 0.34},${h} `} fill={PALETTE.mountainFar} />
          <Polygon points={`${x + width * 0.18},${h * 0.3} ${x + width * 0.34},${h} ${x + width * 0.18},${h}`} fill={PALETTE.mountainFarShade} />
          <Polygon points={`${x + width * 0.24},${h} ${x + width * 0.44},${h * 0.16} ${x + width * 0.66},${h}`} fill={PALETTE.mountainMid} />
          <Polygon points={`${x + width * 0.44},${h * 0.16} ${x + width * 0.66},${h} ${x + width * 0.44},${h}`} fill={PALETTE.mountainMidShade} />
          <Polygon points={`${x + width * 0.56},${h} ${x + width * 0.78},${h * 0.34} ${x + width},${h}`} fill={PALETTE.mountainFar} />
          <Polygon points={`${x + width * 0.78},${h * 0.34} ${x + width},${h} ${x + width * 0.78},${h}`} fill={PALETTE.mountainFarShade} />
          {/* Neige sur les sommets */}
          <Polygon points={`${x + width * 0.18},${h * 0.3} ${x + width * 0.145},${h * 0.42} ${x + width * 0.215},${h * 0.42}`} fill={PALETTE.mountainSnow} opacity={0.75} />
          <Polygon points={`${x + width * 0.44},${h * 0.16} ${x + width * 0.4},${h * 0.28} ${x + width * 0.48},${h * 0.28}`} fill={PALETTE.knightFur} opacity={0.9} />
          <Polygon points={`${x + width * 0.78},${h * 0.34} ${x + width * 0.75},${h * 0.45} ${x + width * 0.81},${h * 0.45}`} fill={PALETTE.mountainSnow} opacity={0.75} />
          {/* Chateau ancre sur la crete centrale, assis sur un eperon rocheux
              qui descend dans la masse de la montagne (plus de levitation) */}
          <Castle cx={x + width * 0.44} baseY={h * 0.42} s={h * 0.5} h={h} />
        </G>
      ))}
    </Svg>
  );
}

function Castle({ cx, baseY, s, h }) {
  const c = PALETTE.mountainNear; // pierre sombre (silhouette)
  const lit = PALETTE.mountainMid; // faces touchees par le crepuscule
  const shade = PALETTE.silhouetteShade; // faces dans l'ombre
  const w = s * 0.9;
  // Creneaux le long d'un rempart (petites dents).
  const crenels = (x0, x1, y, n, fill) => {
    const step = (x1 - x0) / (n * 2 - 1);
    return Array.from({ length: n }, (_, i) => (
      <Rect key={`c${x0}_${i}`} x={x0 + i * 2 * step} y={y - s * 0.06} width={step} height={s * 0.06} fill={fill} />
    ));
  };
  return (
    <G>
      {/* Eperon rocheux : le socle descend jusque DANS la montagne */}
      <Polygon points={`${cx - w * 0.7},${h} ${cx - w * 0.48},${baseY} ${cx + w * 0.48},${baseY} ${cx + w * 0.7},${h}`} fill={lit} />
      <Polygon points={`${cx},${baseY} ${cx + w * 0.48},${baseY} ${cx + w * 0.7},${h} ${cx},${h}`} fill={PALETTE.mountainMidShade} />

      {/* Rempart bas + creneaux */}
      <Rect x={cx - w * 0.44} y={baseY - s * 0.18} width={w * 0.88} height={s * 0.18} fill={c} />
      <Rect x={cx + w * 0.2} y={baseY - s * 0.18} width={w * 0.24} height={s * 0.18} fill={shade} />
      {crenels(cx - w * 0.44, cx + w * 0.44, baseY - s * 0.18, 8, c)}

      {/* Tours laterales + toits en pic */}
      <Rect x={cx - w * 0.42} y={baseY - s * 0.42} width={w * 0.16} height={s * 0.42} fill={c} />
      <Rect x={cx - w * 0.3} y={baseY - s * 0.42} width={w * 0.04} height={s * 0.42} fill={shade} />
      <Rect x={cx + w * 0.26} y={baseY - s * 0.42} width={w * 0.16} height={s * 0.42} fill={c} />
      <Rect x={cx + w * 0.38} y={baseY - s * 0.42} width={w * 0.04} height={s * 0.42} fill={shade} />
      <Polygon points={`${cx - w * 0.44},${baseY - s * 0.42} ${cx - w * 0.34},${baseY - s * 0.6} ${cx - w * 0.24},${baseY - s * 0.42}`} fill={lit} />
      <Polygon points={`${cx + w * 0.24},${baseY - s * 0.42} ${cx + w * 0.34},${baseY - s * 0.6} ${cx + w * 0.44},${baseY - s * 0.42}`} fill={lit} />

      {/* Donjon central + face ombree + toit + banniere doree */}
      <Rect x={cx - w * 0.14} y={baseY - s * 0.55} width={w * 0.28} height={s * 0.55} fill={c} />
      <Rect x={cx + w * 0.07} y={baseY - s * 0.55} width={w * 0.07} height={s * 0.55} fill={shade} />
      <Polygon points={`${cx - w * 0.17},${baseY - s * 0.55} ${cx},${baseY - s * 0.78} ${cx + w * 0.17},${baseY - s * 0.55}`} fill={lit} />
      <Line x1={cx} y1={baseY - s * 0.78} x2={cx} y2={baseY - s * 0.92} stroke={shade} strokeWidth={1.5} />
      <Polygon points={`${cx},${baseY - s * 0.92} ${cx + w * 0.12},${baseY - s * 0.87} ${cx},${baseY - s * 0.82}`} fill={PALETTE.gold} opacity={0.9} />

      {/* Fenetres eclairees au crepuscule */}
      <Rect x={cx - w * 0.035} y={baseY - s * 0.42} width={w * 0.07} height={s * 0.1} rx={1.5} fill={PALETTE.gold} opacity={0.9} />
      <Rect x={cx - w * 0.37} y={baseY - s * 0.3} width={w * 0.05} height={s * 0.08} rx={1.5} fill={PALETTE.gold} opacity={0.75} />
      <Rect x={cx + w * 0.31} y={baseY - s * 0.3} width={w * 0.05} height={s * 0.08} rx={1.5} fill={PALETTE.gold} opacity={0.75} />
      <Rect x={cx - w * 0.035} y={baseY - s * 0.13} width={w * 0.07} height={s * 0.13} rx={1.5} fill={PALETTE.gold} opacity={0.55} />
    </G>
  );
}

function MidHills({ width, h }) {
  return (
    <Svg width={width * 2} height={h}>
      {[0, width].map((x) => (
        <G key={x}>
          <Path d={`M${x} ${h} L${x} ${h * 0.55} Q${x + width * 0.25} ${h * 0.1} ${x + width * 0.5} ${h * 0.5} Q${x + width * 0.75} ${h * 0.9} ${x + width} ${h * 0.45} L${x + width} ${h} Z`} fill={PALETTE.mountainMid} />
          {/* Crete eclairee par le crepuscule */}
          <Path d={`M${x} ${h * 0.55} Q${x + width * 0.25} ${h * 0.1} ${x + width * 0.5} ${h * 0.5} Q${x + width * 0.75} ${h * 0.9} ${x + width} ${h * 0.45}`} stroke={PALETTE.mountainFar} strokeWidth={4} fill="none" opacity={0.6} />
          {/* Bas de colline dans l'ombre */}
          <Path d={`M${x} ${h} L${x} ${h * 0.86} Q${x + width * 0.5} ${h * 0.72} ${x + width} ${h * 0.82} L${x + width} ${h} Z`} fill={PALETTE.mountainMidShade} opacity={0.8} />
          <SmallTree x={x + width * 0.15} baseY={h * 0.72} s={h * 0.3} />
          <SmallTree x={x + width * 0.62} baseY={h * 0.8} s={h * 0.26} />
          <SmallTree x={x + width * 0.85} baseY={h * 0.74} s={h * 0.32} />
          {/* Rochers eparpilles */}
          <Circle cx={x + width * 0.36} cy={h * 0.62} r={h * 0.035} fill={PALETTE.mountainMidShade} />
          <Circle cx={x + width * 0.4} cy={h * 0.63} r={h * 0.022} fill={PALETTE.mountainFar} opacity={0.7} />
          <Circle cx={x + width * 0.74} cy={h * 0.84} r={h * 0.03} fill={PALETTE.mountainMidShade} />
        </G>
      ))}
    </Svg>
  );
}

function SmallTree({ x, baseY, s }) {
  return (
    <G>
      <Rect x={x - s * 0.05} y={baseY - s * 0.2} width={s * 0.1} height={s * 0.3} fill="#5A3A1E" />
      <Polygon points={`${x},${baseY - s} ${x - s * 0.28},${baseY - s * 0.4} ${x + s * 0.28},${baseY - s * 0.4}`} fill={PALETTE.mountainNear} />
      <Polygon points={`${x},${baseY - s * 0.7} ${x - s * 0.24},${baseY - s * 0.2} ${x + s * 0.24},${baseY - s * 0.2}`} fill={PALETTE.mountainNear} />
      {/* Moitie droite du feuillage dans l'ombre */}
      <Polygon points={`${x},${baseY - s} ${x + s * 0.28},${baseY - s * 0.4} ${x},${baseY - s * 0.4}`} fill={PALETTE.silhouetteShade} opacity={0.7} />
      <Polygon points={`${x},${baseY - s * 0.7} ${x + s * 0.24},${baseY - s * 0.2} ${x},${baseY - s * 0.2}`} fill={PALETTE.silhouetteShade} opacity={0.7} />
    </G>
  );
}

function TreeRow({ width, h }) {
  return (
    <Svg width={width * 2} height={h}>
      {[0, width].map((x) => (
        <G key={x}>
          <BigTree x={x + width * 0.1} baseY={h} s={h * 0.9} />
          <BigTree x={x + width * 0.75} baseY={h} s={h} />
        </G>
      ))}
    </Svg>
  );
}

function BigTree({ x, baseY, s }) {
  return (
    <G>
      <Rect x={x - s * 0.06} y={baseY - s * 0.45} width={s * 0.12} height={s * 0.45} rx={s * 0.03} fill="#5A3A1E" />
      {/* Face droite du tronc dans l'ombre */}
      <Rect x={x + 0} y={baseY - s * 0.45} width={s * 0.06} height={s * 0.45} rx={s * 0.03} fill="#452C15" />
      <Circle cx={x} cy={baseY - s * 0.6} r={s * 0.34} fill={PALETTE.silhouette} />
      <Circle cx={x - s * 0.24} cy={baseY - s * 0.46} r={s * 0.2} fill={PALETTE.silhouette} />
      <Circle cx={x + s * 0.24} cy={baseY - s * 0.46} r={s * 0.2} fill={PALETTE.silhouette} />
      {/* Masses du feuillage : ombre en bas a droite, lumiere en haut a gauche */}
      <Circle cx={x + s * 0.28} cy={baseY - s * 0.42} r={s * 0.16} fill={PALETTE.silhouetteShade} />
      <Circle cx={x + s * 0.1} cy={baseY - s * 0.5} r={s * 0.18} fill={PALETTE.silhouetteShade} opacity={0.7} />
      <Circle cx={x - s * 0.14} cy={baseY - s * 0.72} r={s * 0.14} fill={PALETTE.silhouetteLight} opacity={0.9} />
      <Circle cx={x - s * 0.3} cy={baseY - s * 0.54} r={s * 0.09} fill={PALETTE.silhouetteLight} opacity={0.7} />
    </G>
  );
}

function GroundPath({ width, h }) {
  const stones = Math.ceil((width * 2) / 46);
  return (
    <Svg width={width * 2} height={h}>
      <Rect x="0" y="0" width={width * 2} height={h} fill={PALETTE.ground} />
      <Path d={`M0 8 Q${width * 0.5} -8 ${width} 8 T${width * 2} 8 L${width * 2} ${h} L0 ${h} Z`} fill={PALETTE.mountainNear} opacity={0.5} />
      {/* Bas du sol plus sombre (profondeur) */}
      <Rect x="0" y={h * 0.78} width={width * 2} height={h * 0.22} fill={PALETTE.groundShade} opacity={0.8} />
      {/* Chemin pave central + bordures */}
      <Rect x="0" y={h * 0.34} width={width * 2} height={h * 0.34} fill={PALETTE.silhouette} opacity={0.55} />
      <Rect x="0" y={h * 0.33} width={width * 2} height={2.5} fill={PALETTE.paveLight} opacity={0.5} />
      <Rect x="0" y={h * 0.68} width={width * 2} height={2.5} fill={PALETTE.groundShade} opacity={0.9} />
      {[...Array(stones)].map((_, i) => (
        <G key={i}>
          <Rect x={i * 46 + 6} y={h * 0.4} width={30} height={h * 0.2} rx={4} fill={PALETTE.mountainNear} opacity={0.7} />
          {/* Chaque pave : arete superieure eclairee + base ombree */}
          <Rect x={i * 46 + 6} y={h * 0.4} width={30} height={3} rx={1.5} fill={PALETTE.paveLight} opacity={0.8} />
          <Rect x={i * 46 + 6} y={h * 0.4 + h * 0.2 - 3} width={30} height={3} rx={1.5} fill={PALETTE.groundShade} opacity={0.9} />
        </G>
      ))}
      {/* Texture du sol : cailloux et touffes eparpilles */}
      {[...Array(Math.ceil((width * 2) / 90))].map((_, i) => (
        <G key={`t${i}`}>
          <Circle cx={i * 90 + 22} cy={h * 0.22} r={2.6} fill={PALETTE.paveLight} opacity={0.5} />
          <Circle cx={i * 90 + 60} cy={h * 0.85} r={3.2} fill={PALETTE.mountainNear} opacity={0.6} />
          <Rect x={i * 90 + 40} y={h * 0.16} width={9} height={2.5} rx={1} fill={PALETTE.groundShade} opacity={0.7} />
          <Rect x={i * 90 + 74} y={h * 0.9} width={7} height={2} rx={1} fill={PALETTE.paveLight} opacity={0.35} />
        </G>
      ))}
    </Svg>
  );
}

function GroundDetails({ width }) {
  const items = [0.08, 0.22, 0.4, 0.55, 0.72, 0.9];
  return (
    <Svg width={width * 2} height={40}>
      {[0, width].map((base) =>
        items.map((f, i) => (
          <G key={`${base}-${i}`}>
            <Path d={`M${base + width * f} 34 l-6 -16 l3 0 l-3 -9 l4 7 l0 -11 l3 11 l4 -7 l-3 9 l3 0 l-6 16 Z`} fill={PALETTE.cactus} opacity={0.9} />
            {/* Fleur sur tige ou caillou ombre, en alternance */}
            {i % 2 === 0 ? (
              <G>
                <Rect x={base + width * f + 11} y={22} width={1.6} height={10} fill={PALETTE.cactus} opacity={0.9} />
                <Circle cx={base + width * f + 12} cy={20} r={3.4} fill={PALETTE.gold} opacity={0.9} />
                <Circle cx={base + width * f + 11} cy={19} r={1.4} fill={PALETTE.goldSoft} />
              </G>
            ) : (
              <G>
                <Circle cx={base + width * f - 12} cy={31} r={4} fill={PALETTE.mountainNear} />
                <Circle cx={base + width * f - 13.4} cy={29.8} r={2} fill={PALETTE.mountainFar} opacity={0.7} />
              </G>
            )}
          </G>
        ))
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  layer: { position: 'absolute', left: 0 },
});

// Scene lourde (beaucoup de SVG) mais statique : on la memoise pour qu'elle ne
// se re-rende jamais quand le parent re-render (combo, notes, vies...).
export default React.memo(ParallaxBackground);
