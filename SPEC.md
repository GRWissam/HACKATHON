# HISTORIZ — SPEC (mise à jour)

## Pitch

Un **rhythm-runner narratif d'anthologie** en flat design 2D détaillé. Pensé comme un
**recueil de contes interactif**, le jeu plonge le joueur dans des histoires courtes où
chaque univers **se construit et se métamorphose en rythme** avec la musique. Le gameplay
repose sur une chorégraphie gestuelle stricte (**Tap, Double-Tap, Glisser**) exigeant une
précision absolue : une action manquée ou hors-tempo brise le fil du récit et entraîne une
**mort instantanée avec retour immédiat** (*die & retry* pur, **une seule vie**). La mise en
scène raconte tout de manière viscérale, **sans un seul mot**.

Le prototype hackathon présente le **« Chapitre 1 : Le Petit Prince »** : l'épopée nerveuse
d'un chevalier qui **court sans fin à travers 5 biomes** et affronte une galerie d'ennemis
jusqu'au dragon final, sur un format intense d'environ **1 min 33**.

---

## 1. LE CONCEPT GLOBAL & L'ANGLE ORIGINAL

**La narration par la performance rythmique et chorégraphique.**

Là où les jeux narratifs interrompent l'action pour raconter, et où les jeux de rythme posent
des notes sur un fond statique, **HISTORIZ fusionne les deux** : on ne raconte pas *pendant*
qu'on joue, on raconte l'histoire **par le geste rythmique lui-même**.

Chaque action exacte matérialise la progression du héros et sa survie. Le chevalier **court
en continu** ; le joueur **tranche, pare et bâtit le monde** au tempo. Le décor s'érige en
temps réel (forêts, ruines, cristaux, volcans, glaciers…) et devient la **preuve visuelle de
l'exploit**. La précision rythmique **EST** la narration : chaque réussite prolonge la course,
chaque échec y met fin brutalement.

---

## 2. CORE LOOP & MÉCANIQUES DÉTAILLÉES

Boucle d'engagement **punitive**, rythmée par une partition à lire en direct sur une **unique
grande zone d'interaction** plein écran.

**La multi-gestuelle de combat / traversée — 3 actions distinctes :**

- **Le Tap — la Lame** : coup d'épée simple sur les temps forts (trancher projectiles & obstacles).
- **Le Double-Tap — l'Égide** : parade des coups lourds (deux frappes rapides pour valider le bouclier).
- **Le Glisser (Slide) — bâtir le monde** : les slides déclenchent les **set-pieces de décor**
  (le joueur construit littéralement chaque biome) et les **ouvertures de phase**.

**Densité dynamique :** la partition privilégie **les taps simples** (rythme vif) ; les doubles
sont **rares** (~1 note sur 6) pour un flux plus nerveux. Le tout début du niveau est allégé
pour une montée en puissance progressive.

**L'indicateur d'anticipation (façon osu!) :** un **cercle d'approche concentrique** se referme
sur chaque cible ; la **couleur** indique le geste attendu (teinte propre à chaque biome).
Placement anti-superposition garanti (deux notes ne se chevauchent jamais → zéro miss injuste).

**Le feedback « Perfect » :** épée qui émet un **scintillement blanc géométrique**, **pop** d'un
élément de décor, éclats de particules, **compteur de combo** stylisé et **barre de progression
en %** en haut d'écran.

**La sanction (Die & Retry pur) :**

- **Une seule vie** — la moindre note de combat ratée = **écran flash + arrêt de la musique + game over immédiat**.
- La validation est **basée sur l'ordre** de la partition avec une **courte fenêtre de tolérance
  de retard (~280 ms)** ; il faut aussi **toucher la bonne cible** (le mauvais geste = échec).
- Les **slides de décor sont bonus** : jouables tant qu'ils sont visibles (ils apparaissent un peu
  en avance) et **ne coûtent jamais la partie** s'ils sont manqués.
- **Redémarrage instantané** pour le « juste un dernier essai ».

**Les 5 biomes du Chapitre 1** (chacun avec son ambiance jour/nuit, sa palette et son ennemi) :

1. **La Genèse / Forêt Dorée** — duel d'ouverture contre le **chevalier noir**.
2. **La Forêt de Cristal** — le **colosse de cristal**.
3. **Le Mont Magma** — le **loup de magma**.
4. **Le Pont de Glace** — le **golem de glace** (animé : balancement, coups, aura de froid).
5. **L'Arène Finale / L'Enfer du Dragon** — l'**estocade finale** contre le dragon.

**Vie & ambiance :** parallaxe multi-couches, cycle jour/nuit par biome, **vie aérienne**
(oiseaux, insectes) adaptée au biome, poussières dorées, et un écran d'accueil en **livre
musical stylisé** (fermé au lancement, **qui s'ouvre à la saisie du pseudo**).

**Mode Communauté :**

- **Sélection de musique** (bibliothèque : *Theory of Everything 2*, *Exalted Bard Buff*).
- **Éditeur de niveau en timeline** : placement **manuel** des taps, double-taps et slides (avec
  direction), pose des **assets de décor**, scrub/lecture, écoute d'extraits, liste d'événements éditable.
- **Publication** (choix du biome + nom) puis **lecture des niveaux communautaires** dans le même moteur.

---

## 3. AUDIENCE CIBLE & STRATÉGIE DE CROISSANCE

**Cœur de cible (13-24 ans) :** joueurs mobiles adeptes du *skill-chasing*, habitués aux jeux
ultra-punitifs, à la mémorisation musculaire et à la satisfaction de maîtriser une partition complexe.

**Cible secondaire :** joueurs de rhythm games dynamiques (**Muse Dash, Cytus**) cherchant une
expérience musicale précise **couplée à une direction artistique riche** (flat design détaillé,
particules, décors qui se construisent).

**Cible tertiaire (25-35 ans) :** public indie/narratif, réceptif aux concepts visuels forts et
à fort pouvoir de recommandation (presse spécialisée).

**Levier de croissance organique :** viralité **TikTok / YouTube Shorts** — clips d'un échec
frustrant en fin de piste ou d'un run *perfect* impressionnant, renforcés par le **mode communauté**
(création et partage de niveaux) pour un défi communautaire durable.

---

## 4. STACK TECHNIQUE

- **React Native + Expo**, **expo-av** (audio), **react-native-reanimated** (animations UI thread),
  **react-native-gesture-handler** (taps/slides), **react-native-svg** (tout le rendu 2D vectoriel).
- Moteur de rythme maison (`useRhythmEngine`) : deux pistes (combat pénalisant / slides-décor bonus),
  gestion des phases, combos et fin de niveau.
- **Optimisations** : composants de scène lourds mémoïsés (`React.memo`) pour rendu unique, props
  stabilisées, barre de progression animée en `transform` (pas de relayout). Pour la vraie mesure de
  perf : privilégier un **build release** (le mode dev/Expo Go est plus lent par nature).

---

## 5. FLUX D'ÉCRANS

Accueil (livre fermé) → Pseudo (livre ouvert) → Menu → Intro du chapitre → Jeu → Victoire.

Branche communauté : Menu → Communauté → (Sélection musique → Éditeur → Publication) | Jouer un niveau.
