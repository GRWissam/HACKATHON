import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  withDelay,
  interpolate,
  Easing,
  Extrapolation,
} from 'react-native-reanimated';
import Svg, {
  Rect,
  Circle,
  Ellipse,
  Line,
  Path,
  Polygon,
  G,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { PALETTE } from '../theme/colors';

/**
 * Fond "Livre musical" pour l'ecran d'accueil (HISTORIZ) et la selection du
 * pseudo : un grand grimoire orne d'un logo dore (notes de musique), avec
 * effets (halo pulsant, notes flottantes, etincelles).
 *  - open=false : livre FERME (accueil), logo sur la couverture.
 *  - open=true  : livre OUVERT (saisie du pseudo), portees + notes sur les pages.
 * Accepte des enfants rendus PAR-DESSUS le decor.
 */
export default function BookBackdrop({ width, height, open = false, children }) {
  // Livre ferme.
  const bw = width * 0.6;
  const bh = bw * 1.34;
  const bx = (width - bw) / 2;
  const by = height * 0.26;
  // Livre ouvert.
  const ow = width * 0.88;
  const oh = ow * 0.58;
  const oty = height * 0.22;

  const bookCx = width / 2;
  const bookCy = open ? oty + oh / 2 : by + bh / 2;
  const haloR = open ? ow * 0.62 : bw * 0.95;

  // Flottement doux du livre + halo pulsant.
  const bob = useSharedValue(0);
  const halo = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 3400, easing: Easing.inOut(Easing.sin) }), -1, true);
    halo.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);

  const bookStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(bob.value, [0, 1], [-6, 6]) },
      { rotate: `${interpolate(bob.value, [0, 1], [-1.2, 1.2])}deg` },
    ],
  }));
  const haloStyle = useAnimatedStyle(() => ({
    opacity: interpolate(halo.value, [0, 1], [0.35, 0.7]),
    transform: [{ scale: interpolate(halo.value, [0, 1], [0.92, 1.08]) }],
  }));

  return (
    <View style={[StyleSheet.absoluteFill, { width, height, backgroundColor: PALETTE.skyNightTop }]}>
      {/* Ciel magique + lueur centrale */}
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#1E1330" />
            <Stop offset="0.5" stopColor={PALETTE.skyNightTop} />
            <Stop offset="1" stopColor={PALETTE.skyNightBottom} />
          </LinearGradient>
          <RadialGradient id="glowCenter" cx="50%" cy="46%" r="60%">
            <Stop offset="0" stopColor={PALETTE.gold} stopOpacity="0.28" />
            <Stop offset="0.5" stopColor={PALETTE.mountainFar} stopOpacity="0.12" />
            <Stop offset="1" stopColor={PALETTE.skyNightTop} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width={width} height={height} fill="url(#bg)" />
        <Rect x="0" y="0" width={width} height={height} fill="url(#glowCenter)" />
        {/* Portee musicale ondulante en filigrane */}
        {[0.16, 0.2, 0.24, 0.28, 0.32].map((f, i) => (
          <Path
            key={i}
            d={`M0 ${height * f} Q ${width * 0.5} ${height * (f - 0.03)} ${width} ${height * f}`}
            stroke={PALETTE.goldSoft}
            strokeWidth={1}
            opacity={0.1}
            fill="none"
          />
        ))}
      </Svg>

      {/* Etincelles scintillantes */}
      {SPARKS.map((s, i) => (
        <Twinkle key={i} x={width * s.x} y={height * s.y} r={s.r} delay={s.delay} />
      ))}

      {/* Halo dore derriere le livre */}
      <Animated.View
        style={[{ position: 'absolute', left: bookCx - haloR, top: bookCy - haloR }, haloStyle]}
        pointerEvents="none"
      >
        <Svg width={haloR * 2} height={haloR * 2}>
          <Defs>
            <RadialGradient id="halo" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={PALETTE.gold} stopOpacity="0.45" />
              <Stop offset="0.55" stopColor={PALETTE.mountainFar} stopOpacity="0.18" />
              <Stop offset="1" stopColor={PALETTE.gold} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx={haloR} cy={haloR} r={haloR} fill="url(#halo)" />
        </Svg>
      </Animated.View>

      {/* Le grimoire (flotte doucement) */}
      <Animated.View style={[StyleSheet.absoluteFill, bookStyle]} pointerEvents="none">
        <Svg width={width} height={height}>
          <Defs>
            <LinearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#9A4078" />
              <Stop offset="0.5" stopColor={PALETTE.mountainMid} />
              <Stop offset="1" stopColor={PALETTE.silhouette} />
            </LinearGradient>
            <LinearGradient id="spine" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={PALETTE.mountainNear} />
              <Stop offset="1" stopColor={PALETTE.silhouetteShade} />
            </LinearGradient>
            <LinearGradient id="page" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#FBF3DE" />
              <Stop offset="1" stopColor="#E7D6AC" />
            </LinearGradient>
            <LinearGradient id="crease" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#000000" stopOpacity="0" />
              <Stop offset="0.5" stopColor="#6B4A2E" stopOpacity="0.55" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          {open ? (
            <OpenBook width={width} cx={bookCx} ty={oty} w={ow} h={oh} />
          ) : (
            <ClosedBook bx={bx} by={by} bw={bw} bh={bh} cx={bx + bw * 0.52} />
          )}
        </Svg>
      </Animated.View>

      {/* Notes de musique qui s'envolent */}
      {FLOATERS.map((n, i) => (
        <FloatingNote
          key={i}
          x={width * n.xf}
          startY={height * n.sy}
          size={n.size}
          color={n.color}
          delay={n.delay}
          dur={n.dur}
          drift={n.drift}
          rise={height * 0.5}
        />
      ))}

      {children}
    </View>
  );
}

// ---- Livre FERME : couverture + logo ----
function ClosedBook({ bx, by, bw, bh, cx }) {
  return (
    <G>
      {/* Ombre portee */}
      <Ellipse cx={cx} cy={by + bh + 18} rx={bw * 0.44} ry={16} fill="#000000" opacity={0.28} />

      {/* Tranches de pages (decalees a droite et en bas) */}
      <Rect x={bx + bw * 0.05} y={by + bh * 0.02} width={bw} height={bh} rx={14} fill="#F1E6C9" />
      <Rect x={bx + bw * 0.05} y={by + bh * 0.02} width={bw} height={bh} rx={14} fill="#D9C79A" opacity={0.5} />
      {[...Array(5)].map((_, i) => (
        <Line
          key={i}
          x1={bx + bw + 3 + i * 2.2}
          y1={by + bh * 0.06}
          x2={bx + bw + 3 + i * 2.2}
          y2={by + bh * 0.98}
          stroke="#C9B587"
          strokeWidth={1}
          opacity={0.7}
        />
      ))}

      {/* Couverture avant */}
      <Rect x={bx} y={by} width={bw} height={bh} rx={14} fill="url(#cover)" />
      <Path
        d={`M${bx + 14} ${by} L${bx + bw * 0.5} ${by} L${bx + 14} ${by + bh * 0.5} Z`}
        fill={PALETTE.white}
        opacity={0.06}
      />
      {/* Dos du livre */}
      <Rect x={bx} y={by} width={bw * 0.13} height={bh} rx={14} fill="url(#spine)" />
      <Rect x={bx + bw * 0.13 - 3} y={by} width={5} height={bh} fill={PALETTE.silhouetteShade} opacity={0.7} />
      {[0.12, 0.5, 0.88].map((f, i) => (
        <Rect key={i} x={bx} y={by + bh * f - 6} width={bw * 0.13} height={12} fill={PALETTE.gold} opacity={0.55} />
      ))}

      {/* Cadre dore + coins ornes */}
      <Rect
        x={bx + bw * 0.11}
        y={by + bh * 0.06}
        width={bw * 0.82}
        height={bh * 0.88}
        rx={8}
        fill="none"
        stroke={PALETTE.gold}
        strokeWidth={2.5}
        opacity={0.85}
      />
      {CORNERS.map(([fx, fy, sxk, syk], i) => {
        const px = bx + bw * fx;
        const py = by + bh * fy;
        const L = bw * 0.1;
        return (
          <G key={i}>
            <Line x1={px} y1={py} x2={px + sxk * L} y2={py} stroke={PALETTE.goldSoft} strokeWidth={2} opacity={0.9} />
            <Line x1={px} y1={py} x2={px} y2={py + syk * L} stroke={PALETTE.goldSoft} strokeWidth={2} opacity={0.9} />
          </G>
        );
      })}

      {/* Logo : medaillon dore avec notes de musique */}
      <Emblem cx={cx} cy={by + bh * 0.46} r={bw * 0.2} />

      {/* Fermoir dore sur la tranche droite */}
      <Rect x={bx + bw * 0.9} y={by + bh * 0.44} width={bw * 0.16} height={bh * 0.12} rx={5} fill={PALETTE.gold} />
      <Rect x={bx + bw * 0.9} y={by + bh * 0.44} width={bw * 0.16} height={bh * 0.03} rx={3} fill={PALETTE.white} opacity={0.4} />
      <Circle cx={bx + bw * 0.955} cy={by + bh * 0.5} r={bw * 0.028} fill={PALETTE.silhouetteShade} />
    </G>
  );
}

// ---- Livre OUVERT : deux pages avec portees, notes, plume et signet ----
function OpenBook({ cx, ty, w, h }) {
  const half = w / 2;
  const valley = h * 0.06;
  const lp = `M ${cx - 4} ${ty + valley} C ${cx - w * 0.16} ${ty - h * 0.03} ${cx - w * 0.34} ${ty} ${cx - half} ${ty + h * 0.14} L ${cx - half} ${ty + h * 0.9} C ${cx - w * 0.34} ${ty + h * 1.02} ${cx - w * 0.16} ${ty + h * 0.99} ${cx - 4} ${ty + h - valley} Z`;
  const rp = `M ${cx + 4} ${ty + valley} C ${cx + w * 0.16} ${ty - h * 0.03} ${cx + w * 0.34} ${ty} ${cx + half} ${ty + h * 0.14} L ${cx + half} ${ty + h * 0.9} C ${cx + w * 0.34} ${ty + h * 1.02} ${cx + w * 0.16} ${ty + h * 0.99} ${cx + 4} ${ty + h - valley} Z`;

  return (
    <G>
      {/* Ombre portee */}
      <Ellipse cx={cx} cy={ty + h + 16} rx={w * 0.46} ry={16} fill="#000000" opacity={0.28} />

      {/* Couverture visible autour des pages */}
      <Rect x={cx - half - 12} y={ty - 8} width={w + 24} height={h + 22} rx={16} fill="url(#cover)" />
      <Rect x={cx - half - 12} y={ty - 8} width={w + 24} height={h + 22} rx={16} fill="none" stroke={PALETTE.gold} strokeWidth={2} opacity={0.7} />

      {/* Epaisseur des pages (tranches) */}
      {[6, 3].map((d, i) => (
        <G key={i}>
          <Path d={translatePath(lp, -d, d)} fill="#CDBB8C" opacity={0.8} />
          <Path d={translatePath(rp, d, d)} fill="#CDBB8C" opacity={0.8} />
        </G>
      ))}

      {/* Pages */}
      <Path d={lp} fill="url(#page)" />
      <Path d={rp} fill="url(#page)" />

      {/* Portees + notes sur chaque page */}
      <Staff x0={cx - half + w * 0.07} x1={cx - w * 0.08} y={ty + h * 0.34} gap={h * 0.055} />
      <Staff x0={cx + w * 0.08} x1={cx + half - w * 0.07} y={ty + h * 0.34} gap={h * 0.055} />
      <PageNotes x0={cx - half + w * 0.1} y={ty + h * 0.4} step={w * 0.09} />
      <PageNotes x0={cx + w * 0.12} y={ty + h * 0.46} step={w * 0.09} />

      {/* Pli central */}
      <Rect x={cx - w * 0.06} y={ty} width={w * 0.12} height={h} fill="url(#crease)" opacity={0.6} />
      <Rect x={cx - 1.5} y={ty + valley} width={3} height={h - valley * 2} fill={PALETTE.silhouetteShade} opacity={0.5} />

      {/* Sceau / logo au sommet du pli */}
      <Emblem cx={cx} cy={ty + h * 0.08} r={w * 0.085} />

      {/* Signet dore qui pend */}
      <Rect x={cx - w * 0.02} y={ty + h * 0.9} width={w * 0.04} height={h * 0.22} fill={PALETTE.gold} />
      <Polygon
        points={`${cx - w * 0.02},${ty + h * 1.12} ${cx + w * 0.02},${ty + h * 1.12} ${cx},${ty + h * 1.08}`}
        fill={PALETTE.mountainMid}
      />

      {/* Plume (ecriture) posee sur la page droite */}
      <G>
        <Line
          x1={cx + w * 0.16}
          y1={ty + h * 0.82}
          x2={cx + w * 0.4}
          y2={ty + h * 0.18}
          stroke="#7A5A2B"
          strokeWidth={2.5}
        />
        <Path
          d={`M ${cx + w * 0.4} ${ty + h * 0.18} C ${cx + w * 0.3} ${ty + h * 0.26} ${cx + w * 0.28} ${ty + h * 0.4} ${cx + w * 0.24} ${ty + h * 0.5} C ${cx + w * 0.34} ${ty + h * 0.44} ${cx + w * 0.4} ${ty + h * 0.34} ${cx + w * 0.4} ${ty + h * 0.18} Z`}
          fill={PALETTE.goldSoft}
          opacity={0.95}
        />
        <Circle cx={cx + w * 0.16} cy={ty + h * 0.82} r={3} fill={PALETTE.ink} />
      </G>
    </G>
  );
}

// Decale un chemin SVG "M/C/L" par (dx, dy). Simplifie : ne gere que des
// nombres separes par espaces (suffisant pour nos deux tranches de pages).
function translatePath(d, dx, dy) {
  const tokens = d.split(' ');
  let coordIndex = 0;
  return tokens
    .map((tk) => {
      if (/^[A-Za-z]$/.test(tk)) {
        coordIndex = 0;
        return tk;
      }
      const n = parseFloat(tk);
      if (Number.isNaN(n)) return tk;
      const out = coordIndex % 2 === 0 ? n + dx : n + dy;
      coordIndex += 1;
      return `${out}`;
    })
    .join(' ');
}

// Portee : 5 lignes horizontales.
function Staff({ x0, x1, y, gap }) {
  return (
    <G>
      {[0, 1, 2, 3, 4].map((i) => (
        <Line key={i} x1={x0} y1={y + i * gap} x2={x1} y2={y + i * gap} stroke="#B7A576" strokeWidth={1.1} opacity={0.75} />
      ))}
    </G>
  );
}

// Quelques croches ecrites sur une page.
function PageNotes({ x0, y, step }) {
  const c = PALETTE.mountainMid;
  return (
    <G>
      {[0, 1, 2].map((i) => {
        const x = x0 + i * step;
        const yy = y + (i % 2 === 0 ? 0 : -step * 0.35);
        return (
          <G key={i}>
            <Rect x={x + 5} y={yy - 20} width={1.8} height={22} fill={c} />
            <Path d={`M${x + 6.8} ${yy - 20} c 6 1.5, 5.6 8, 1.6 10 c 3 -4.5, 2.4 -7.5, -1.6 -8 z`} fill={c} />
            <Ellipse cx={x} cy={yy} rx={4.6} ry={3.2} fill={c} transform={`rotate(-20 ${x} ${yy})`} />
          </G>
        );
      })}
    </G>
  );
}

// ---- Logo : deux croches reliees par une barre, dans un medaillon ----
function Emblem({ cx, cy, r }) {
  const gold = PALETTE.gold;
  const goldSoft = PALETTE.goldSoft;
  const dark = '#241635';
  const beamTop = cy - r * 0.44;
  const beamH = r * 0.16;
  const hA = { x: cx - r * 0.34, y: cy + r * 0.42 };
  const hB = { x: cx + r * 0.28, y: cy + r * 0.24 };
  const sA = hA.x + r * 0.22;
  const sB = hB.x + r * 0.22;
  const sw = r * 0.09;
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill={dark} />
      <Circle cx={cx} cy={cy} r={r} fill="none" stroke={gold} strokeWidth={r * 0.11} />
      <Circle cx={cx} cy={cy} r={r * 0.8} fill="none" stroke={goldSoft} strokeWidth={r * 0.03} opacity={0.7} />
      <Rect x={sA - sw / 2} y={beamTop} width={sw} height={hA.y - beamTop} fill={gold} />
      <Rect x={sB - sw / 2} y={beamTop} width={sw} height={hB.y - beamTop} fill={gold} />
      <Polygon
        points={`${sA - sw / 2},${beamTop} ${sB + sw / 2},${beamTop} ${sB + sw / 2},${beamTop + beamH} ${sA - sw / 2},${beamTop + beamH}`}
        fill={gold}
      />
      <Ellipse cx={hA.x} cy={hA.y} rx={r * 0.21} ry={r * 0.16} fill={gold} transform={`rotate(-22 ${hA.x} ${hA.y})`} />
      <Ellipse cx={hB.x} cy={hB.y} rx={r * 0.21} ry={r * 0.16} fill={gold} transform={`rotate(-22 ${hB.x} ${hB.y})`} />
      <Circle cx={cx - r * 0.72} cy={cy - r * 0.5} r={r * 0.05} fill={goldSoft} />
      <Circle cx={cx + r * 0.7} cy={cy + r * 0.55} r={r * 0.045} fill={goldSoft} />
    </G>
  );
}

// ---- Une note de musique dessinee (croche) ----
function NoteGlyph({ size, color }) {
  const w = size;
  const h = size * 1.3;
  return (
    <Svg width={w} height={h} viewBox="0 0 26 34">
      <Rect x="14" y="6" width="2.6" height="20" fill={color} />
      <Path d="M16.5 6 C25 8, 24 18, 19 22 C22 16, 21 10, 16.5 11 Z" fill={color} />
      <Ellipse cx="9" cy="26" rx="6.4" ry="4.4" fill={color} transform="rotate(-20 9 26)" />
    </Svg>
  );
}

// ---- Note qui s'envole (boucle avec fondu) ----
function FloatingNote({ x, startY, size, color, delay, dur, drift, rise }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: dur, easing: Easing.linear }), -1, false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 0.12, 0.75, 1], [0, 0.9, 0.65, 0], Extrapolation.CLAMP),
    transform: [
      { translateX: Math.sin(t.value * Math.PI * 2) * drift },
      { translateY: -t.value * rise },
      { rotate: `${interpolate(t.value, [0, 1], [-14, 14])}deg` },
      { scale: interpolate(t.value, [0, 1], [0.7, 1.05]) },
    ],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: startY }, style]} pointerEvents="none">
      <NoteGlyph size={size} color={color} />
    </Animated.View>
  );
}

// ---- Etincelle scintillante ----
function Twinkle({ x, y, r, delay }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.ease) }), -1, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 1], [0.15, 0.95]),
    transform: [{ scale: interpolate(t.value, [0, 1], [0.6, 1.2]) }],
  }));
  return (
    <Animated.View style={[{ position: 'absolute', left: x - r, top: y - r }, style]} pointerEvents="none">
      <Svg width={r * 2} height={r * 2}>
        <Circle cx={r} cy={r} r={r} fill={PALETTE.goldSoft} />
      </Svg>
    </Animated.View>
  );
}

const CORNERS = [
  [0.13, 0.08, 1, 1],
  [0.89, 0.08, -1, 1],
  [0.13, 0.92, 1, -1],
  [0.89, 0.92, -1, -1],
];

const FLOATERS = [
  { xf: 0.16, sy: 0.66, size: 26, delay: 0, dur: 5200, drift: 18, color: PALETTE.gold },
  { xf: 0.3, sy: 0.76, size: 20, delay: 1400, dur: 6000, drift: 14, color: PALETTE.goldSoft },
  { xf: 0.68, sy: 0.7, size: 30, delay: 700, dur: 5600, drift: 22, color: PALETTE.gold },
  { xf: 0.82, sy: 0.78, size: 22, delay: 2100, dur: 6400, drift: 16, color: PALETTE.white },
  { xf: 0.5, sy: 0.82, size: 24, delay: 3000, dur: 5000, drift: 20, color: PALETTE.goldSoft },
  { xf: 0.09, sy: 0.54, size: 18, delay: 2500, dur: 6800, drift: 12, color: PALETTE.goldSoft },
  { xf: 0.9, sy: 0.56, size: 18, delay: 900, dur: 6200, drift: 12, color: PALETTE.gold },
];

const SPARKS = [
  { x: 0.2, y: 0.2, r: 2.2, delay: 0 },
  { x: 0.8, y: 0.16, r: 1.8, delay: 400 },
  { x: 0.68, y: 0.3, r: 1.4, delay: 900 },
  { x: 0.28, y: 0.34, r: 1.6, delay: 1300 },
  { x: 0.5, y: 0.14, r: 2.4, delay: 600 },
  { x: 0.12, y: 0.42, r: 1.5, delay: 1700 },
  { x: 0.88, y: 0.4, r: 1.7, delay: 1100 },
];
