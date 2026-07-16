import React, { useCallback, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';

import StartScreen from './src/screens/StartScreen';
import LoginScreen from './src/screens/LoginScreen';
import MenuScreen from './src/screens/MenuScreen';
import LevelIntroScreen from './src/screens/LevelIntroScreen';
import GameplayScreen from './src/screens/GameplayScreen';
import VictoryScreen from './src/screens/VictoryScreen';
import BeatmapRecorder from './src/screens/BeatmapRecorder';
import CommunityScreen from './src/screens/CommunityScreen';
import MusicSelectScreen from './src/screens/MusicSelectScreen';
import LevelEditorScreen from './src/screens/LevelEditorScreen';
import CommunityPlayScreen from './src/screens/CommunityPlayScreen';

const SCREENS = {
  start: 'start',
  login: 'login',
  menu: 'menu',
  intro: 'intro',
  game: 'game',
  victory: 'victory',
  recorder: 'recorder',
  // Partie communaute
  community: 'community',
  musicSelect: 'musicSelect',
  editor: 'editor',
  communityPlay: 'communityPlay',
};

export default function App() {
  const [screen, setScreen] = useState(SCREENS.start);
  // Contexte de la partie communaute (creation / niveau en cours).
  const [draftMusicId, setDraftMusicId] = useState(null);
  const [playingLevel, setPlayingLevel] = useState(null);
  const go = useCallback((s) => setScreen(s), []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" hidden />
      {screen === SCREENS.start && (
        <StartScreen onStart={() => go(SCREENS.login)} onDev={() => go(SCREENS.recorder)} />
      )}
      {screen === SCREENS.login && <LoginScreen onDone={() => go(SCREENS.menu)} />}
      {screen === SCREENS.recorder && <BeatmapRecorder onExit={() => go(SCREENS.start)} />}
      {screen === SCREENS.menu && (
        <MenuScreen onPlay={() => go(SCREENS.intro)} onCommunity={() => go(SCREENS.community)} />
      )}
      {screen === SCREENS.intro && (
        <LevelIntroScreen onBegin={() => go(SCREENS.game)} onBack={() => go(SCREENS.menu)} />
      )}
      {screen === SCREENS.game && (
        // key force un remontage propre du moteur a chaque nouvelle partie.
        <GameplayScreen
          key={Date.now()}
          onVictory={() => go(SCREENS.victory)}
          onExit={() => go(SCREENS.menu)}
        />
      )}
      {screen === SCREENS.victory && (
        <VictoryScreen onReplay={() => go(SCREENS.game)} onMenu={() => go(SCREENS.menu)} />
      )}

      {/* ---- Communaute : hub -> (musique -> editeur) | jouer un niveau ---- */}
      {screen === SCREENS.community && (
        <CommunityScreen
          onBack={() => go(SCREENS.menu)}
          onCreate={() => go(SCREENS.musicSelect)}
          onPlayLevel={(lvl) => {
            setPlayingLevel(lvl);
            go(SCREENS.communityPlay);
          }}
        />
      )}
      {screen === SCREENS.musicSelect && (
        <MusicSelectScreen
          onBack={() => go(SCREENS.community)}
          onSelect={(id) => {
            setDraftMusicId(id);
            go(SCREENS.editor);
          }}
        />
      )}
      {screen === SCREENS.editor && (
        <LevelEditorScreen
          key={Date.now()}
          musicId={draftMusicId}
          onBack={() => go(SCREENS.community)}
          onPublished={() => go(SCREENS.community)}
        />
      )}
      {screen === SCREENS.communityPlay && playingLevel && (
        // key : remontage propre du moteur a chaque niveau lance.
        <CommunityPlayScreen
          key={`${playingLevel.id}_${Date.now()}`}
          level={playingLevel}
          onExit={() => go(SCREENS.community)}
        />
      )}
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#2A1B3D' },
});
