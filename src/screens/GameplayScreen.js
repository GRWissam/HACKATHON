import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, Text, Dimensions, Pressable } from 'react-native';
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withTiming,
  withSequence,
  withSpring,
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';

import useRhythmEngine from '../hooks/useRhythmEngine';
import {
  LEVEL_ONE_BEATMAP,
  APPROACH_MS,
  HIT_WINDOW_MS,
  SLIDE_EXTRA_MS,
  SLIDE_LATE_MS,
  LEVEL_END_MS,
} from '../data/levelOneBeatmap';

// Paliers de construction du monde a chaque slide "haut".
const BUILD_TARGETS = [0.2, 0.42, 0.58, 0.72, 0.86, 1];
import { PALETTE } from '../theme/colors';
import { themeForPhase, noteColor } from '../theme/themes';
import ParallaxBackground, { GROUND_RATIO } from '../components/ParallaxBackground';
import DecorEvents, { useDecorRig } from '../components/DecorEvents';
import Knight from '../components/Knight';
import Dragon from '../components/Dragon';
import BiomeEnemy from '../components/BiomeEnemy';
import FlashEffect from '../components/FlashEffect';
import OsuHitObject from '../components/OsuHitObject';
import OsuSlider from '../components/OsuSlider';
import HitBurst from '../components/HitBurst';
import ComboMeter from '../components/ComboMeter';
import LevelProgress from '../components/LevelProgress';
import FlyingLife from '../components/FlyingLife';
import { Particles, ShockWave, SlashWave } from '../components/Particles';

const { width: W, height: H } = Dimensions.get('window');
const GROUND_Y = H * GROUND_RATIO;

const KNIGHT_W = W * 0.28;
const KNIGHT_H = (KNIGHT_W * 240) / 170;
const KNIGHT_LEFT = W * 0.08;
const KNIGHT_TOP = GROUND_Y - KNIGHT_H + 12;
const KNIGHT_CHEST = { x: KNIGHT_LEFT + KNIGHT_W * 0.66, y: KNIGHT_TOP + KNIGHT_H * 0.44 };

const PF = { x0: W * 0.22, x1: W * 0.94, y0: H * 0.14, y1: H * 0.6 };
const sx = (n) => PF.x0 + n.nx * (PF.x1 - PF.x0);
const sy = (n) => PF.y0 + n.ny * (PF.y1 - PF.y0);

// Visee obligatoire : le tap doit toucher le bouton de la note courante
// (rayon visuel 34 / 54 pour les doubles). Petite ZONE DE TOLERANCE en plus
// autour de la note pour rendre la visee plus agreable sans etre laxiste.
const TAP_HIT_R = 82;
const DOUBLE_HIT_R = 108;
const noteHitTest = (note, x, y) => {
  if (note.type === 'slide') return true; // geste directionnel : pas de visee
  const r = note.type === 'double_tap' ? DOUBLE_HIT_R : TAP_HIT_R;
  return Math.hypot(sx(note) - x, sy(note) - y) <= r;
};

const SCROLL_SPEED = 0.1;

// Faune ambiante par phase (biome) : couleur des oiseaux / insectes + densite.
const FLY_COLORS = {
  1: { bird: PALETTE.silhouetteShade, bug: PALETTE.goldSoft, birds: 3, bugs: 2 },
  2: { bird: '#243D22', bug: '#BFE08A', birds: 4, bugs: 3 }, // foret : oiseaux sombres + lucioles
  3: { bird: '#4A160C', bug: PALETTE.dragonFireCore, birds: 2, bugs: 3 }, // magma : braises volantes
  4: { bird: PALETTE.knightFur, bug: '#CDE9FF', birds: 4, bugs: 1 }, // glace : oiseaux blancs
  5: { bird: PALETTE.silhouetteShade, bug: PALETTE.gold, birds: 2, bugs: 1 },
};

// Slides intermediaires -> set-piece de decor + mouvement du chevalier.
// Les slides gauche/droite declenchent un DASH : le chevalier fonce sur
// l'ennemi, le frappe au contact et revient a sa place.
const DECOR_ACTIONS = {
  decor_pines: { key: 'pines', move: 'jump' },
  decor_ruins: { key: 'ruins', move: 'dashstrike' },
  decor_crystals: { key: 'crystals', move: 'dashstrike' },
  decor_crystal_tunnel: { key: 'crystalTunnel', move: 'duck' },
  decor_obsidian: { key: 'obsidian', move: 'guard' },
  decor_lava_bridge: { key: 'lavaBridge', move: 'dashstrike' },
  decor_crevasse: { key: 'crevasse', move: 'duck' },
  decor_ice_spikes: { key: 'iceSpikes', move: 'jump' },
  decor_ice_castle: { key: 'iceCastle', move: 'dashstrike' },
  decor_ice_platform: { key: 'icePlatform', move: 'jump' },
  // Nouvelles pieces (ex-doubles convertis en slides-decor)
  decor_lanterns: { key: 'lanterns', move: 'dashstrike' },
  decor_windmill: { key: 'windmill', move: 'dashstrike' },
  decor_crystal_arch: { key: 'crystalArch', move: 'jump' },
  decor_geode: { key: 'geode', move: 'dashstrike' },
  decor_lava_falls: { key: 'lavaFalls', move: 'dashstrike' },
  decor_ember_vents: { key: 'emberVents', move: 'jump' },
  decor_magma_spires: { key: 'magmaSpires', move: 'dashstrike' },
  decor_aurora: { key: 'aurora', move: 'jump' },
  decor_frozen_statues: { key: 'frozenStatues', move: 'duck' },
};

export default function GameplayScreen({ onVictory, onExit }) {
  const [combo, setCombo] = useState(0);
  const [phaseId, setPhaseId] = useState(1);
  const [theme, setTheme] = useState(themeForPhase(1));
  const [gameOver, setGameOver] = useState(false);
  const [enemy, setEnemy] = useState(null);
  const [activeNotes, setActiveNotes] = useState([]);
  const [bursts, setBursts] = useState([]);
  const [slashes, setSlashes] = useState([]);
  // Pressions validees sur les notes doubles (id -> 1) : fait retrecir le cercle.
  const [dtSteps, setDtSteps] = useState({});
  const startedRef = useRef(false);
  const resolvedRef = useRef(new Set());
  const activeIdsRef = useRef('');
  const buildStepRef = useRef(0);
  const burstIdRef = useRef(0);
  const slashIdRef = useRef(0);
  // Le moteur fige ses callbacks a la 1re render (closures dans registerTap) :
  // on passe par des refs pour toujours executer la version fraiche
  // (theme et enemy a jour).
  const onHitRef = useRef(null);
  const onMissRef = useRef(null);
  const enterPhaseRef = useRef(null);

  const kSwing = useSharedValue(0);
  const kShield = useSharedValue(0);
  const knightRig = useMemo(() => ({ swing: kSwing, shield: kShield }), []);
  const dFlap = useSharedValue(0);
  const dMouth = useSharedValue(0);
  const dragonRig = useMemo(() => ({ flap: dFlap, mouth: dMouth }), []);

  const knightX = useSharedValue(0);
  const knightY = useSharedValue(0);
  const knightRoll = useSharedValue(0);
  const knightReveal = useSharedValue(0); // le heros apparait au 2e slide
  const boost = useSharedValue(0);
  const build = useSharedValue(0);
  const dayNight = useSharedValue(0.15);
  const enemyIn = useSharedValue(0);
  const enemyHit = useSharedValue(0); // recul de l'ennemi quand un coup le touche
  const phaseFlash = useSharedValue(0);
  const fadeWhite = useSharedValue(0);
  const finalStreak = useSharedValue(0);

  const decorRig = useDecorRig();

  const engine = useRhythmEngine({
    beatmap: LEVEL_ONE_BEATMAP,
    onNoteResult: (n) => onHitRef.current && onHitRef.current(n),
    onMiss: (n) => onMissRef.current && onMissRef.current(n),
    onGameOver: () => setGameOver(true),
    onVictory: () => onVictory && onVictory(),
    onPhaseChange: (p) => enterPhaseRef.current && enterPhaseRef.current(p),
    onFade: () => {
      fadeWhite.value = withTiming(1, { duration: 1800 });
    },
    onComboChange: (c) => setCombo(c),
    // Ne touche qu'au setter (stable) : pas besoin de passer par une ref.
    onDoubleStep: (n, c) => setDtSteps((m) => ({ ...m, [n.id]: c })),
    hitTest: noteHitTest,
  });

  const { songTime, shake, flash, shockwave, status, start, restart, registerTap, registerSlide } = engine;

  const scroll = useDerivedValue(() => songTime.value * SCROLL_SPEED + boost.value);

  useEffect(() => {
    dFlap.value = withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) });
    const iv = setInterval(() => {
      dFlap.value = withSequence(withTiming(0, { duration: 700 }), withTiming(1, { duration: 700 }));
    }, 1400);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (status === 'ready' && !startedRef.current) {
      startedRef.current = true;
      start();
    }
  }, [status, start]);

  // La prise ne contient que des tap/double-tap : on revele le heros et on batit
  // le monde automatiquement au lancement (et a chaque relance).
  useEffect(() => {
    if (status !== 'playing') return;
    knightReveal.value = withDelay(
      300,
      withTiming(1, { duration: 620, easing: Easing.out(Easing.back(1.4)) })
    );
    build.value = withTiming(1, { duration: 7000, easing: Easing.out(Easing.cubic) });
  }, [status]);

  useEffect(() => {
    let raf;
    const loop = () => {
      const t = songTime.value;
      const active = [];
      LEVEL_ONE_BEATMAP.forEach((n) => {
        if (resolvedRef.current.has(n.id)) return;
        if (n.type === 'slide') {
          // Slides-decor BONUS : apparaissent 0,3s plus tot et restent visibles
          // (donc faisables) toute la fenetre, meme apres le beat.
          if (t >= n.timeMs - APPROACH_MS - SLIDE_EXTRA_MS && t <= n.timeMs + SLIDE_LATE_MS) {
            active.push(n);
          }
        } else if (t >= n.timeMs - APPROACH_MS && t <= n.timeMs + HIT_WINDOW_MS + 140) {
          active.push(n);
        }
      });
      const ids = active.map((n) => n.id).join(',');
      if (ids !== activeIdsRef.current) {
        activeIdsRef.current = ids;
        setActiveNotes(active);
      }
      raf = setTimeout(loop, 33);
    };
    loop();
    return () => clearTimeout(raf);
  }, [songTime]);

  const enterPhase = (p) => {
    setPhaseId(p.id);
    const th = themeForPhase(p.id);
    setTheme(th);
    dayNight.value = withTiming(th.dayNight, { duration: 1200 });
    phaseFlash.value = 0;
    phaseFlash.value = withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 900 }));
    if (th.enemy !== enemy) {
      setEnemy(th.enemy);
      if (th.enemy) {
        enemyIn.value = 0;
        enemyIn.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) });
      } else {
        enemyIn.value = withTiming(0, { duration: 400 });
      }
    }
  };

  const addBurst = (x, y, color) => {
    const id = `b${burstIdRef.current++}`;
    setBursts((prev) => [...prev, { id, x, y, color }]);
    setTimeout(() => setBursts((prev) => prev.filter((b) => b.id !== id)), 500);
  };

  // Coup d'epee : un croissant d'energie vole du chevalier vers l'ennemi,
  // eclate a l'impact et fait reculer l'ennemi.
  const fireSlash = (color) => {
    const layout = getEnemyLayout(enemy);
    const from = { x: KNIGHT_CHEST.x + 16, y: KNIGHT_CHEST.y - 8 };
    const to = layout ? { x: layout.cx, y: layout.cy } : { x: W + 60, y: KNIGHT_CHEST.y - 30 };
    const id = `s${slashIdRef.current++}`;
    setSlashes((prev) => [...prev, { id, from, to, color }]);
    setTimeout(() => setSlashes((prev) => prev.filter((s) => s.id !== id)), 450);
    if (layout) {
      setTimeout(() => addBurst(to.x, to.y, color), 160);
      enemyHit.value = 0;
      enemyHit.value = withDelay(
        150,
        withSequence(withTiming(1, { duration: 60 }), withTiming(0, { duration: 200 }))
      );
    }
  };

  const bumpBuild = () => {
    buildStepRef.current = Math.min(BUILD_TARGETS.length, buildStepRef.current + 1);
    // Le monde se batit deja tout seul au lancement (build -> 1 sur 7s). Un
    // slide-decor ne fait qu'ACCELERER la construction vers l'etat complet : il
    // ne doit JAMAIS rabaisser le decor (sinon chateau/montagnes disparaissent
    // des qu'on joue au lieu de laisser tourner).
    build.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) });
  };
  const revealHero = () => {
    knightReveal.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.back(1.4)) });
  };

  // Fait jaillir une set-piece de decor (elle derivera ensuite avec le scroll).
  const fireDecor = (key) => {
    const r = decorRig[key];
    if (!r) return;
    r.born.value = scroll.value;
    r.pop.value = withSpring(1, { damping: 13, stiffness: 60 });
  };

  const moveKnight = (move, color) => {
    if (move === 'jump') jump();
    else if (move === 'duck') duck();
    else if (move === 'guard') guard();
    else if (move === 'dashstrike') dashToEnemy(color);
    else roll();
  };

  // Dash : le chevalier fonce jusqu'a l'ennemi, frappe au contact
  // (coup d'epee + burst + recul de l'ennemi), puis revient a sa place.
  const dashToEnemy = (color) => {
    const layout = getEnemyLayout(enemy);
    const targetX = layout ? Math.max(60, layout.cx - KNIGHT_CHEST.x - 50) : W * 0.35;
    knightX.value = withSequence(
      withTiming(targetX, { duration: 220, easing: Easing.in(Easing.cubic) }),
      withDelay(140, withTiming(0, { duration: 300, easing: Easing.out(Easing.quad) }))
    );
    kSwing.value = withDelay(190, withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 200 })));
    boost.value = withTiming(boost.value + 16, { duration: 220 });
    if (layout) {
      setTimeout(() => {
        addBurst(layout.cx, layout.cy, color || PALETTE.white);
        enemyHit.value = 0;
        enemyHit.value = withSequence(withTiming(1, { duration: 60 }), withTiming(0, { duration: 220 }));
      }, 250);
    }
  };

  const onHit = (n) => {
    resolvedRef.current.add(n.id);
    const col = noteColor(n.type, theme);

    // Slide intermediaire : la set-piece jaillit + le chevalier esquive.
    const decorAction = DECOR_ACTIONS[n.visualEvent];
    if (decorAction) {
      fireDecor(decorAction.key);
      moveKnight(decorAction.move, col);
      addBurst(sx(n), sy(n), col);
      return;
    }

    switch (n.visualEvent) {
      case 'genesis':
      case 'bridge':
      case 'volcano':
      case 'ice':
      case 'arena':
        // Slide d'ouverture de phase : le monde se batit d'un cran.
        // Gauche/droite = dash sur le nouvel ennemi qui arrive.
        bumpBuild();
        moveKnight(n.dir === 'up' ? 'jump' : n.dir === 'down' ? 'duck' : 'dashstrike', col);
        addBurst(sx(n), sy(n), col);
        break;
      case 'build_path':
        // Premier slide : le chemin se hisse.
        bumpBuild();
        addBurst(sx(n), sy(n), col);
        break;
      case 'build_hero':
        // Deuxieme slide : le heros apparait.
        bumpBuild();
        revealHero();
        addBurst(sx(n), sy(n), col);
        break;
      case 'build':
        jump();
        bumpBuild();
        addBurst(sx(n), sy(n), col);
        break;
      case 'duck':
        duck();
        addBurst(sx(n), sy(n), col);
        break;
      case 'dash':
        roll();
        boost.value = withTiming(boost.value + 20, { duration: 200 });
        addBurst(sx(n), sy(n), col);
        break;
      case 'behead':
        bigDash();
        addBurst(sx(n), sy(n), col);
        break;
      case 'strike':
        slash();
        fireSlash(col);
        addBurst(sx(n), sy(n), col);
        break;
      case 'guard':
        guard();
        addBurst(sx(n), sy(n), col);
        break;
      case 'final_blow':
        finalBlow();
        addBurst(KNIGHT_CHEST.x, KNIGHT_CHEST.y, PALETTE.white);
        break;
      default:
        slash();
    }
  };

  // Refs mises a jour a chaque render : le moteur appelle toujours la
  // version fraiche (voir declaration des refs plus haut).
  onHitRef.current = onHit;
  enterPhaseRef.current = enterPhase;

  const onMissAnim = (n) => {
    if (n) resolvedRef.current.add(n.id);
    if (n && n.type === 'slide') {
      // Slide rate : chute dans le vide (puis on se rattrape).
      knightY.value = withSequence(withTiming(H * 0.5, { duration: 340, easing: Easing.in(Easing.quad) }), withTiming(0, { duration: 260 }));
      knightRoll.value = withSequence(withTiming(1, { duration: 340 }), withTiming(0, { duration: 0 }));
    } else {
      knightX.value = withSequence(withTiming(-12, { duration: 60 }), withTiming(0, { duration: 220 }));
    }
  };
  onMissRef.current = onMissAnim;

  const slash = () => {
    kSwing.value = withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 180 }));
  };
  const guard = () => {
    kShield.value = withSequence(withTiming(1, { duration: 100 }), withTiming(0, { duration: 260 }));
    shockwave.value = 0;
    shockwave.value = withSequence(withTiming(1, { duration: 200 }), withTiming(0, { duration: 180 }));
  };
  const jump = () => {
    knightY.value = withSequence(withTiming(-H * 0.1, { duration: 150, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 190, easing: Easing.in(Easing.quad) }));
  };
  const duck = () => {
    knightY.value = withSequence(withTiming(H * 0.03, { duration: 90 }), withTiming(0, { duration: 150 }));
    knightRoll.value = withSequence(withTiming(1, { duration: 260 }), withTiming(0, { duration: 0 }));
  };
  const roll = () => {
    knightRoll.value = withSequence(withTiming(1, { duration: 260, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 0 }));
  };
  const bigDash = () => {
    knightX.value = withSequence(withTiming(W * 0.35, { duration: 200, easing: Easing.out(Easing.cubic) }), withTiming(0, { duration: 260 }));
    kSwing.value = withSequence(withTiming(1, { duration: 100 }), withTiming(0, { duration: 220 }));
  };
  const finalBlow = () => {
    kSwing.value = withSequence(withTiming(1, { duration: 120 }), withDelay(180, withTiming(0, { duration: 260 })));
    knightX.value = withSequence(
      withDelay(120, withTiming(W * 0.7, { duration: 300, easing: Easing.in(Easing.cubic) })),
      withDelay(40, withTiming(0, { duration: 1 }))
    );
    finalStreak.value = 0;
    finalStreak.value = withDelay(140, withSequence(withTiming(1, { duration: 220 }), withTiming(0, { duration: 260 })));
    fadeWhite.value = withDelay(520, withTiming(1, { duration: 900 }));
  };

  const sceneStyle = useAnimatedStyle(() => {
    const s = shake.value;
    return { transform: [{ translateX: s * (Math.random() - 0.5) }, { translateY: s * (Math.random() - 0.5) }] };
  });
  const knightStyle = useAnimatedStyle(() => ({
    opacity: knightReveal.value,
    transform: [
      { translateX: knightX.value },
      { translateY: knightY.value + (1 - knightReveal.value) * -80 },
      { scale: 0.7 + knightReveal.value * 0.3 },
      { rotate: `${knightRoll.value * 360}deg` },
    ],
  }));
  const enemyStyle = useAnimatedStyle(() => ({
    opacity: enemyIn.value,
    // Entree par la droite + recul quand un coup le touche.
    transform: [{ translateX: (1 - enemyIn.value) * W * 0.4 + enemyHit.value * 16 }],
  }));
  const tintStyle = useAnimatedStyle(() => ({ opacity: 1 }));
  const flashStyle = useAnimatedStyle(() => ({ opacity: phaseFlash.value }));
  const whiteStyle = useAnimatedStyle(() => ({ opacity: fadeWhite.value }));
  const streakStyle = useAnimatedStyle(() => ({ opacity: finalStreak.value, transform: [{ translateX: streakX(finalStreak.value) }] }));

  const running = status === 'playing';

  const tap = Gesture.Tap()
    .maxDuration(100000)
    .maxDistance(9999)
    .onBegin((e) => {
      'worklet';
      runOnJS(registerTap)(e.x, e.y);
    });
  const pan = Gesture.Pan()
    .minDistance(24)
    .onEnd((e) => {
      'worklet';
      const ax = Math.abs(e.translationX);
      const ay = Math.abs(e.translationY);
      if (Math.max(ax, ay) < 30) return;
      let dir;
      if (ax > ay) dir = e.translationX > 0 ? 'right' : 'left';
      else dir = e.translationY > 0 ? 'down' : 'up';
      runOnJS(registerSlide)(dir);
    });
  const gesture = Gesture.Simultaneous(tap, pan);

  const handleRetry = () => {
    setGameOver(false);
    setCombo(0);
    setActiveNotes([]);
    setBursts([]);
    setSlashes([]);
    setDtSteps({});
    setEnemy(null);
    setPhaseId(1);
    setTheme(themeForPhase(1));
    resolvedRef.current = new Set();
    activeIdsRef.current = '';
    buildStepRef.current = 0;
    boost.value = 0;
    build.value = 0;
    dayNight.value = 0.15;
    enemyIn.value = 0;
    enemyHit.value = 0;
    fadeWhite.value = 0;
    knightX.value = 0;
    knightY.value = 0;
    knightRoll.value = 0;
    knightReveal.value = 0;
    Object.values(decorRig).forEach((r) => {
      r.pop.value = 0;
      r.born.value = 0;
    });
    restart();
  };

  const enemyLayout = useMemo(() => getEnemyLayout(enemy), [enemy]);

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, sceneStyle]}>
        <ParallaxBackground width={W} height={H} dayNight={dayNight} scroll={scroll} build={build} />
        {/* Faune ambiante : oiseaux + insectes selon le biome */}
        <FlyingLife
          width={W}
          height={H}
          birdColor={FLY_COLORS[phaseId].bird}
          bugColor={FLY_COLORS[phaseId].bug}
          birds={FLY_COLORS[phaseId].birds}
          bugs={FLY_COLORS[phaseId].bugs}
        />
        {/* Set-pieces construites par les slides */}
        <DecorEvents width={W} height={H} scroll={scroll} rig={decorRig} />
        {/* Teinte du biome */}
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.tint }, tintStyle]} pointerEvents="none" />
        <Particles width={W} height={H} count={10} />

        {/* Ennemi du biome */}
        {enemy && enemyLayout && (
          <Animated.View style={[{ position: 'absolute', left: enemyLayout.left, top: enemyLayout.top }, enemyStyle]}>
            {enemy === 'dragon' ? (
              <Dragon width={enemyLayout.width} rig={dragonRig} />
            ) : (
              <BiomeEnemy variant={enemy} width={enemyLayout.width} />
            )}
          </Animated.View>
        )}

        <ShockWave shockwave={shockwave} x={KNIGHT_CHEST.x + 30} y={KNIGHT_CHEST.y} size={220} />

        <Animated.View style={[{ position: 'absolute', left: KNIGHT_LEFT, top: KNIGHT_TOP }, knightStyle]}>
          <Knight width={KNIGHT_W} rig={knightRig} running={running} />
        </Animated.View>

        {/* Croissants d'energie qui volent vers l'ennemi */}
        {slashes.map((s) => (
          <SlashWave key={s.id} from={s.from} to={s.to} color={s.color} />
        ))}

        <FlashEffect flash={flash} size={120} style={{ left: KNIGHT_CHEST.x - 30, top: KNIGHT_CHEST.y - 70 }} />
        <Animated.View style={[styles.streak, streakStyle]} pointerEvents="none" />
      </Animated.View>

      {/* Input plein ecran + couche OSU */}
      <GestureDetector gesture={gesture}>
        <Animated.View style={StyleSheet.absoluteFill}>
          {activeNotes.map((n) =>
            n.type === 'slide' ? (
              <OsuSlider key={n.id} note={n} songTime={songTime} x={sx(n)} y={sy(n)} color={noteColor(n.type, theme)} />
            ) : (
              <OsuHitObject key={n.id} note={n} songTime={songTime} x={sx(n)} y={sy(n)} color={noteColor(n.type, theme)} presses={dtSteps[n.id] || 0} />
            )
          )}
          {bursts.map((b) => (
            <HitBurst key={b.id} x={b.x} y={b.y} color={b.color} />
          ))}
          <View style={styles.inputHint} pointerEvents="none">
            <Text style={styles.inputHintText}>{hintForPhase(phaseId)}</Text>
          </View>
        </Animated.View>
      </GestureDetector>

      {/* Flash de transition de biome */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.flash }, flashStyle]} pointerEvents="none" />

      <View style={styles.hud} pointerEvents="none">
        <View style={styles.hudRow}>
          <Text style={[styles.phase, { color: theme.accent }]}>{theme.name.toUpperCase()}</Text>
        </View>
      </View>

      {/* Progression du niveau (haut-centre) */}
      <LevelProgress songTime={songTime} total={LEVEL_END_MS} accent={theme.accent} top={44} />

      {/* Compteur de combo stylise (bas-centre) */}
      <ComboMeter combo={combo} accent={theme.accent} />

      {/* Estocade : fondu au BLANC */}
      <Animated.View style={[styles.white, whiteStyle]} pointerEvents="none" />

      {gameOver && (
        <View style={styles.overlay}>
          <Text style={styles.deadTitle}>L'HISTOIRE S'ETEINT</Text>
          <Text style={styles.deadSub}>Le chevalier est tombe. Reessayez.</Text>
          <Pressable style={styles.retryBtn} onPress={handleRetry}>
            <Text style={styles.retryText}>REESSAYER</Text>
          </Pressable>
          <Pressable style={styles.menuBtn} onPress={() => onExit && onExit()}>
            <Text style={styles.menuText}>Quitter</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

// Position de chaque ennemi + son point d'impact (cx/cy) pour les projectiles.
function getEnemyLayout(enemy) {
  if (enemy === 'darkknight') {
    const width = W * 0.34;
    const h = (width * 260) / 200;
    const left = W * 0.56;
    const top = GROUND_Y - h + 14;
    return { width, left, top, cx: left + width * 0.48, cy: top + h * 0.45 };
  }
  if (enemy === 'wolf') {
    const width = W * 0.6;
    const h = (width * 220) / 320;
    const left = W * 0.42;
    const top = GROUND_Y - h + 20;
    return { width, left, top, cx: left + width * 0.42, cy: top + h * 0.55 };
  }
  if (enemy === 'colossus') {
    const width = W * 0.95;
    const h = (width * 460) / 340;
    const left = W * 0.2;
    const top = GROUND_Y - h + 30;
    return { width, left, top, cx: left + width * 0.5, cy: top + h * 0.5 };
  }
  if (enemy === 'icegolem') {
    const width = W * 0.55;
    const h = width; // viewBox carre 300x300
    const left = W * 0.44;
    const top = GROUND_Y - h + 24;
    return { width, left, top, cx: left + width * 0.5, cy: top + h * 0.55 };
  }
  if (enemy === 'dragon') {
    const width = W * 0.62;
    const h = (width * 300) / 320;
    const left = W * 0.44;
    const top = GROUND_Y - h + 44;
    return { width, left, top, cx: left + width * 0.45, cy: top + h * 0.5 };
  }
  return null;
}

function hintForPhase(id) {
  if (id === 1) return 'GLISSEZ : 1) LE CHEMIN  2) LE HEROS — PUIS BATISSEZ';
  if (id === 2) return 'GLISSEZ / DOUBLE-TAP (EGIDE) / TAPEZ';
  if (id === 3) return 'TAP / DOUBLE-TAP TRES VITE — GLISSEZ POUR SAUTER';
  if (id === 4) return 'GLISSEZ (BAS/HAUT) & DOUBLE-TAP — ENDURANCE';
  return 'PAS D\'ERREUR — ESTOCADE FINALE';
}

function streakX(v) {
  'worklet';
  return -W + v * W * 2;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  inputHint: {
    position: 'absolute',
    bottom: 22,
    left: 20,
    right: 20,
    height: 44,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: PALETTE.inputZoneBorder,
    backgroundColor: PALETTE.inputZone,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputHintText: { color: PALETTE.goldSoft, fontSize: 11.5, letterSpacing: 1.2, fontWeight: '700', textAlign: 'center' },
  hud: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 44, paddingHorizontal: 20 },
  hudRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  phase: { fontSize: 13, fontWeight: '800', letterSpacing: 1.5, opacity: 0.95 },
  streak: { position: 'absolute', top: KNIGHT_CHEST.y - 8, left: 0, width: W, height: 16, backgroundColor: PALETTE.white, borderRadius: 8 },
  white: { ...StyleSheet.absoluteFillObject, backgroundColor: '#FFFFFF' },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(12, 6, 18, 0.86)', alignItems: 'center', justifyContent: 'center' },
  deadTitle: { color: PALETTE.danger, fontSize: 30, fontWeight: '900', letterSpacing: 2 },
  deadSub: { color: PALETTE.goldSoft, fontSize: 14, marginTop: 10, marginBottom: 40 },
  retryBtn: { backgroundColor: PALETTE.gold, paddingVertical: 16, paddingHorizontal: 54, borderRadius: 30 },
  retryText: { color: PALETTE.ink, fontSize: 18, fontWeight: '900', letterSpacing: 2 },
  menuBtn: { marginTop: 18, padding: 12 },
  menuText: { color: PALETTE.white, fontSize: 14, opacity: 0.7, letterSpacing: 1 },
});
