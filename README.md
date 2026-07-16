# HISTORIZ — « Raconte-moi une histoire »

Prototype (MVP) d'un **rhythm-platformer narratif** en flat design 2D.
Un chevalier affronte un dragon dans un décor « Crépuscule d'or » qui se construit
au rythme de la musique. **Précision absolue exigée (Die & Retry)** : une seule
erreur de timing = mort instantanée et reset.

> Sans dialogue : l'histoire se raconte par la performance rythmique du joueur.

---

## Stack technique

- **React Native + Expo SDK 54** (testable sur téléphone via **Expo Go**)
- `expo-av` — lecture audio + fade-out
- `react-native-reanimated` (v4) + `react-native-worklets` — animations sur le thread UI
- `react-native-gesture-handler` — détection gestuelle fluide (non bloquante)
- `react-native-svg` — assets vectoriels (Chevalier, Dragon, décor, FX)

## Installation & lancement

```bash
npm install
npx expo start
```

Puis, sur le téléphone :

1. Installer **Expo Go** (compatible **SDK 54**).
2. Scanner le QR code affiché dans le terminal.

> La piste audio `[electromedieval] EXALTED BARD BUFF` est déjà incluse dans
> `assets/audio/exalted_bard_buff.mp3`.

---

## Les 3 inputs de combat

| Input          | Geste                              | Rôle narratif                          | Radar / Hit-circle |
| -------------- | ---------------------------------- | -------------------------------------- | ------------------ |
| **Tap**        | 1 clic                             | Parade / coup d'épée                    | Jaune              |
| **Double-Tap** | 2 clics très rapides               | Combo éclair (repousser / esquiver)     | Bleu / éclair      |
| **Mash**       | Marteler >4,2 clics/s (~11 s)      | Survivre au clash du bouclier magique   | Rouge vif + vibre  |

## Moteur de rythme (`src/hooks/useRhythmEngine.js`)

- Horloge **monotone haute résolution** (`performance.now`) recalée
  périodiquement sur la position audio (anti-drift) — indispensable pour un
  timing fiable, la position `expo-av` étant trop granuleuse (~200 ms).
- **Hitbox temporelle : ± 150 ms** pour un « Perfect ».
- **Die & Retry** : input hors hitbox **ou** note ratée ⇒ `handleGameOver()`
  (musique coupée brutalement, reset au début).
- **Mash** : maintien d'un CPS minimum, sinon Game Over ; réussite ⇒ onde de choc.
- Expose des `SharedValue` Reanimated (`songTime`, `nextNoteTime`, `flash`,
  `shake`, `shockwave`, `dayNight`…) pilotant le rendu **sans bloquer l'UI**.

## Beatmap (`src/data/levelOneBeatmap.js`)

Timeline structurée en **5 phases** synchronisées sur la piste :

1. **L'Éveil** (0:00–0:17) — taps réguliers, un double-tap pour sauter le ravin.
2. **La Menace** (0:17–0:42) — cadence x2, séquence `tap, tap, double_tap` au bouclier.
3. **L'Affrontement** (0:42–1:12) — haute frénésie (`isDragonAttacking = true`).
4. **Le Clash** (1:12–1:23) — un unique `mash` de 11 s (bouclier magique).
5. **L'Estocade** (1:25) — silence, coup fatal, `fadeOut(3000)`, écran Victoire.

Chaque note : `{ id, timeMs, type, durationMs?, visualEvent, xN, yN }`.

## Architecture des écrans

| Écran | Fichier | Rôle |
| ----- | ------- | ---- |
| 01 Démarrage | `src/screens/StartScreen.js` | Titre HISTORIZ, duel au loin |
| 02 Menu | `src/screens/MenuScreen.js` | JOUER / OPTIONS / CRÉDITS |
| 03 Intro | `src/screens/LevelIntroScreen.js` | « Chapitre 1 : Le Chevalier et le Dragon » |
| 04 Gameplay | `src/screens/GameplayScreen.js` | Cœur du jeu (priorité absolue) |
| 05 Victoire | `src/screens/VictoryScreen.js` | Décor lumineux, dragon vaincu |

## Direction artistique

- Palette **« Crépuscule d'or »** (pêche, violet, orange, gris) — `src/theme/colors.js`.
- Assets 100 % **code / SVG** : `Knight` (armure, cape, fourrure, épée),
  `Dragon` (écailles, ailes, cornes, œil incandescent).
- **Cell-shading** (aplats sombres translucides), particules (poussière, lueurs).
- **Cycle jour → nuit** progressif sur toute la piste.
- Feedbacks : scintillement blanc géométrique sur l'épée (`FlashEffect`),
  décor qui avance (parallax) à chaque Perfect, tremblement + onde de choc au mash.

## Structure

```
src/
  data/levelOneBeatmap.js     # Beatmap + constantes de timing
  hooks/useRhythmEngine.js    # Moteur audio/rythme (Die & Retry)
  theme/colors.js             # Palette + utilitaires couleur
  components/
    Knight.js  Dragon.js      # Assets vectoriels
    ParallaxBackground.js     # Décor jour/nuit multi-couches
    ConcentricRadar.js        # Radar d'anticipation central
    HitCircle.js              # Cercles d'approche façon OSU!
    FlashEffect.js  Particles.js
    Backdrop.js               # Fond de scène des menus
  screens/                    # Les 5 écrans
```
