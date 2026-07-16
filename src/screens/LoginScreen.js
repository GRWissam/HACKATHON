import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, Pressable, Dimensions, KeyboardAvoidingView, Platform } from 'react-native';

import BookBackdrop from '../components/BookBackdrop';
import { PALETTE } from '../theme/colors';
import { setPseudo } from '../data/communityStore';

const { width: W, height: H } = Dimensions.get('window');

/**
 * Login fictif (demo) : on demande juste un pseudo au lancement.
 * Il signe les niveaux publies dans la partie communaute.
 */
export default function LoginScreen({ onDone }) {
  const [name, setName] = useState('');

  const validate = () => {
    setPseudo(name);
    onDone && onDone();
  };

  return (
    <View style={styles.root}>
      <BookBackdrop width={W} height={H} open />

      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text style={styles.kicker}>BIENVENUE, AVENTURIER</Text>
        <Text style={styles.title}>QUEL EST TON NOM ?</Text>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Ton pseudo…"
          placeholderTextColor="rgba(255,255,255,0.35)"
          maxLength={16}
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={validate}
        />

        <Pressable
          style={({ pressed }) => [styles.btn, !name.trim() && styles.btnDisabled, pressed && { transform: [{ scale: 0.97 }] }]}
          disabled={!name.trim()}
          onPress={validate}
        >
          <Text style={styles.btnText}>ENTRER DANS LA LEGENDE</Text>
        </Pressable>

        <Pressable onPress={validate} hitSlop={10}>
          <Text style={styles.skip}>Continuer en tant que Chevalier anonyme</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: PALETTE.skyNightTop },
  content: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 32, paddingBottom: H * 0.08 },
  kicker: { color: PALETTE.goldSoft, fontSize: 12, letterSpacing: 4, fontWeight: '700', marginBottom: 6 },
  title: { color: PALETTE.white, fontSize: 26, fontWeight: '900', letterSpacing: 2, marginBottom: 26, textAlign: 'center' },
  input: {
    width: '100%',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: PALETTE.inputZoneBorder,
    backgroundColor: 'rgba(26,16,36,0.65)',
    color: PALETTE.white,
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'center',
    marginBottom: 18,
  },
  btn: { width: '100%', paddingVertical: 16, borderRadius: 28, alignItems: 'center', backgroundColor: PALETTE.gold },
  btnDisabled: { opacity: 0.4 },
  btnText: { color: PALETTE.ink, fontSize: 15, fontWeight: '900', letterSpacing: 2 },
  skip: { color: PALETTE.white, opacity: 0.5, fontSize: 12, marginTop: 18, textDecorationLine: 'underline' },
});
