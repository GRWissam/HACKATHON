import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import Svg, { Polygon, Rect, Path, Circle, Ellipse, G, Line } from 'react-native-svg';

import { GROUND_RATIO } from './ParallaxBackground';

const AView = Animated.View;

/**
 * Set-pieces de decor declenchees par les slides intermediaires : le joueur
 * CONSTRUIT le monde en jouant. Chaque piece jaillit (pop 0..1) puis derive
 * avec le scroll (parallaxe) comme si le chevalier la depassait.
 *
 * rig : { pines: {pop, born}, ruins: {...}, ... } — cree via useDecorRig().
 *  - pop  : 0..1, progression d'apparition (spring)
 *  - born : valeur du scroll au moment du declenchement (pour la derive)
 */

// Couleurs locales des set-pieces (flat design, face claire / face ombre).
const C = {
  pineLight: '#2E6B4F',
  pineDark: '#1E4A38',
  trunk: '#5A3A1E',
  stoneLight: '#9C88A8',
  stone: '#6B5B78',
  stoneDark: '#463A52',
  crysLight: '#D4BCFF',
  crys: '#9A6FE0',
  crysDark: '#5A3A9E',
  crysGlow: '#EFE4FF',
  obsidian: '#171021',
  obsidianFace: '#2E2245',
  obsidianEdge: '#6E4FB0',
  lava: '#FF5A2A',
  lavaCore: '#FFB020',
  rockLight: '#7A5244',
  rockDark: '#3E2822',
  iceLight: '#EAFAFF',
  ice: '#AEE4F7',
  iceDark: '#6FBFDE',
  iceShade: '#4E9CBF',
  void: '#0E0714',
  // Nouvelles pieces
  gold: '#F5C451',
  glowWarm: '#FFE08A',
  wood: '#6E4A2A',
  woodDark: '#4A2F1A',
  auroraGreen: '#7FFFC9',
  auroraBlue: '#7FD4FF',
  auroraViolet: '#C79BFF',
  iceGlass: 'rgba(174, 228, 247, 0.4)',
};

function useSetPiece() {
  return { pop: useSharedValue(0), born: useSharedValue(0) };
}

// Un rig par set-piece (a creer dans GameplayScreen et passer en prop).
// On memoise l'objet retourne (les SharedValues sont deja stables) pour ne pas
// casser le React.memo de DecorEvents a chaque re-render du parent.
export function useDecorRig() {
  const pines = useSetPiece();
  const ruins = useSetPiece();
  const crystals = useSetPiece();
  const crystalTunnel = useSetPiece();
  const obsidian = useSetPiece();
  const lavaBridge = useSetPiece();
  const crevasse = useSetPiece();
  const iceSpikes = useSetPiece();
  const iceCastle = useSetPiece();
  const icePlatform = useSetPiece();
  const lanterns = useSetPiece();
  const windmill = useSetPiece();
  const crystalArch = useSetPiece();
  const geode = useSetPiece();
  const lavaFalls = useSetPiece();
  const emberVents = useSetPiece();
  const magmaSpires = useSetPiece();
  const aurora = useSetPiece();
  const frozenStatues = useSetPiece();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(
    () => ({
      pines, ruins, crystals, crystalTunnel, obsidian, lavaBridge, crevasse,
      iceSpikes, iceCastle, icePlatform, lanterns, windmill, crystalArch, geode,
      lavaFalls, emberVents, magmaSpires, aurora, frozenStatues,
    }),
    []
  );
}

// Conteneur : clip + jaillit du sol (ou descend du ciel) + derive parallaxe.
function SetPiece({ rig, scroll, factor, left, bottom, top, width, height, from = 'ground', children }) {
  const driftStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, rig.pop.value * 2),
    transform: [{ translateX: -(scroll.value - rig.born.value) * factor }],
  }));
  const riseStyle = useAnimatedStyle(() => {
    const t = rig.pop.value;
    // 'ground' : monte depuis le sol / 'sky' : descend du haut du cadre.
    const ty = from === 'sky' ? -(1 - t) * height * 1.1 : (1 - t) * height;
    return { transform: [{ translateY: ty }] };
  });
  return (
    <AView pointerEvents="none" style={[{ position: 'absolute', left, bottom, top, width, height, overflow: 'hidden' }, driftStyle]}>
      <AView style={[{ width, height }, riseStyle]}>{children}</AView>
    </AView>
  );
}

function DecorEvents({ width, height, scroll, rig }) {
  const groundY = height * GROUND_RATIO;
  const fb = height - groundY; // hauteur de la bande de sol

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {/* --- Du plus lointain au plus proche --- */}

      {/* Chateau de glace a l'horizon (quasi fixe), POSE sur la ligne de sol */}
      <SetPiece rig={rig.iceCastle} scroll={scroll} factor={0.04} left={width * 0.4} bottom={fb - 6} width={width * 0.5} height={height * 0.3}>
        <IceCastle w={width * 0.5} h={height * 0.3} />
      </SetPiece>

      {/* Sapins geometriques (arriere-plan foret) */}
      <SetPiece rig={rig.pines} scroll={scroll} factor={0.16} left={width * 0.3} bottom={fb - 4} width={width * 0.66} height={height * 0.3}>
        <Pines w={width * 0.66} h={height * 0.3} />
      </SetPiece>

      {/* Pilier d'obsidienne + eruption en arriere-plan */}
      <SetPiece rig={rig.obsidian} scroll={scroll} factor={0.2} left={width * 0.08} bottom={fb - 6} width={width * 0.88} height={height * 0.46}>
        <Obsidian w={width * 0.88} h={height * 0.46} />
      </SetPiece>

      {/* Ruines de pierre (ancienne arche) */}
      <SetPiece rig={rig.ruins} scroll={scroll} factor={0.34} left={width * 0.52} bottom={fb - 8} width={width * 0.44} height={height * 0.24}>
        <Ruins w={width * 0.44} h={height * 0.24} />
      </SetPiece>

      {/* Formation de cristaux lumineux (droite) */}
      <SetPiece rig={rig.crystals} scroll={scroll} factor={0.4} left={width * 0.54} bottom={fb - 8} width={width * 0.44} height={height * 0.34}>
        <Crystals w={width * 0.44} h={height * 0.34} />
      </SetPiece>

      {/* Stalagmites de glace */}
      <SetPiece rig={rig.iceSpikes} scroll={scroll} factor={0.4} left={width * 0.5} bottom={fb - 8} width={width * 0.48} height={height * 0.26}>
        <IceSpikes w={width * 0.48} h={height * 0.26} />
      </SetPiece>

      {/* Pont de roche au-dessus de la lave */}
      <SetPiece rig={rig.lavaBridge} scroll={scroll} factor={0.44} left={width * 0.3} bottom={fb - 20} width={width * 0.68} height={height * 0.2}>
        <LavaBridge w={width * 0.68} h={height * 0.2} />
      </SetPiece>

      {/* Crevasse volcanique (dans la bande de sol) */}
      <SetPiece rig={rig.crevasse} scroll={scroll} factor={0.5} left={width * 0.34} bottom={0} width={width * 0.52} height={fb * 0.95}>
        <Crevasse w={width * 0.52} h={fb * 0.95} />
      </SetPiece>

      {/* Tunnel de cristal (descend du haut de l'ecran) */}
      <SetPiece rig={rig.crystalTunnel} scroll={scroll} factor={0.3} left={0} top={0} width={width} height={height * 0.42} from="sky">
        <CrystalTunnel w={width} h={height * 0.42} />
      </SetPiece>

      {/* Plateforme de glace volante */}
      <SetPiece rig={rig.icePlatform} scroll={scroll} factor={0.24} left={width * 0.46} top={height * 0.28} width={width * 0.42} height={height * 0.16} from="sky">
        <IcePlatform w={width * 0.42} h={height * 0.16} />
      </SetPiece>

      {/* --- Nouvelles pieces (doubles convertis en slides-decor) --- */}

      {/* Aurore boreale (voiles dans le ciel, quasi fixe) */}
      <SetPiece rig={rig.aurora} scroll={scroll} factor={0.02} left={width * 0.02} top={0} width={width * 0.96} height={height * 0.32} from="sky">
        <Aurora w={width * 0.96} h={height * 0.32} />
      </SetPiece>

      {/* Moulin a vent sur sa butte (lointain) */}
      <SetPiece rig={rig.windmill} scroll={scroll} factor={0.12} left={width * 0.56} bottom={fb - 4} width={width * 0.36} height={height * 0.32}>
        <Windmill w={width * 0.36} h={height * 0.32} />
      </SetPiece>

      {/* Aiguilles de magma a l'horizon */}
      <SetPiece rig={rig.magmaSpires} scroll={scroll} factor={0.18} left={width * 0.12} bottom={fb - 6} width={width * 0.76} height={height * 0.34}>
        <MagmaSpires w={width * 0.76} h={height * 0.34} />
      </SetPiece>

      {/* Cascade de lave sur sa falaise */}
      <SetPiece rig={rig.lavaFalls} scroll={scroll} factor={0.28} left={width * 0.54} bottom={fb - 8} width={width * 0.42} height={height * 0.38}>
        <LavaFalls w={width * 0.42} h={height * 0.38} />
      </SetPiece>

      {/* Grande arche de cristal enjambant le chemin */}
      <SetPiece rig={rig.crystalArch} scroll={scroll} factor={0.32} left={width * 0.26} bottom={fb - 8} width={width * 0.56} height={height * 0.44}>
        <CrystalArch w={width * 0.56} h={height * 0.44} />
      </SetPiece>

      {/* Statues de chevaliers prisonnieres de la glace */}
      <SetPiece rig={rig.frozenStatues} scroll={scroll} factor={0.38} left={width * 0.46} bottom={fb - 8} width={width * 0.5} height={height * 0.26}>
        <FrozenStatues w={width * 0.5} h={height * 0.26} />
      </SetPiece>

      {/* Geode ouverte au coeur lumineux */}
      <SetPiece rig={rig.geode} scroll={scroll} factor={0.42} left={width * 0.56} bottom={fb - 8} width={width * 0.4} height={height * 0.28}>
        <Geode w={width * 0.4} h={height * 0.28} />
      </SetPiece>

      {/* Events de braises (fumerolles) */}
      <SetPiece rig={rig.emberVents} scroll={scroll} factor={0.46} left={width * 0.18} bottom={fb - 6} width={width * 0.64} height={height * 0.24}>
        <EmberVents w={width * 0.64} h={height * 0.24} />
      </SetPiece>

      {/* Lanternes dorees le long du chemin (avant-plan) */}
      <SetPiece rig={rig.lanterns} scroll={scroll} factor={0.52} left={width * 0.3} bottom={fb - 10} width={width * 0.62} height={height * 0.3}>
        <Lanterns w={width * 0.62} h={height * 0.3} />
      </SetPiece>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Set-pieces (SVG flat design : chaque forme a une face claire + une ombre)
// ---------------------------------------------------------------------------

function Pine({ x, baseY, s }) {
  const r = s * 0.36;
  return (
    <G>
      <Rect x={x - s * 0.045} y={baseY - s * 0.1} width={s * 0.09} height={s * 0.12} fill={C.trunk} />
      <Polygon points={`${x},${baseY - s} ${x - r},${baseY - s * 0.08} ${x + r},${baseY - s * 0.08}`} fill={C.pineLight} />
      {/* Moitie droite dans l'ombre */}
      <Polygon points={`${x},${baseY - s} ${x + r},${baseY - s * 0.08} ${x},${baseY - s * 0.08}`} fill={C.pineDark} />
      {/* Etages du sapin */}
      <Polygon points={`${x - r * 0.7},${baseY - s * 0.38} ${x + r * 0.7},${baseY - s * 0.38} ${x},${baseY - s * 0.52}`} fill={C.pineDark} opacity={0.45} />
      <Polygon points={`${x - r * 0.45},${baseY - s * 0.66} ${x + r * 0.45},${baseY - s * 0.66} ${x},${baseY - s * 0.78}`} fill={C.pineDark} opacity={0.45} />
    </G>
  );
}

function Pines({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <Pine x={w * 0.1} baseY={h} s={h * 0.8} />
      <Pine x={w * 0.34} baseY={h} s={h * 0.98} />
      <Pine x={w * 0.6} baseY={h} s={h * 0.86} />
      <Pine x={w * 0.85} baseY={h} s={h * 0.95} />
    </Svg>
  );
}

function Ruins({ w, h }) {
  const px = w * 0.1;
  const pw = w * 0.15;
  const qx = w * 0.66;
  return (
    <Svg width={w} height={h}>
      {/* Pilier gauche (intact) */}
      <Rect x={px} y={h * 0.18} width={pw} height={h * 0.82} fill={C.stone} />
      <Rect x={px} y={h * 0.18} width={pw * 0.4} height={h * 0.82} fill={C.stoneLight} />
      <Rect x={px - pw * 0.15} y={h * 0.1} width={pw * 1.3} height={h * 0.1} fill={C.stoneLight} />
      {/* Pilier droit (brise) */}
      <Rect x={qx} y={h * 0.42} width={pw} height={h * 0.58} fill={C.stone} />
      <Rect x={qx} y={h * 0.42} width={pw * 0.4} height={h * 0.58} fill={C.stoneLight} />
      <Polygon points={`${qx},${h * 0.42} ${qx + pw},${h * 0.42} ${qx + pw * 0.5},${h * 0.32}`} fill={C.stoneDark} />
      {/* Linteau effondre en travers */}
      <Polygon points={`${px + pw},${h * 0.14} ${qx + pw * 0.6},${h * 0.46} ${qx + pw * 0.6},${h * 0.58} ${px + pw},${h * 0.28}`} fill={C.stoneDark} />
      {/* Joints de pierre */}
      <Line x1={px} y1={h * 0.42} x2={px + pw} y2={h * 0.42} stroke={C.stoneDark} strokeWidth={2} opacity={0.5} />
      <Line x1={px} y1={h * 0.64} x2={px + pw} y2={h * 0.64} stroke={C.stoneDark} strokeWidth={2} opacity={0.5} />
      <Line x1={qx} y1={h * 0.68} x2={qx + pw} y2={h * 0.68} stroke={C.stoneDark} strokeWidth={2} opacity={0.5} />
      {/* Gravats au pied */}
      <Polygon points={`${w * 0.38},${h} ${w * 0.45},${h * 0.86} ${w * 0.53},${h}`} fill={C.stone} />
      <Rect x={w * 0.3} y={h * 0.9} width={w * 0.07} height={h * 0.1} fill={C.stoneDark} />
      <Circle cx={w * 0.58} cy={h * 0.95} r={h * 0.04} fill={C.stoneLight} />
    </Svg>
  );
}

// Eclat de cristal : 3 facettes (claire / moyenne / sombre).
function Shard({ x, baseY, s, lean = 0, light = C.crysLight, mid = C.crys, dark = C.crysDark }) {
  const tipX = x + lean * s;
  return (
    <G>
      <Polygon points={`${tipX},${baseY - s} ${x - s * 0.2},${baseY} ${x + s * 0.2},${baseY}`} fill={mid} />
      <Polygon points={`${tipX},${baseY - s} ${x + s * 0.2},${baseY} ${x},${baseY}`} fill={dark} />
      <Polygon points={`${tipX},${baseY - s} ${x - s * 0.2},${baseY} ${x - s * 0.06},${baseY}`} fill={light} />
    </G>
  );
}

function Crystals({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <Ellipse cx={w * 0.5} cy={h * 0.96} rx={w * 0.42} ry={h * 0.07} fill={C.crysGlow} opacity={0.35} />
      <Shard x={w * 0.2} baseY={h} s={h * 0.55} lean={-0.06} />
      <Shard x={w * 0.38} baseY={h} s={h * 0.66} lean={-0.04} />
      <Shard x={w * 0.5} baseY={h} s={h * 0.95} />
      <Shard x={w * 0.72} baseY={h} s={h * 0.72} lean={0.07} />
      <Shard x={w * 0.88} baseY={h} s={h * 0.45} lean={0.1} />
      {/* Etincelles */}
      <Path d={`M${w * 0.5} ${h * 0.1} l4 8 l8 4 l-8 4 l-4 8 l-4 -8 l-8 -4 l8 -4 Z`} fill="#FFFFFF" opacity={0.9} />
      <Circle cx={w * 0.74} cy={h * 0.34} r={3} fill="#FFFFFF" opacity={0.8} />
    </Svg>
  );
}

// Eclat suspendu au plafond (pointe vers le bas).
function HangShard({ x, topY, s }) {
  return (
    <G>
      <Polygon points={`${x},${topY + s} ${x - s * 0.18},${topY} ${x + s * 0.18},${topY}`} fill={C.crys} />
      <Polygon points={`${x},${topY + s} ${x + s * 0.18},${topY} ${x},${topY}`} fill={C.crysDark} />
    </G>
  );
}

function CrystalTunnel({ w, h }) {
  return (
    <Svg width={w} height={h}>
      {/* Plafond de cristal */}
      <Rect x={0} y={0} width={w} height={h * 0.2} fill={C.crysDark} />
      <Rect x={0} y={h * 0.15} width={w} height={h * 0.05} fill={C.crys} opacity={0.7} />
      <HangShard x={w * 0.08} topY={h * 0.18} s={h * 0.5} />
      <HangShard x={w * 0.24} topY={h * 0.18} s={h * 0.72} />
      <HangShard x={w * 0.4} topY={h * 0.18} s={h * 0.4} />
      <HangShard x={w * 0.56} topY={h * 0.18} s={h * 0.8} />
      <HangShard x={w * 0.72} topY={h * 0.18} s={h * 0.5} />
      <HangShard x={w * 0.9} topY={h * 0.18} s={h * 0.66} />
      <Circle cx={w * 0.56} cy={h * 0.52} r={3.5} fill="#FFFFFF" opacity={0.85} />
      <Circle cx={w * 0.22} cy={h * 0.64} r={2.5} fill="#FFFFFF" opacity={0.7} />
    </Svg>
  );
}

function Obsidian({ w, h }) {
  const px = w * 0.12;
  const pw = w * 0.16;
  return (
    <Svg width={w} height={h}>
      {/* Volcan en eruption a l'arriere-plan */}
      <Polygon points={`${w * 0.5},${h} ${w * 0.72},${h * 0.42} ${w * 0.94},${h}`} fill="#3A1B26" />
      <Polygon points={`${w * 0.72},${h * 0.42} ${w * 0.94},${h} ${w * 0.72},${h}`} fill="#2A1420" />
      <Polygon points={`${w * 0.66},${h * 0.44} ${w * 0.72},${h * 0.18} ${w * 0.78},${h * 0.44}`} fill={C.lava} />
      <Polygon points={`${w * 0.69},${h * 0.4} ${w * 0.72},${h * 0.28} ${w * 0.75},${h * 0.4}`} fill={C.lavaCore} />
      {/* Projections */}
      <Circle cx={w * 0.64} cy={h * 0.22} r={h * 0.03} fill={C.lava} opacity={0.9} />
      <Circle cx={w * 0.8} cy={h * 0.18} r={h * 0.022} fill={C.lavaCore} opacity={0.9} />
      <Circle cx={w * 0.73} cy={h * 0.1} r={h * 0.026} fill={C.lava} opacity={0.7} />
      {/* Coulee le long du flanc */}
      <Path d={`M${w * 0.7} ${h * 0.46} L${w * 0.66} ${h * 0.7} L${w * 0.7} ${h}`} stroke={C.lava} strokeWidth={5} fill="none" opacity={0.85} />
      {/* Pilier d'obsidienne protecteur (avant-plan gauche) */}
      <Polygon points={`${px},${h} ${px},${h * 0.16} ${px + pw * 0.5},${h * 0.05} ${px + pw},${h * 0.16} ${px + pw},${h}`} fill={C.obsidian} />
      <Polygon points={`${px + pw * 0.5},${h * 0.05} ${px + pw},${h * 0.16} ${px + pw},${h} ${px + pw * 0.55},${h}`} fill={C.obsidianFace} />
      <Line x1={px + pw * 0.5} y1={h * 0.05} x2={px + pw * 0.5} y2={h} stroke={C.obsidianEdge} strokeWidth={2.5} opacity={0.8} />
      <Line x1={px + pw * 0.16} y1={h * 0.22} x2={px + pw * 0.16} y2={h * 0.9} stroke={C.obsidianEdge} strokeWidth={1.5} opacity={0.4} />
    </Svg>
  );
}

function LavaBridge({ w, h }) {
  // Point sur l'arche (Bezier quadratique) pour poser les joints de pierre.
  const by = (t) => ((1 - t) * (1 - t) * 0.6 + 2 * t * (1 - t) * 0.05 + t * t * 0.6) * h;
  return (
    <Svg width={w} height={h}>
      {/* Riviere de lave */}
      <Rect x={0} y={h * 0.78} width={w} height={h * 0.22} fill={C.lava} />
      <Path
        d={`M0 ${h * 0.85} Q${w * 0.15} ${h * 0.79} ${w * 0.3} ${h * 0.85} T${w * 0.6} ${h * 0.85} T${w * 0.9} ${h * 0.85} L${w} ${h * 0.85}`}
        stroke={C.lavaCore}
        strokeWidth={4}
        fill="none"
        opacity={0.9}
      />
      {/* Arche de roche (ombre + tablier eclaire) */}
      <Path d={`M0 ${h * 0.6} Q${w * 0.5} ${h * 0.05} ${w} ${h * 0.6}`} stroke={C.rockDark} strokeWidth={h * 0.24} fill="none" />
      <Path d={`M0 ${h * 0.53} Q${w * 0.5} ${h * -0.02} ${w} ${h * 0.53}`} stroke={C.rockLight} strokeWidth={h * 0.08} fill="none" />
      {/* Joints de pierre le long du tablier */}
      {[0.16, 0.32, 0.5, 0.68, 0.84].map((f, i) => (
        <Circle key={i} cx={w * f} cy={by(f)} r={2.5} fill={C.rockDark} opacity={0.8} />
      ))}
    </Svg>
  );
}

function Crevasse({ w, h }) {
  return (
    <Svg width={w} height={h}>
      {/* Faille beante */}
      <Polygon
        points={`${w * 0.06},0 ${w * 0.36},${h * 0.06} ${w * 0.6},${h * 0.12} ${w * 0.94},0 ${w * 0.7},${h * 0.34} ${w * 0.62},${h} ${w * 0.24},${h} ${w * 0.3},${h * 0.4}`}
        fill={C.void}
      />
      {/* Parois eclairees par le magma */}
      <Polygon points={`${w * 0.06},0 ${w * 0.3},${h * 0.4} ${w * 0.24},${h} ${w * 0.3},${h} ${w * 0.34},${h * 0.38} ${w * 0.14},0`} fill="#4A1F16" />
      <Polygon points={`${w * 0.94},0 ${w * 0.7},${h * 0.34} ${w * 0.62},${h} ${w * 0.56},${h} ${w * 0.64},${h * 0.32} ${w * 0.86},0`} fill="#3A180F" />
      {/* Lueur de magma au fond */}
      <Ellipse cx={w * 0.44} cy={h * 0.95} rx={w * 0.16} ry={h * 0.08} fill={C.lava} opacity={0.8} />
      <Ellipse cx={w * 0.44} cy={h * 0.97} rx={w * 0.08} ry={h * 0.04} fill={C.lavaCore} opacity={0.9} />
      {/* Debris qui tombent */}
      <Rect x={w * 0.4} y={h * 0.3} width={6} height={6} fill="#4A1F16" />
      <Rect x={w * 0.52} y={h * 0.52} width={5} height={5} fill="#3A180F" />
    </Svg>
  );
}

function IceSpikes({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <Shard x={w * 0.14} baseY={h} s={h * 0.5} lean={-0.08} light={C.iceLight} mid={C.ice} dark={C.iceShade} />
      <Shard x={w * 0.32} baseY={h} s={h * 0.78} lean={-0.03} light={C.iceLight} mid={C.ice} dark={C.iceShade} />
      <Shard x={w * 0.52} baseY={h} s={h * 0.96} light={C.iceLight} mid={C.ice} dark={C.iceShade} />
      <Shard x={w * 0.7} baseY={h} s={h * 0.62} lean={0.06} light={C.iceLight} mid={C.ice} dark={C.iceShade} />
      <Shard x={w * 0.88} baseY={h} s={h * 0.42} lean={0.1} light={C.iceLight} mid={C.ice} dark={C.iceShade} />
      <Circle cx={w * 0.52} cy={h * 0.18} r={2.5} fill="#FFFFFF" opacity={0.9} />
    </Svg>
  );
}

function IceCastle({ w, h }) {
  // Or doux des bannieres + lumiere chaude des fenetres (contraste avec la glace).
  const banner = '#F5C451';
  const windowGlow = '#FFE08A';
  // Creneaux : petites dents le long d'un rempart.
  const crenels = (x0, x1, y, n, fill) => {
    const step = (x1 - x0) / (n * 2 - 1);
    return Array.from({ length: n }, (_, i) => (
      <Rect key={`${x0}_${i}`} x={x0 + i * 2 * step} y={y - h * 0.045} width={step} height={h * 0.045} fill={fill} />
    ));
  };
  return (
    <Svg width={w} height={h}>
      {/* Butte enneigee sous le chateau (l'assoit sur l'horizon) */}
      <Polygon points={`${w * 0.06},${h} ${w * 0.18},${h * 0.94} ${w * 0.82},${h * 0.94} ${w * 0.94},${h}`} fill={C.ice} />
      <Polygon points={`${w * 0.5},${h * 0.94} ${w * 0.82},${h * 0.94} ${w * 0.94},${h} ${w * 0.5},${h}`} fill={C.iceDark} />

      {/* Rempart bas reliant les tours */}
      <Rect x={w * 0.16} y={h * 0.72} width={w * 0.68} height={h * 0.24} fill={C.ice} />
      <Rect x={w * 0.62} y={h * 0.72} width={w * 0.22} height={h * 0.24} fill={C.iceDark} />
      {crenels(w * 0.16, w * 0.84, h * 0.72, 9, C.iceLight)}

      {/* Corps central + face ombree */}
      <Rect x={w * 0.3} y={h * 0.34} width={w * 0.4} height={h * 0.62} fill={C.ice} />
      <Rect x={w * 0.56} y={h * 0.34} width={w * 0.14} height={h * 0.62} fill={C.iceDark} />
      {crenels(w * 0.3, w * 0.7, h * 0.34, 6, C.iceLight)}

      {/* Porte en ogive + battants sombres */}
      <Path d={`M ${w * 0.44} ${h * 0.96} L ${w * 0.44} ${h * 0.78} Q ${w * 0.5} ${h * 0.68} ${w * 0.56} ${h * 0.78} L ${w * 0.56} ${h * 0.96} Z`} fill={C.iceShade} />
      <Path d={`M ${w * 0.455} ${h * 0.96} L ${w * 0.455} ${h * 0.785} Q ${w * 0.5} ${h * 0.71} ${w * 0.545} ${h * 0.785} L ${w * 0.545} ${h * 0.96} Z`} fill={C.void} opacity={0.75} />

      {/* Tours laterales + creneaux */}
      <Rect x={w * 0.16} y={h * 0.44} width={w * 0.14} height={h * 0.52} fill={C.ice} />
      <Rect x={w * 0.26} y={h * 0.44} width={w * 0.04} height={h * 0.52} fill={C.iceDark} />
      <Rect x={w * 0.7} y={h * 0.44} width={w * 0.14} height={h * 0.52} fill={C.iceDark} />
      {/* Donjon */}
      <Rect x={w * 0.44} y={h * 0.16} width={w * 0.12} height={h * 0.3} fill={C.iceLight} />
      <Rect x={w * 0.52} y={h * 0.16} width={w * 0.04} height={h * 0.3} fill={C.ice} />

      {/* Toits en pic + liseres de neige */}
      <Polygon points={`${w * 0.145},${h * 0.44} ${w * 0.23},${h * 0.2} ${w * 0.315},${h * 0.44}`} fill={C.iceLight} />
      <Polygon points={`${w * 0.23},${h * 0.2} ${w * 0.315},${h * 0.44} ${w * 0.275},${h * 0.44}`} fill={C.ice} />
      <Polygon points={`${w * 0.685},${h * 0.44} ${w * 0.77},${h * 0.2} ${w * 0.855},${h * 0.44}`} fill={C.ice} />
      <Polygon points={`${w * 0.77},${h * 0.2} ${w * 0.855},${h * 0.44} ${w * 0.815},${h * 0.44}`} fill={C.iceDark} />
      <Polygon points={`${w * 0.43},${h * 0.16} ${w * 0.5},${h * 0.005} ${w * 0.57},${h * 0.16}`} fill={C.iceLight} />

      {/* Bannieres dorees aux sommets */}
      <Line x1={w * 0.23} y1={h * 0.2} x2={w * 0.23} y2={h * 0.11} stroke={C.iceShade} strokeWidth={1.5} />
      <Polygon points={`${w * 0.23},${h * 0.11} ${w * 0.29},${h * 0.135} ${w * 0.23},${h * 0.16}`} fill={banner} />
      <Line x1={w * 0.77} y1={h * 0.2} x2={w * 0.77} y2={h * 0.11} stroke={C.iceShade} strokeWidth={1.5} />
      <Polygon points={`${w * 0.77},${h * 0.11} ${w * 0.83},${h * 0.135} ${w * 0.77},${h * 0.16}`} fill={banner} />
      {/* (pas de banniere sur le donjon : son pic touche deja le haut du cadre) */}

      {/* Fenetres eclairees (lumiere chaude dans la nuit polaire) */}
      <Rect x={w * 0.48} y={h * 0.52} width={w * 0.04} height={h * 0.08} rx={2} fill={windowGlow} opacity={0.95} />
      <Rect x={w * 0.36} y={h * 0.58} width={w * 0.035} height={h * 0.07} rx={2} fill={windowGlow} opacity={0.8} />
      <Rect x={w * 0.21} y={h * 0.56} width={w * 0.035} height={h * 0.07} rx={2} fill={windowGlow} opacity={0.8} />
      <Rect x={w * 0.75} y={h * 0.56} width={w * 0.035} height={h * 0.07} rx={2} fill={windowGlow} opacity={0.7} />
      <Rect x={w * 0.475} y={h * 0.24} width={w * 0.05} height={h * 0.05} rx={2} fill={windowGlow} opacity={0.9} />

      {/* Scintillements */}
      <Circle cx={w * 0.33} cy={h * 0.3} r={2.2} fill="#FFFFFF" opacity={0.9} />
      <Circle cx={w * 0.66} cy={h * 0.26} r={1.8} fill="#FFFFFF" opacity={0.8} />
    </Svg>
  );
}

function IcePlatform({ w, h }) {
  return (
    <Svg width={w} height={h}>
      {/* Dalle : dessus clair, tranche moyenne, cote ombre */}
      <Polygon points={`${w * 0.08},${h * 0.3} ${w * 0.92},${h * 0.3} ${w * 0.8},${h * 0.62} ${w * 0.2},${h * 0.62}`} fill={C.ice} />
      <Polygon points={`${w * 0.08},${h * 0.3} ${w * 0.92},${h * 0.3} ${w * 0.86},${h * 0.2} ${w * 0.14},${h * 0.2}`} fill={C.iceLight} />
      <Polygon points={`${w * 0.92},${h * 0.3} ${w * 0.8},${h * 0.62} ${w * 0.68},${h * 0.62} ${w * 0.78},${h * 0.3}`} fill={C.iceShade} />
      {/* Stalactites sous la dalle */}
      <Polygon points={`${w * 0.3},${h * 0.62} ${w * 0.36},${h} ${w * 0.42},${h * 0.62}`} fill={C.iceDark} />
      <Polygon points={`${w * 0.5},${h * 0.62} ${w * 0.54},${h * 0.9} ${w * 0.6},${h * 0.62}`} fill={C.iceDark} />
      <Circle cx={w * 0.3} cy={h * 0.25} r={2.5} fill="#FFFFFF" opacity={0.9} />
    </Svg>
  );
}

// ---------------------------------------------------------------------------
// Nouvelles pieces (2026-07-16) : doubles convertis en slides-decor.
// Meme langage : flat design, face claire / face ombree, lumieres chaudes.
// ---------------------------------------------------------------------------

// Lanterne unique : poteau, potence, cage lumineuse et halo.
function Lantern({ x, baseY, s }) {
  return (
    <G>
      {/* Halo de lumiere */}
      <Circle cx={x + s * 0.3} cy={baseY - s * 0.82} r={s * 0.3} fill={C.glowWarm} opacity={0.16} />
      <Circle cx={x + s * 0.3} cy={baseY - s * 0.82} r={s * 0.16} fill={C.glowWarm} opacity={0.22} />
      {/* Poteau + socle */}
      <Rect x={x - s * 0.035} y={baseY - s} width={s * 0.07} height={s} fill={C.woodDark} />
      <Rect x={x - s * 0.09} y={baseY - s * 0.06} width={s * 0.18} height={s * 0.06} rx={2} fill={C.stoneDark} />
      {/* Potence courbee */}
      <Path d={`M ${x} ${baseY - s} Q ${x + s * 0.3} ${baseY - s} ${x + s * 0.3} ${baseY - s * 0.92}`} stroke={C.woodDark} strokeWidth={s * 0.05} fill="none" />
      {/* Cage : toit, vitre lumineuse, base */}
      <Polygon points={`${x + s * 0.19},${baseY - s * 0.92} ${x + s * 0.3},${baseY - s * 0.99} ${x + s * 0.41},${baseY - s * 0.92}`} fill={C.stoneDark} />
      <Rect x={x + s * 0.21} y={baseY - s * 0.92} width={s * 0.18} height={s * 0.17} rx={2} fill={C.glowWarm} />
      <Rect x={x + s * 0.3} y={baseY - s * 0.92} width={s * 0.09} height={s * 0.17} rx={2} fill={C.gold} opacity={0.8} />
      <Rect x={x + s * 0.19} y={baseY - s * 0.75} width={s * 0.22} height={s * 0.035} rx={2} fill={C.stoneDark} />
    </G>
  );
}

function Lanterns({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <Lantern x={w * 0.08} baseY={h} s={h * 0.92} />
      <Lantern x={w * 0.45} baseY={h} s={h * 0.8} />
      <Lantern x={w * 0.8} baseY={h} s={h * 0.88} />
    </Svg>
  );
}

// Moulin a vent : butte, tour conique, toit, ailes en lattis, fenetre eclairee.
function Windmill({ w, h }) {
  const cx = w * 0.5;
  const topY = h * 0.34; // axe des ailes
  const blade = (angle) => {
    const a = (angle * Math.PI) / 180;
    const x2 = cx + Math.cos(a) * w * 0.34;
    const y2 = topY + Math.sin(a) * w * 0.34;
    const px = -Math.sin(a) * w * 0.05;
    const py = Math.cos(a) * w * 0.05;
    return (
      <G key={angle}>
        <Line x1={cx} y1={topY} x2={x2} y2={y2} stroke={C.woodDark} strokeWidth={3} />
        <Polygon points={`${cx + (x2 - cx) * 0.25},${topY + (y2 - topY) * 0.25} ${x2},${y2} ${x2 + px},${y2 + py} ${cx + (x2 - cx) * 0.25 + px},${topY + (y2 - topY) * 0.25 + py}`} fill={C.wood} opacity={0.9} />
      </G>
    );
  };
  return (
    <Svg width={w} height={h}>
      {/* Butte */}
      <Path d={`M 0 ${h} Q ${w * 0.5} ${h * 0.78} ${w} ${h} Z`} fill={C.pineDark} />
      {/* Tour conique + face ombree */}
      <Polygon points={`${cx - w * 0.13},${h * 0.9} ${cx - w * 0.08},${h * 0.4} ${cx + w * 0.08},${h * 0.4} ${cx + w * 0.13},${h * 0.9}`} fill={C.stone} />
      <Polygon points={`${cx + w * 0.02},${h * 0.4} ${cx + w * 0.08},${h * 0.4} ${cx + w * 0.13},${h * 0.9} ${cx + w * 0.02},${h * 0.9}`} fill={C.stoneDark} />
      {/* Toit */}
      <Polygon points={`${cx - w * 0.1},${h * 0.4} ${cx},${h * 0.28} ${cx + w * 0.1},${h * 0.4}`} fill={C.woodDark} />
      {/* Ailes en croix (statiques) */}
      {blade(-35)}
      {blade(55)}
      {blade(145)}
      {blade(-125)}
      <Circle cx={cx} cy={topY} r={w * 0.025} fill={C.woodDark} />
      {/* Porte + fenetre eclairee */}
      <Path d={`M ${cx - w * 0.035} ${h * 0.9} L ${cx - w * 0.035} ${h * 0.8} Q ${cx} ${h * 0.76} ${cx + w * 0.035} ${h * 0.8} L ${cx + w * 0.035} ${h * 0.9} Z`} fill={C.woodDark} />
      <Rect x={cx - w * 0.02} y={h * 0.52} width={w * 0.04} height={h * 0.05} rx={2} fill={C.glowWarm} opacity={0.95} />
    </Svg>
  );
}

// Grande arche de cristal : deux piliers facettes + voute en segments.
function CrystalArch({ w, h }) {
  return (
    <Svg width={w} height={h}>
      {/* Lueur sous l'arche */}
      <Ellipse cx={w * 0.5} cy={h * 0.9} rx={w * 0.3} ry={h * 0.1} fill={C.crysGlow} opacity={0.14} />
      {/* Pilier gauche */}
      <Polygon points={`${w * 0.1},${h} ${w * 0.14},${h * 0.3} ${w * 0.24},${h * 0.26} ${w * 0.28},${h}`} fill={C.crys} />
      <Polygon points={`${w * 0.2},${h} ${w * 0.24},${h * 0.26} ${w * 0.28},${h}`} fill={C.crysDark} />
      <Polygon points={`${w * 0.14},${h * 0.3} ${w * 0.19},${h * 0.14} ${w * 0.24},${h * 0.26}`} fill={C.crysLight} />
      {/* Pilier droit */}
      <Polygon points={`${w * 0.72},${h} ${w * 0.76},${h * 0.26} ${w * 0.86},${h * 0.3} ${w * 0.9},${h}`} fill={C.crys} />
      <Polygon points={`${w * 0.82},${h} ${w * 0.86},${h * 0.3} ${w * 0.9},${h}`} fill={C.crysDark} />
      <Polygon points={`${w * 0.76},${h * 0.26} ${w * 0.81},${h * 0.14} ${w * 0.86},${h * 0.3}`} fill={C.crysLight} />
      {/* Voute en 3 segments cristallins */}
      <Polygon points={`${w * 0.19},${h * 0.2} ${w * 0.34},${h * 0.06} ${w * 0.4},${h * 0.16} ${w * 0.25},${h * 0.3}`} fill={C.crysLight} />
      <Polygon points={`${w * 0.4},${h * 0.1} ${w * 0.6},${h * 0.1} ${w * 0.58},${h * 0.22} ${w * 0.42},${h * 0.22}`} fill={C.crys} />
      <Polygon points={`${w * 0.6},${h * 0.16} ${w * 0.66},${h * 0.06} ${w * 0.81},${h * 0.2} ${w * 0.75},${h * 0.3}`} fill={C.crysDark} />
      {/* Stalactites de cristal sous la voute */}
      <Polygon points={`${w * 0.42},${h * 0.22} ${w * 0.46},${h * 0.38} ${w * 0.5},${h * 0.22}`} fill={C.crysLight} opacity={0.9} />
      <Polygon points={`${w * 0.52},${h * 0.22} ${w * 0.55},${h * 0.33} ${w * 0.58},${h * 0.22}`} fill={C.crys} opacity={0.9} />
      {/* Scintillements */}
      <Circle cx={w * 0.34} cy={h * 0.12} r={2.4} fill="#FFFFFF" opacity={0.95} />
      <Circle cx={w * 0.63} cy={h * 0.14} r={1.8} fill="#FFFFFF" opacity={0.8} />
      <Circle cx={w * 0.22} cy={h * 0.5} r={1.8} fill={C.crysGlow} opacity={0.8} />
    </Svg>
  );
}

// Geode ouverte : coquille de roche, dents de cristal, coeur lumineux.
function Geode({ w, h }) {
  const cx = w * 0.5;
  const cy = h * 0.98;
  return (
    <Svg width={w} height={h}>
      {/* Coquille exterieure */}
      <Path d={`M ${cx - w * 0.42} ${cy} A ${w * 0.42} ${w * 0.42} 0 0 1 ${cx + w * 0.42} ${cy} Z`} fill={C.stoneDark} />
      {/* Interieur violet */}
      <Path d={`M ${cx - w * 0.34} ${cy} A ${w * 0.34} ${w * 0.34} 0 0 1 ${cx + w * 0.34} ${cy} Z`} fill={C.crysDark} />
      {/* Dents de cristal tournees vers le coeur */}
      <Polygon points={`${cx - w * 0.3},${cy} ${cx - w * 0.16},${cy - h * 0.14} ${cx - w * 0.12},${cy}`} fill={C.crys} />
      <Polygon points={`${cx - w * 0.16},${cy} ${cx - w * 0.05},${cy - h * 0.26} ${cx + w * 0.03},${cy}`} fill={C.crysLight} />
      <Polygon points={`${cx + w * 0.01},${cy} ${cx + w * 0.1},${cy - h * 0.2} ${cx + w * 0.18},${cy}`} fill={C.crys} />
      <Polygon points={`${cx + w * 0.16},${cy} ${cx + w * 0.26},${cy - h * 0.12} ${cx + w * 0.31},${cy}`} fill={C.crysLight} />
      {/* Coeur lumineux */}
      <Circle cx={cx} cy={cy - h * 0.07} r={w * 0.075} fill={C.crysGlow} opacity={0.9} />
      <Circle cx={cx} cy={cy - h * 0.07} r={w * 0.14} fill={C.crysGlow} opacity={0.25} />
      {/* Eclats au sol */}
      <Polygon points={`${cx - w * 0.5},${cy} ${cx - w * 0.46},${cy - h * 0.07} ${cx - w * 0.42},${cy}`} fill={C.crys} />
      <Polygon points={`${cx + w * 0.44},${cy} ${cx + w * 0.48},${cy - h * 0.09} ${cx + w * 0.52},${cy}`} fill={C.crysDark} />
    </Svg>
  );
}

// Cascade de lave : falaise sombre, rubans de lave, bassin et braises.
function LavaFalls({ w, h }) {
  return (
    <Svg width={w} height={h}>
      {/* Falaise */}
      <Polygon points={`${w * 0.14},${h} ${w * 0.2},${h * 0.14} ${w * 0.66},${h * 0.06} ${w * 0.78},${h}`} fill={C.rockDark} />
      <Polygon points={`${w * 0.52},${h * 0.08} ${w * 0.66},${h * 0.06} ${w * 0.78},${h} ${w * 0.6},${h}`} fill={C.obsidian} />
      {/* Rebord eclaire par la lave */}
      <Polygon points={`${w * 0.3},${h * 0.13} ${w * 0.52},${h * 0.1} ${w * 0.52},${h * 0.16} ${w * 0.3},${h * 0.19}`} fill={C.lava} opacity={0.9} />
      {/* Rubans de lave qui tombent */}
      <Path d={`M ${w * 0.34} ${h * 0.16} Q ${w * 0.32} ${h * 0.5} ${w * 0.35} ${h * 0.92}`} stroke={C.lava} strokeWidth={w * 0.05} fill="none" />
      <Path d={`M ${w * 0.44} ${h * 0.14} Q ${w * 0.46} ${h * 0.5} ${w * 0.43} ${h * 0.92}`} stroke={C.lava} strokeWidth={w * 0.07} fill="none" />
      <Path d={`M ${w * 0.44} ${h * 0.14} Q ${w * 0.455} ${h * 0.5} ${w * 0.44} ${h * 0.9}`} stroke={C.lavaCore} strokeWidth={w * 0.025} fill="none" />
      {/* Bassin de lave */}
      <Ellipse cx={w * 0.4} cy={h * 0.94} rx={w * 0.2} ry={h * 0.05} fill={C.lava} />
      <Ellipse cx={w * 0.4} cy={h * 0.93} rx={w * 0.12} ry={h * 0.028} fill={C.lavaCore} opacity={0.9} />
      {/* Braises qui montent */}
      <Circle cx={w * 0.3} cy={h * 0.55} r={2.4} fill={C.lavaCore} opacity={0.9} />
      <Circle cx={w * 0.5} cy={h * 0.42} r={2} fill={C.lava} opacity={0.85} />
      <Circle cx={w * 0.37} cy={h * 0.3} r={1.7} fill={C.lavaCore} opacity={0.8} />
    </Svg>
  );
}

// Events de braises : monticules perces, colonnes d'etincelles, lueur chaude.
function EmberVent({ x, baseY, s }) {
  return (
    <G>
      {/* Lueur */}
      <Circle cx={x} cy={baseY - s * 0.5} r={s * 0.42} fill={C.lava} opacity={0.1} />
      {/* Monticule + bouche */}
      <Polygon points={`${x - s * 0.5},${baseY} ${x - s * 0.12},${baseY - s * 0.44} ${x + s * 0.12},${baseY - s * 0.44} ${x + s * 0.5},${baseY}`} fill={C.rockDark} />
      <Polygon points={`${x},${baseY} ${x + s * 0.12},${baseY - s * 0.44} ${x + s * 0.5},${baseY}`} fill={C.obsidian} />
      <Ellipse cx={x} cy={baseY - s * 0.44} rx={s * 0.12} ry={s * 0.045} fill={C.lava} />
      {/* Fissures */}
      <Path d={`M ${x - s * 0.24} ${baseY - s * 0.12} L ${x - s * 0.1} ${baseY - s * 0.3}`} stroke={C.lava} strokeWidth={2.4} fill="none" opacity={0.9} />
      {/* Colonne d'etincelles */}
      <Circle cx={x - s * 0.03} cy={baseY - s * 0.62} r={2.6} fill={C.lavaCore} />
      <Circle cx={x + s * 0.06} cy={baseY - s * 0.8} r={2} fill={C.lava} opacity={0.9} />
      <Circle cx={x - s * 0.05} cy={baseY - s * 0.97} r={1.6} fill={C.lavaCore} opacity={0.75} />
    </G>
  );
}

function EmberVents({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <EmberVent x={w * 0.16} baseY={h} s={h * 0.66} />
      <EmberVent x={w * 0.5} baseY={h} s={h * 0.92} />
      <EmberVent x={w * 0.82} baseY={h} s={h * 0.56} />
    </Svg>
  );
}

// Aiguilles de magma : pics d'obsidienne veines de lave, pointes rougeoyantes.
function MagmaSpire({ x, baseY, s, lean }) {
  const tipX = x + lean * s * 0.16;
  return (
    <G>
      <Polygon points={`${x - s * 0.2},${baseY} ${tipX},${baseY - s} ${x + s * 0.2},${baseY}`} fill={C.obsidian} />
      <Polygon points={`${x},${baseY} ${tipX},${baseY - s} ${x + s * 0.2},${baseY}`} fill={C.obsidianFace} />
      {/* Veine de lave */}
      <Path d={`M ${x - s * 0.06} ${baseY - s * 0.16} L ${tipX - s * 0.02} ${baseY - s * 0.62} L ${tipX + s * 0.03} ${baseY - s * 0.8}`} stroke={C.lava} strokeWidth={2.6} fill="none" opacity={0.95} />
      {/* Pointe rougeoyante */}
      <Circle cx={tipX} cy={baseY - s} r={s * 0.045} fill={C.lavaCore} opacity={0.95} />
      <Circle cx={tipX} cy={baseY - s} r={s * 0.1} fill={C.lava} opacity={0.3} />
    </G>
  );
}

function MagmaSpires({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <MagmaSpire x={w * 0.12} baseY={h} s={h * 0.6} lean={0.5} />
      <MagmaSpire x={w * 0.32} baseY={h} s={h * 0.96} lean={-0.3} />
      <MagmaSpire x={w * 0.55} baseY={h} s={h * 0.72} lean={0.4} />
      <MagmaSpire x={w * 0.78} baseY={h} s={h * 0.88} lean={-0.5} />
    </Svg>
  );
}

// Aurore boreale : voiles translucides ondules + etoiles.
function Aurora({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <Path d={`M 0 ${h * 0.55} Q ${w * 0.25} ${h * 0.15} ${w * 0.5} ${h * 0.45} Q ${w * 0.75} ${h * 0.7} ${w} ${h * 0.3} L ${w} ${h * 0.55} Q ${w * 0.75} ${h * 0.9} ${w * 0.5} ${h * 0.68} Q ${w * 0.25} ${h * 0.4} 0 ${h * 0.8} Z`} fill={C.auroraGreen} opacity={0.3} />
      <Path d={`M 0 ${h * 0.35} Q ${w * 0.3} ${h * 0.05} ${w * 0.62} ${h * 0.3} Q ${w * 0.85} ${h * 0.46} ${w} ${h * 0.14} L ${w} ${h * 0.3} Q ${w * 0.82} ${h * 0.6} ${w * 0.6} ${h * 0.44} Q ${w * 0.3} ${h * 0.22} 0 ${h * 0.52} Z`} fill={C.auroraBlue} opacity={0.24} />
      <Path d={`M ${w * 0.1} ${h * 0.72} Q ${w * 0.4} ${h * 0.5} ${w * 0.72} ${h * 0.66} L ${w * 0.72} ${h * 0.78} Q ${w * 0.4} ${h * 0.64} ${w * 0.1} ${h * 0.85} Z`} fill={C.auroraViolet} opacity={0.2} />
      {/* Etoiles */}
      <Circle cx={w * 0.2} cy={h * 0.16} r={1.8} fill="#FFFFFF" opacity={0.9} />
      <Circle cx={w * 0.52} cy={h * 0.1} r={1.4} fill="#FFFFFF" opacity={0.8} />
      <Circle cx={w * 0.86} cy={h * 0.5} r={1.8} fill="#FFFFFF" opacity={0.85} />
      <Circle cx={w * 0.68} cy={h * 0.2} r={1.2} fill="#FFFFFF" opacity={0.7} />
    </Svg>
  );
}

// Statue de chevalier gelee : socle, silhouette a l'epee, bloc de glace.
function FrozenStatue({ x, baseY, s, flip }) {
  const d = flip ? -1 : 1;
  return (
    <G>
      {/* Socle de pierre */}
      <Rect x={x - s * 0.3} y={baseY - s * 0.14} width={s * 0.6} height={s * 0.14} rx={3} fill={C.stoneDark} />
      <Rect x={x - s * 0.22} y={baseY - s * 0.2} width={s * 0.44} height={s * 0.07} rx={2} fill={C.stone} />
      {/* Silhouette du chevalier (pierre bleutee) */}
      <Rect x={x - s * 0.1} y={baseY - s * 0.62} width={s * 0.2} height={s * 0.42} rx={4} fill={C.iceShade} />
      <Circle cx={x} cy={baseY - s * 0.68} r={s * 0.09} fill={C.iceShade} />
      {/* Epee levee */}
      <Line x1={x + d * s * 0.16} y1={baseY - s * 0.5} x2={x + d * s * 0.3} y2={baseY - s * 0.92} stroke={C.iceDark} strokeWidth={s * 0.05} />
      {/* Bloc de glace translucide qui l'emprisonne */}
      <Polygon points={`${x - s * 0.26},${baseY - s * 0.2} ${x - s * 0.2},${baseY - s * 0.88} ${x + s * 0.14},${baseY - s * 0.98} ${x + s * 0.34},${baseY - s * 0.7} ${x + s * 0.28},${baseY - s * 0.2}`} fill={C.iceGlass} />
      <Polygon points={`${x + s * 0.14},${baseY - s * 0.98} ${x + s * 0.34},${baseY - s * 0.7} ${x + s * 0.28},${baseY - s * 0.2} ${x + s * 0.14},${baseY - s * 0.2}`} fill={C.iceDark} opacity={0.3} />
      {/* Reflet */}
      <Line x1={x - s * 0.16} y1={baseY - s * 0.78} x2={x - s * 0.1} y2={baseY - s * 0.4} stroke={C.iceLight} strokeWidth={2} opacity={0.8} />
      {/* Neige au pied */}
      <Ellipse cx={x} cy={baseY} rx={s * 0.36} ry={s * 0.05} fill={C.iceLight} opacity={0.85} />
    </G>
  );
}

function FrozenStatues({ w, h }) {
  return (
    <Svg width={w} height={h}>
      <FrozenStatue x={w * 0.22} baseY={h} s={h * 0.9} flip={false} />
      <FrozenStatue x={w * 0.72} baseY={h * 0.98} s={h * 0.76} flip />
    </Svg>
  );
}

// Grosse scene SVG statique (19 set-pieces) : memoisee pour ne se rendre qu'une
// fois (ses apparitions/derives sont pilotees par des SharedValues).
export default React.memo(DecorEvents);
