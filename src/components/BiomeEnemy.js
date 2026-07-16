import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, {
  Path,
  Polygon,
  Circle,
  Rect,
  Ellipse,
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  G,
} from 'react-native-svg';

/**
 * Antagonistes des biomes (silhouettes stylisees, code only) :
 *  - 'darkknight' : Le Chevalier Noir (duel d'ouverture, phase 1)
 *  - 'wolf'       : Le Loup de Magma (court en parallele, braises)
 *  - 'colossus'   : Le Colosse de Cristal (geant geometrique qui loom)
 *  - 'icegolem'   : Le Golem de Glace (blocs empiles, yeux gelés)
 */
function BiomeEnemy({ variant, width = 300 }) {
  if (variant === 'darkknight') return <DarkKnight width={width} />;
  if (variant === 'wolf') return <MagmaWolf width={width} />;
  if (variant === 'colossus') return <CrystalColossus width={width} />;
  if (variant === 'icegolem') return <IceGolem width={width} />;
  return null;
}

export default React.memo(BiomeEnemy);

// Golem de glace : blocs empiles, face gauche eclairee / droite ombree.
// Balancement lourd + respiration, bras gauche qui MENACE (leve/abat), poing
// droit qui cogne, yeux qui vacillent, halo de froid pulsant.
// ⚠️ Le transform ANIME doit etre sur un element SEPARE du scale statique
// (sur le meme element, l'un ecrase l'autre -> golem fige).
function IceGolem({ width }) {
  const S = width / 300;
  // Balancement lent (respiration/sway).
  const sway = useSharedValue(0);
  // Cycle de menace du bras gauche (leve puis abat), plus rapide.
  const smash = useSharedValue(0);
  useEffect(() => {
    sway.value = withRepeat(withTiming(1, { duration: 1700, easing: Easing.inOut(Easing.sin) }), -1, true);
    smash.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 340, easing: Easing.in(Easing.quad) }),
        withTiming(0, { duration: 900 })
      ),
      -1,
      false
    );
  }, []);

  const bob = useAnimatedStyle(() => ({
    transform: [
      { translateY: sway.value * 16 - 8 },
      { rotate: `${sway.value * 4 - 2}deg` },
      { scaleY: 1 + sway.value * 0.05 },
      { scaleX: 1 - sway.value * 0.03 },
    ],
  }));
  // Bras gauche : leve (menace) -> abat sur le heros.
  const armL = useAnimatedStyle(() => ({ transform: [{ rotate: `${-38 * smash.value + 6}deg` }] }));
  // Poing droit qui cogne en contretemps.
  const armR = useAnimatedStyle(() => ({ transform: [{ translateY: smash.value * 10 }, { rotate: `${smash.value * 8 - 4}deg` }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.4 + sway.value * 0.6, transform: [{ scaleX: 0.9 + sway.value * 0.2 }] }));
  const frost = useAnimatedStyle(() => ({ opacity: 0.25 + sway.value * 0.35, transform: [{ scale: 0.85 + sway.value * 0.3 }] }));

  return (
    <View style={{ width, height: 300 * S }}>
      <View style={{ width: 300, height: 300, transform: [{ scale: S }], transformOrigin: '0px 0px' }}>
        <Animated.View style={[{ width: 300, height: 300 }, bob]}>
          {/* Aura de froid pulsante derriere le golem */}
          <Animated.View style={[{ position: 'absolute', left: 40, top: 70 }, frost]} pointerEvents="none">
            <Svg width={220} height={220}>
              <Defs>
                <RadialGradient id="cold" cx="50%" cy="50%" r="50%">
                  <Stop offset="0" stopColor="#B7F2FF" stopOpacity="0.55" />
                  <Stop offset="1" stopColor="#B7F2FF" stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Circle cx={110} cy={110} r={110} fill="url(#cold)" />
            </Svg>
          </Animated.View>

          <Svg width={300} height={300} viewBox="0 0 300 300">
            {/* Jambes-blocs */}
            <Rect x="80" y="230" width="50" height="70" rx="8" fill="#6FBFDE" />
            <Rect x="180" y="230" width="50" height="70" rx="8" fill="#4E9CBF" />
            {/* Torse massif */}
            <Polygon points="60,230 75,110 235,110 250,230" fill="#AEE4F7" />
            <Polygon points="155,110 235,110 250,230 155,230" fill="#6FBFDE" />
            {/* Fissures gelees */}
            <Path d="M110 140 L130 165 L118 195 M180 130 L172 160 L190 185" stroke="#EAFAFF" strokeWidth="4" fill="none" opacity={0.8} />
            {/* Tete-bloc */}
            <Polygon points="115,105 122,58 188,58 195,105" fill="#EAFAFF" />
            <Polygon points="155,58 188,58 195,105 155,105" fill="#AEE4F7" />
            {/* Pics sur les epaules */}
            <Polygon points="70,112 82,78 96,112" fill="#EAFAFF" />
            <Polygon points="206,112 220,82 232,112" fill="#AEE4F7" />
          </Svg>

          {/* Bras droit : cogne en contretemps (pivote a l'epaule) */}
          <Animated.View style={[{ position: 'absolute', left: 222, top: 120, width: 70, height: 150, transformOrigin: '18px 14px' }, armR]}>
            <Svg width={70} height={150} viewBox="0 0 70 150">
              <Rect x="10" y="6" width="42" height="100" rx="10" fill="#4E9CBF" transform="rotate(-10 31 56)" />
              <Circle cx="40" cy="120" r="22" fill="#3E7FA0" />
            </Svg>
          </Animated.View>

          {/* Bras gauche leve vers le heros : leve puis abat (menace) */}
          <Animated.View style={[{ position: 'absolute', left: 14, top: 108, width: 90, height: 170, transformOrigin: '37px 15px' }, armL]}>
            <Svg width={90} height={170} viewBox="0 0 90 170">
              <Rect x="16" y="12" width="42" height="110" rx="10" fill="#8ED2EC" transform="rotate(14 37 67)" />
              <Circle cx="28" cy="138" r="24" fill="#AEE4F7" />
            </Svg>
          </Animated.View>

          {/* Yeux qui vacillent */}
          <Animated.View style={[{ position: 'absolute', left: 130, top: 72 }, glow]}>
            <Svg width={56} height={20} viewBox="0 0 56 20">
              <Rect x="4" y="6" width="16" height="7" rx="3" fill="#5FE8FF" />
              <Rect x="34" y="6" width="16" height="7" rx="3" fill="#5FE8FF" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

// Chevalier noir : miroir sombre du heros, tourne vers la GAUCHE (face a lui).
// Garde basse menacante, leger balancement d'attente + epee qui oscille.
function DarkKnight({ width }) {
  const S = width / 200;
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 950, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: t.value * 7 - 3.5 }] }));
  const arm = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.value * 9 - 4.5}deg` }] }));

  return (
    <View style={{ width, height: 260 * S }}>
      <View style={{ width: 200, height: 260, transform: [{ scale: S }], transformOrigin: '0px 0px' }}>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 200, height: 260 }, bob]}>
          <Svg width={200} height={260} viewBox="0 0 200 260">
            {/* Cape rouge sombre (derriere, vers la droite) */}
            <Path d="M110 74 C162 92 172 200 152 252 L102 252 C96 182 94 112 100 80 Z" fill="#4A1220" />
            <Path d="M122 84 C156 114 158 200 146 248 L120 248 Z" fill="#380D18" />
            {/* Jambes */}
            <Rect x="78" y="180" width="16" height="70" rx="6" fill="#242030" />
            <Rect x="102" y="180" width="16" height="70" rx="6" fill="#1A161F" />
            <Rect x="70" y="244" width="24" height="14" rx="4" fill="#12101A" />
            <Rect x="98" y="244" width="24" height="14" rx="4" fill="#12101A" />
            {/* Torse en armure sombre : face droite dans l'ombre */}
            <Path d="M70 100 C70 86 126 86 126 100 L130 172 C112 184 82 184 66 172 Z" fill="#2A2430" />
            <Path d="M98 90 L98 181 L127 173 L126 100 Z" fill="#1A161F" />
            <Circle cx="94" cy="136" r="9" fill="#7A1B10" />
            <Circle cx="91.5" cy="133.5" r="3" fill="#FF4D2E" opacity={0.8} />
            {/* Epaulieres */}
            <Ellipse cx="70" cy="98" rx="17" ry="12" fill="#3A3444" />
            <Ellipse cx="126" cy="98" rx="17" ry="12" fill="#242030" />
            {/* Casque cornu, fente rougeoyante */}
            <Rect x="80" y="50" width="38" height="36" rx="9" fill="#2A2430" />
            <Rect x="100" y="50" width="18" height="36" rx="9" fill="#1A161F" />
            <Rect x="76" y="64" width="32" height="8" rx="3" fill="#12101A" />
            <Circle cx="86" cy="68" r="2.6" fill="#FF4D2E" />
            <Circle cx="98" cy="68" r="2.6" fill="#FF4D2E" opacity={0.85} />
            <Polygon points="82,54 66,30 88,46" fill="#3A3444" />
            <Polygon points="116,54 132,30 110,46" fill="#242030" />
          </Svg>
          {/* Bras-epee tendu vers le heros (a gauche), lame basse */}
          <Animated.View style={[{ position: 'absolute', left: 6, top: 84, width: 72, height: 130, transformOrigin: '60px 22px' }, arm]}>
            <Svg width={72} height={130} viewBox="0 0 72 130">
              <Rect x="44" y="10" width="17" height="42" rx="8" fill="#2A2430" />
              <Rect x="34" y="44" width="30" height="9" rx="3" fill="#3A3444" />
              <Rect x="46" y="42" width="6" height="14" rx="3" fill="#12101A" />
              <Polygon points="41,56 53,56 49,124 45,124" fill="#9BA1AC" />
              <Polygon points="41,56 47,56 45,124" fill="#6E7480" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}

function MagmaWolf({ width }) {
  const S = width / 320;
  const run = useSharedValue(0);
  useEffect(() => {
    run.value = withRepeat(withTiming(1, { duration: 360, easing: Easing.linear }), -1, false);
  }, []);
  const TWO_PI = Math.PI * 2;
  const backLeg = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.sin(run.value * TWO_PI) * 34}deg` }] }));
  const frontLeg = useAnimatedStyle(() => ({ transform: [{ rotate: `${-Math.sin(run.value * TWO_PI) * 34}deg` }] }));
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.abs(Math.sin(run.value * TWO_PI)) * 5 }] }));

  return (
    <View style={{ width, height: 220 * S }}>
      <View style={{ width: 320, height: 220, transform: [{ scale: S }], transformOrigin: '0px 0px' }}>
        <Animated.View style={[{ position: 'absolute', left: 60, top: 150, width: 24, height: 70, transformOrigin: '12px 4px' }, backLeg]}>
          <Svg width={24} height={70} viewBox="0 0 24 70"><Path d="M6 0 L18 0 L14 60 L4 62 Z" fill="#7A1B10" /></Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 220, top: 150, width: 24, height: 70, transformOrigin: '12px 4px' }, frontLeg]}>
          <Svg width={24} height={70} viewBox="0 0 24 70"><Path d="M6 0 L18 0 L14 60 L4 62 Z" fill="#7A1B10" /></Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 320, height: 220 }, body]}>
          <Svg width={320} height={220} viewBox="0 0 320 220">
            <Defs>
              <LinearGradient id="wolf" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#3A0E08" />
                <Stop offset="1" stopColor="#1A0604" />
              </LinearGradient>
              <RadialGradient id="ember" cx="50%" cy="50%" r="50%">
                <Stop offset="0" stopColor="#FFD36E" />
                <Stop offset="1" stopColor="#FF4D1A" />
              </RadialGradient>
            </Defs>
            {/* Corps + tete de loup tournee vers la gauche */}
            <Path d="M40 170 C40 120 90 96 150 100 C180 60 220 70 232 96 L292 92 L262 120 C300 128 300 170 260 172 Z" fill="url(#wolf)" />
            <Polygon points="232,96 226,66 246,92" fill="#3A0E08" />
            <Polygon points="248,92 268,68 262,96" fill="#2A0A06" />
            {/* Fissures de magma */}
            <Path d="M70 150 L110 140 L150 156 M120 120 L160 128 M200 120 L240 132" stroke="url(#ember)" strokeWidth="4" fill="none" />
            <Circle cx="238" cy="98" r="6" fill="url(#ember)" />
            {/* Crete de feu */}
            <Polygon points="150,100 158,74 168,102" fill="#FF5A2A" opacity={0.9} />
            <Polygon points="176,96 186,68 196,98" fill="#FF7A3D" opacity={0.9} />
            <Polygon points="120,110 128,86 138,110" fill="#FF5A2A" opacity={0.8} />
          </Svg>
        </Animated.View>
      </View>
    </View>
  );
}

function CrystalColossus({ width }) {
  const S = width / 340;
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, []);
  const bob = useAnimatedStyle(() => ({ transform: [{ translateY: t.value * 8 - 4 }] }));
  const glow = useAnimatedStyle(() => ({ opacity: 0.4 + t.value * 0.5 }));

  return (
    <View style={{ width, height: 460 * S }}>
      {/* Scale statique separe du bob anime (meme piege que le golem) */}
      <View style={{ width: 340, height: 460, transform: [{ scale: S }], transformOrigin: '0px 0px' }}>
        <Animated.View style={[{ width: 340, height: 460 }, bob]}>
          <Svg width={340} height={460} viewBox="0 0 340 460">
          <Defs>
            <LinearGradient id="crys" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#6E4FB0" />
              <Stop offset="1" stopColor="#2A1B4A" />
            </LinearGradient>
          </Defs>
          {/* Jambes / socle */}
          <Polygon points="90,460 120,300 170,300 150,460" fill="#2A1B4A" />
          <Polygon points="250,460 220,300 270,300 230,460" fill="#2A1B4A" />
          {/* Torse cristallin facette */}
          <Polygon points="80,300 120,150 220,150 260,300" fill="url(#crys)" />
          <Polygon points="120,150 170,60 220,150" fill="#8A6FD0" />
          <Polygon points="120,150 170,240 80,300" fill="#4A357A" />
          <Polygon points="220,150 170,240 260,300" fill="#5A45A0" />
          {/* Bras leves barrant l'horizon */}
          <Polygon points="80,300 20,200 60,180 120,260" fill="#4A357A" />
          <Polygon points="260,300 320,200 280,180 220,260" fill="#4A357A" />
          {/* Tete + yeux */}
          <Polygon points="150,60 190,60 200,110 140,110" fill="#8A6FD0" />
        </Svg>
          <Animated.View style={[{ position: 'absolute', left: 148, top: 74 }, glow]}>
            <Svg width={48} height={24} viewBox="0 0 48 24">
              <Circle cx="12" cy="12" r="6" fill="#B0FFF0" />
              <Circle cx="36" cy="12" r="6" fill="#B0FFF0" />
            </Svg>
          </Animated.View>
        </Animated.View>
      </View>
    </View>
  );
}
