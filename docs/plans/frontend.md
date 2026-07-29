# Todo Front-end — Épure (mobile)

Basé sur les 13 maquettes HTML de `docs/design/` et `instruction_visuel.md`.

**Mise à jour du 2026-07-28 (soir)** : le développement Tier 1 a démarré et l'essentiel est fonctionnel — testé avec succès sur iPhone physique via Expo Go (`apps/mobile` existe désormais). Ce document reflète l'état réel du code, pas seulement le plan initial. Voir section 0bis pour le détail de ce qui est fait vs restant.

**Reprio du 2026-07-28 (matin)** : l'ordre est calé sur `docs/backend-features.md`, qui fait foi pour le périmètre réel de l'API (il remplace le module "posts/fil public" du `plan.md` par un système de **partage de tenue via lien**, sans fil social multi-utilisateurs). Conséquence directe : plusieurs écrans très aboutis visuellement (fil d'inspiration, détail de post, reproduire le look...) n'ont **aucune brique backend prévue** aujourd'hui et passent en second temps, même s'ils sont visuellement prêts.

---

## 0. Repère de priorisation

**TIER 1 — priorité (couvert par `backend-features.md`)**
1. Authentification & compte
2. Garde-robe : vêtements + photos
3. Tenues : composition, occasion, visibilité
4. Partage de tenue (lien public) + favoris (vêtements & tenues)
5. Recommandations météo (moteur déterministe)

**TIER 2 — bonus / second temps (aucune brique backend actuelle)**
- Fil d'inspiration social (posts multi-utilisateurs)
- Détail de post + bouton "Suivre" un auteur
- Reproduire le look
- Viewfinder caméra custom + identification des pièces par tags positionnés sur la photo
- Onglets profil "Lookbook / Collections / Archive"
- Catégories de fil (Editorial / Street Style / Archive)

Tout le Tier 2 peut être développé en **UI seule avec données mockées** si l'équipe veut avancer dessus, mais ne doit pas retarder le Tier 1.

## 0bis. État d'avancement (2026-07-28)

**Fait — Tier 1 fonctionnel de bout en bout (navigation + interactions), testé sur device réel :**
- Scaffold Expo Router + TypeScript + NativeWind, tokens Épure, polices EB Garamond/Hanken Grotesk chargées, icônes SF Symbols natives (voir décision ci-dessous).
- Auth complet : connexion, inscription, renouvellement silencieux du refresh token au démarrage, déconnexion, modification profil/mot de passe/suppression de compte (via `Alert.prompt` iOS, pas d'écran dédié — voir décision).
- Garde-robe : liste avec recherche/tri/filtres catégorie+saison, ajout (formulaire complet marque/matières/style/chaleur/imperméable/disponible/description), détail avec édition et distinction archiver/supprimer.
- Tenues : liste, composeur **tap-to-add** (pas de drag-and-drop, cf. décision Tier 2 déjà actée), détail avec édition, suppression, partage (publier/dépublier/copier le lien/régénérer).
- Vue publique de partage (`/partage/[shareId]`), sans coquille de navigation.
- Favoris : onglets "Vêtements favoris" / "Tenues favorites" (ré-étiquetés comme prévu).
- Suggestion du jour : permission de géolocalisation, sélecteur d'occasion, moteur déterministe mocké avec score/raisons/repli explicite, "Explorer d'autres options" fait tourner la sélection sans appel génératif.
- Couche API mock en mémoire alignée sur les entités/routes de `backend-features.md` (à remplacer par de vrais appels HTTP quand `apps/api` exposera les routes).

**Décisions prises pendant le dev (à connaître avant de continuer) :**
- **Icônes** : pas de Material Symbols. L'app étant iOS uniquement, on utilise les **SF Symbols natives** via `expo-symbols` (déjà présent dans le scaffold), avec repli `MaterialIcons` pour le web. Chaque nom de symbole a été vérifié individuellement contre `sf-symbols-typescript` avant usage.
- **Tab bar** : 4 tabs réels (Garde-robe, Tenues, Favoris, Profil) + un tab central "Créer" qui ouvre un choix (nouveau vêtement / nouvelle tenue) au lieu de switcher un contenu. "Suggestion du jour" n'est pas un tab : accessible via une carte en haut de l'écran Garde-robe.
- **Comptes/profil** : pas d'écrans dédiés pour éditer le profil / changer le mot de passe / supprimer le compte — utilisation de `Alert.prompt` natif iOS (rapide, pertinent vu le ciblage iOS-only, mais visuellement basique). À remplacer par de vrais écrans si le produit le souhaite.
- **Édition photo d'un vêtement existant** : simplifiée à une seule photo modifiable ; la galerie multi-photos réordonnable (ajout/suppression/réordonnancement de plusieurs photos) n'est **pas encore construite**, seule la création avec une photo unique fonctionne.

**Pas encore fait (écart réel avec ce document) :**
- [ ] Galerie multi-photos par vêtement (ajout de plusieurs photos, réordonnancement, suppression individuelle) — actuellement une seule photo par vêtement en pratique.
- [ ] Toutes les micro-interactions de la section 7 (fade-in, parallax, rotation de chevron, masquage de la tab bar au scroll, etc.) — non implémentées, l'app fonctionne mais sans ces finitions.
- [ ] Audit accessibilité complet de la section 8 (Dynamic Type non testé, VoiceOver non audité écran par écran — seules les cibles tactiles 44pt et les safe areas sont systématiquement appliquées via les composants partagés).
- [ ] QA visuelle de la section 9 (comparaison aux `screen.png`) — non faite.
- [ ] Branchement sur la vraie API : tout passe encore par `src/lib/api/*` mocké en mémoire (aucune requête HTTP réelle, `apps/api` n'expose pas encore les routes).
- [ ] Un bug réel corrigé en cours de route, à garder en tête comme piège classique : deux `FlatList` avec des `numColumns` différents ne peuvent pas partager la même position dans l'arbre React sans `key` distincte (`favoris.tsx`) — pattern à surveiller si d'autres écrans alternent des mises en page en grille/liste.

---

## 1. Écarts mis à jour par `backend-features.md`

- ✅ **Résolu** : marque, matières, style, chaleur, imperméabilité, disponibilité existent désormais comme champs `Garment` — mais la maquette `ajouter_un_v_tement` ne couvre que catégorie/taille/couleur/saison/archive. Le formulaire réel devra être étendu au-delà de ce que montre la maquette (voir 5.2).
- ✅ **Résolu** : le backend gère plusieurs photos par vêtement avec ordre d'affichage — la maquette n'en montre qu'une seule. À étendre en galerie multi-photos réordonnable.
- ⚠️ **Nouveau** : il n'existe pas de notion de "post" ni de fil public multi-utilisateurs — le partage se fait via un **lien de partage unique par tenue** (`POST/DELETE /outfits/:id/share`, `GET /shared/:shareId`), pas un fil scrollable alimenté par toute la communauté. Le "Fil d'inspiration" nécessiterait un module Post complet, hors périmètre du backend actuel.
- ⚠️ **Nouveau** : pas de "follow" utilisateur, pas de catégories de fil, pas de "Collections" — tout dépend du module Post absent.
- ⏳ **Toujours ouvert** : coordonnées de tag sur photo (identification des pièces) — `OutfitGarment` n'a pas de champ position ; resterait un gap même en gardant l'écran en Tier 2.
- ⏳ **Toujours ouvert** : viewfinder caméra sur-mesure vs picker standard — indépendant du backend, mais classé Tier 2 : le backend n'exige qu'une photo attachée à la tenue, pas un viewfinder sophistiqué.
- ℹ️ Le prix (`$890` etc. dans `d_tail_du_post`) n'a pas de champ correspondant dans `Garment` — sans objet puisque tout l'écran passe en Tier 2.

---

## 2. Fondations techniques — TIER 1 (bloquant pour tout le reste)

- [x] Scaffolder `apps/mobile` (Expo + Expo Router + TypeScript).
- [x] Installer et configurer NativeWind (Tailwind CSS) sur le mobile.
- [x] Charger les polices custom via `expo-font`/`useFonts` : **EB Garamond** (titres) et **Hanken Grotesk** (corps/labels) — embarquées, pas de fetch réseau.
- [x] Choisir la solution d'icônes — **SF Symbols natives** (`expo-symbols`) + repli `MaterialIcons`, pas Material Symbols (voir décision en 0bis).
- [x] `react-native-safe-area-context` pour toutes les zones `pb-safe` (via le composant `Screen`).
- [x] TanStack Query, avec une couche API mock en mémoire calée sur les entités de `backend-features.md` (aucun contrat Zod partagé n'existe encore côté `packages/contracts` — types dupliqués côté mobile en attendant).

## 3. Design tokens — TIER 1 (source : `docs/design/pure/DESIGN.md`)

- [x] Porter la palette complète dans `tailwind.config.js` (NativeWind).
- [x] Porter l'échelle typographique (`display-lg`, `headline-md`, `headline-sm` + variantes italiques, `body-lg`, `body-md` + variante italique, `label-caps`, `button`).
- [x] Porter l'échelle d'espacement et les rayons.
- [x] Bug `borderRadius.full` corrigé (`9999px`, pas `0.75rem`).
- [x] Glassmorphism (top bar / tab bar via `expo-blur`), hairlines, absence d'ombres portées.

## 4. Composants transverses

### TIER 1 (nécessaires aux écrans prioritaires)
- [x] `TopAppBar` (variantes leading/trailing configurables).
- [x] `BottomTabBar` — composition tranchée sans tab social (voir décision en 0bis).
- [x] `MinimalInput` (trait bas animé au focus).
- [x] `PillToggleGroup` (saisons, occasions, chaleur).
- [x] `SwitchToggle` (archive, imperméable, disponible).
- [x] `SelectField` custom (catégorie).
- [x] `PhotoPicker` — capture caméra ou galerie avec repli explicite si permission refusée. **Galerie multi-photos réordonnable non construite** (cf. 0bis).
- [x] `FilterBar` (implémentée directement dans l'écran garde-robe via un composant `FilterChip` local plutôt qu'un composant partagé générique — pas de sur-abstraction pour un usage unique).
- [x] `GarmentCard` (grille vêtement, réutilisée garde-robe/favoris/composeur/suggestion).
- [x] `HorizontalCardScroller` (implémenté via `FlatList horizontal` directement dans chaque écran plutôt qu'un composant dédié).
- [x] `FavoriteHeartButton`, branché sur `GarmentFavorite`/`OutfitFavorite`.
- [x] Onglets Favoris "Vêtements / Tenues" (implémentés en state local dans l'écran plutôt qu'un composant `TabsUnderline` séparé).
- [x] Stats profil (Vêtements/Tenues/Favoris) implémentées inline dans l'écran profil.
- [x] `EmptyState` générique.
- [x] `Toast`/Snackbar (`ToastProvider`/`useToast`).
- [x] Section partage : toggle publier/dépublier + affichage du lien + copier + régénérer (`expo-clipboard`).

### TIER 2 (spécifiques au fil social / bonus) — non commencé
- [ ] `EditorialMasonryGrid` à spans variables.
- [ ] `SegmentedCameraSelector` + contrôles caméra pour un viewfinder sur-mesure.
- [ ] `BottomSheet` draggable pour le panneau de tagging.
- [ ] `MatchSlot` (paire inspiration/garde-robe avec coche).
- [ ] Pastille de tag animée + placement par tap sur image (coordonnées %).

---

## 5. TIER 1 — Écrans prioritaires

### 5.1 Authentification & compte — [x] fait
- [x] Connexion, inscription (gabarit dérivé, pas de maquette dédiée).
- [x] Profil : en-tête, stats, édition via `Alert.prompt` (voir décision 0bis) plutôt que des onglets "Lookbook/Collections/Archive".
- [x] Déconnexion + renouvellement silencieux du refresh token au démarrage (intercepteur dans `AuthProvider`).

### 5.2 Garde-robe : vêtements + photos — [x] fait, galerie multi-photos restante
- [x] Garde-robe : grille en quinconce, recherche texte + tri + filtres catégorie/saison.
- [x] Ajouter un vêtement : formulaire complet (marque, matières, style, chaleur, imperméable, disponible, description).
- [x] Détail/édition vêtement : archiver (réversible) et supprimer (destructif, confirmation) bien distincts.
- [ ] **Galerie multi-photos réordonnable** — reste à faire (actuellement une seule photo).
- [ ] Suppression d'une photo individuelle — dépend du point précédent.

### 5.3 Tenues — [x] fait
- [x] Composition de tenue en tap-to-add (drag-and-drop volontairement non fait, Tier 2).
- [x] Champs occasion + visibilité à la création.
- [x] Gestion des refus de composition (vêtement archivé/introuvable) avec message.
- [x] Modifier une tenue existante (nom/occasion) et supprimer une tenue.
- [x] Détail de tenue (métadonnées réelles, pas météo/lieu fictifs), bouton "Reproduire cette tenue" volontairement absent (Tier 2).
- [x] Liste des tenues (gabarit dérivé, pas de maquette dédiée).

### 5.4 Partage de tenue + favoris — [x] fait
- [x] Publier/dépublier + génération/rotation du lien, intégré à l'écran détail de tenue.
- [x] Vue publique `/partage/[shareId]`, lecture seule, sans tab bar.
- [x] Favoris ré-étiquetés "Vêtements favoris" / "Tenues favorites", état vide conservé.

### 5.5 Météo & recommandations — [x] fait
- [x] Permission de géolocalisation avec état de refus explicite (lien vers les réglages iOS).
- [x] Sélecteur d'occasion (chips).
- [x] Suggestion du jour : score/raisons déterministes, mention explicite "suggestion automatique" en repli, "Explorer d'autres options" sans appel génératif.

---

## 6. TIER 2 — Bonus / second temps (non commencé)

⚠️ Le Tier 2 n'est **pas uniformément "sans besoin backend"** — à distinguer :

- **Nécessiterait du vrai développement backend** au-delà de `backend-features.md` s'il est un jour construit (nouveau module, nouveau champ de schéma) :
  - [ ] **Fil d'inspiration** (`fil_d_inspiration/code.html`) — nécessiterait un module Post + fil public multi-utilisateurs entier, inexistant aujourd'hui.
  - [ ] **Détail de post** (`d_tail_du_post/code.html`) — idem, plus un graphe social pour le bouton "Suivre" (inexistant) ; l'affichage du prix resterait un gap même avec un module Post (aucun champ prix sur `Garment`).
  - [ ] **Reproduire le look** (`reproduire_le_look/code.html`) — dépend d'un post source à matcher (donc du module Post ci-dessus) + un moteur de matching non spécifié côté API.
  - [ ] **Identification des pièces par tags positionnés** (`identification_des_pi_ces/code.html`) — nécessite un champ position (x/y) sur `OutfitGarment`, absent du schéma actuel.
  - [ ] Onglets profil "Lookbook / Collections / Archive" et catégories de fil (Editorial/Street Style/Archive) — liés au module Post absent.
- **Pur habillage frontend, zéro besoin backend, quel que soit le moment où on le fait** :
  - [ ] **Viewfinder caméra sur-mesure** (`capture_de_tenue/code.html`) — la version simple (photo attachée via l'infra Tier 1 existante) suffit fonctionnellement ; ce viewfinder n'est qu'une amélioration UX.
  - [ ] **Canvas drag-and-drop** du composeur de tenue (`cr_ation_de_tenue/code.html`) — remplace le tap-to-add actuel par un raffinement visuel, pas une exigence API.
  - [ ] **Grille masonry à spans variables** (`EditorialMasonryGrid`).

---

## 7. Micro-interactions à répliquer — non fait

- [ ] Fade-in + translateY léger à l'apparition des cartes.
- [ ] Feedback tactile `active:scale-95`/`scale-[0.98]` sur boutons et cartes pressables (partiellement présent via les styles `active:` de NativeWind sur certains composants, non audité partout).
- [ ] Rotation 180° du chevron de filtre à l'ouverture/fermeture.
- [ ] Barre de progression/traits de focus sur les champs de saisie (le changement de couleur au focus est fait, l'animation de largeur ne l'est pas).
- [ ] Masquage/affichage de la tab bar selon le sens du scroll.
- [ ] *Tier 2 uniquement* : flash obturateur, pulsation des tags, slide-up du bottom sheet.

## 8. Accessibilité & conformité Apple HIG — partiellement fait

- [ ] Dynamic Type iOS : non testé avec une taille de texte système augmentée.
- [x] Zones tactiles ≥ 44×44 pt : appliquées systématiquement via `MIN_TAP_TARGET` dans les composants partagés (boutons, inputs, icônes de nav).
- [ ] Contraste des overlays glass : non vérifié en conditions de luminosité variées.
- [x] Safe areas respectées partout via le composant `Screen`.
- [ ] Labels VoiceOver : seul le bouton favori a un `accessibilityLabel` explicite ; à généraliser aux autres boutons icône-seule.

## 9. QA visuelle — non fait

- [ ] Recette visuelle des écrans Tier 1 contre les `screen.png` correspondants.
- [ ] Cohérence inter-écrans une fois codés en dur — à revérifier maintenant que le code existe (tab bar, top bar, hairlines, tokens).
- [x] États vides/erreur : couverts pour la garde-robe, les tenues et les favoris (composant `EmptyState` + gestion d'erreurs de formulaire) ; pas de test formalisé, juste implémenté au fil de l'eau.
