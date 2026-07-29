# Projet Dressing - feuille de route

## 1. Objectif et périmètre

Application mobile sociale de garde-robe, inspirée de Vinted : l’utilisateur catalogue ses vêtements, compose des tenues, publie des posts et met ceux-ci en favoris.

### MVP

- inscription, connexion, déconnexion et profil ;
- ajout, modification, archivage et consultation de vêtements avec photo, catégorie, taille, couleur et saison ;
- composition d’une tenue à partir de vêtements appartenant à l’utilisateur ;
- publication d’un post (photo optionnelle, titre, description, visibilité publique) ;
- fil de posts publics, détail, favoris et retrait d’un favori ;
- contrôle de propriété sur chaque ressource, pagination par curseur et gestion média MinIO.

### Hors périmètre initial

Messagerie, achat/vente et paiement, livraison, commentaires/notifications, modération automatisée, multi-tenant entreprise, application web d’administration et synchronisation avec des services de météo payants. Le bonus météo + Llama local est livré après le MVP.

## 2. Décisions techniques

- Monorepo TypeScript : mobile React Native avec Expo + Expo Router, styles NativeWind (Tailwind CSS), API Express.js ;
- TanStack Query pour cache, mutations et pagination côté mobile ;
- Prisma comme ORM PostgreSQL et Zod pour valider entrées/sorties ;
- PostgreSQL pour les métadonnées uniquement ; MinIO pour les objets ; Docker Compose pour les services locaux ;
- Cible mobile : iOS uniquement. Médias avec `expo-image-picker` (prise native via caméra et choix depuis la galerie) ; configurer dans Expo les descriptions iOS `NSCameraUsageDescription` et `NSPhotoLibraryUsageDescription`, demander les permissions avec des messages explicites et permettre de continuer par la galerie si la caméra est refusée (quand disponible). Android est hors périmètre.
- Ollama exécutant un modèle Llama local, derrière un provider interchangeable ;
- API versionnée sous `/api/v1`, JSON, UTC, identifiants UUID.

## 3. Architecture et arborescence

```text
apps/
  mobile/                 # Expo, Expo Router, NativeWind, TanStack Query
  api/                    # Express, modules métier, Prisma, adaptateurs
packages/
  contracts/              # schémas Zod et types API partagés
  config/                 # configuration typée et conventions
prisma/schema.prisma
docker-compose.yml
```

L’API est organisée par modules (`auth`, `users`, `wardrobe`, `outfits`, `posts`, `favorites`, `media`, `recommendations`) avec contrôleurs minces, services métier, repositories Prisma et adaptateurs externes (`storage`, `weather`, `llm`). Le mobile contient `app/` (routes), `components/`, `features/`, `lib/api.ts` et `lib/queryClient.ts`.

## 4. Flux principaux

1. Le mobile obtient un access token court et un refresh token rotatif auprès de l’API.
2. Les requêtes API authentifiées valident Zod, appliquent l’isolation par `ownerId`, puis lisent/écrivent PostgreSQL via Prisma.
3. Pour une image, l’API crée une clé objet et une URL signée MinIO temporaire ; avant upload, le mobile vérifie la taille (20 Mo maximum) et bloque au-delà avec un message d’erreur clair demandant de choisir ou reprendre une image plus légère. L’API et la confirmation MinIO revalident la taille et le MIME (ne jamais faire confiance au client). PostgreSQL ne conserve que la clé MinIO.
4. Les listes utilisent un curseur opaque (`createdAt,id`) et une limite bornée.
5. Le module météo appelle un adaptateur configurable (timeout, cache, fournisseur choisi) ; le module LLM appelle Ollama via un provider. Le code préfiltre les vêtements compatibles et fournit au LLM uniquement des IDs autorisés.
6. La réponse LLM est JSON validée par Zod ; tout ID inconnu, JSON invalide, timeout ou indisponibilité déclenche un fallback déterministe.

## 5. Modules et fonctionnalités

### Backend

`auth` (Argon2, tokens), `users`, `wardrobe` (vêtements/catégories), `outfits` (tenues), `posts` (publication/fil), `favorites`, `media` (MinIO), `recommendations` (bonus), `health` et middleware d’erreurs/audit.

### Mobile et navigation

Routes publiques : `/login`, `/register`. Après authentification, tabs : `/(tabs)/feed` (fil), `/(tabs)/wardrobe` (garde-robe), `/(tabs)/create` (composer), `/(tabs)/favorites`, `/(tabs)/profile`. Routes empilées : `/wardrobe/new`, `/wardrobe/[id]`, `/outfit/[id]`, `/post/new`, `/post/[id]`, `/user/[id]`, `/recommendation`.

Parcours : inscription → garde-robe → ajout photo et attributs → sélection de vêtements → sauvegarde d’une tenue → publication d’un post → consultation dans le fil → favori. Les erreurs réseau, upload et validation sont affichées avec reprise possible.

Parcours photo : lors de l’ajout d’un vêtement, l’utilisateur peut prendre une photo avec la caméra native ou choisir une image dans la galerie ; cette photo alimente le catalogue. Lors de la création/publication d’un post, il peut photographier sa tenue ou sélectionner une image existante ; elle peut devenir la couverture du post publié. Une prévisualisation permet reprise, recadrage et compression ; l’orientation EXIF est corrigée, puis le type MIME réel et la taille sont validés. La taille maximale est de 20 Mo par image : le mobile bloque avant upload au-delà de cette limite et affiche un message clair demandant une image plus légère ; l’API et la confirmation MinIO revalident également cette limite. L’image est téléversée via URL MinIO signée, confirmée par l’API, avec état de progression, reprise après échec et message explicite en cas d’interruption. Si l’appareil ne possède pas de caméra, le choix galerie reste proposé.

### Critères d’acceptation MVP

- Un utilisateur peut créer un vêtement avec image valide, le retrouver dans sa garde-robe et le modifier/archiver.
- Une tenue ne référence que des vêtements possédés et non archivés ; elle est modifiable et supprimable par son propriétaire.
- Un post public affiche ses métadonnées, sa tenue et ses médias ; seul son propriétaire peut le modifier ou le supprimer.
- Le fil et les favoris sont paginés, persistants après redémarrage et sans fuite de données entre comptes.
- Les URLs médias expirent, une nouvelle URL peut être demandée, et les objets orphelins sont nettoyés.
- Pour un vêtement comme pour une tenue/post, la prise caméra et le choix galerie fonctionnent ; la prévisualisation permet reprise, recadrage et compression et conserve l’orientation correcte.
- Les refus de permission, l’absence de caméra et les erreurs d’upload sont expliqués et n’empêchent pas la poursuite par galerie lorsque possible ; une confirmation n’est affichée qu’après upload MinIO réussi.
- Une image de 20 Mo est acceptée ; toute image de plus de 20 Mo est refusée avant upload avec un message demandant d’en choisir ou reprendre une plus légère, puis la taille est revalidée par l’API et MinIO.

## 6. Modèle de données PostgreSQL

Exemple concret de `prisma/schema.prisma` (Prisma récent) :

```prisma
generator client {
  provider = "prisma-client"
  output   = "../apps/api/src/generated/prisma"
}

datasource db {
  provider = "postgresql"
}

enum ClothesCategory { TOP BOTTOM DRESS OUTERWEAR SHOES ACCESSORY }
enum Season { SPRING SUMMER AUTUMN WINTER ALL }
enum ClothesStatus { ACTIVE ARCHIVED }
enum PostVisibility { PUBLIC PRIVATE }

model User {
  id            String         @id @default(uuid()) @db.Uuid
  email         String         @unique
  passwordHash  String
  displayName   String
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  refreshTokens RefreshToken[]
  clothes      Clothes[]
  outfits       Outfit[]
  posts         Post[]
  favorites     Favorite[]
}

model RefreshToken {
  id          String        @id @default(uuid()) @db.Uuid
  userId      String        @db.Uuid
  tokenHash   String        @unique
  expiresAt   DateTime
  revokedAt   DateTime?
  replacedById String?       @unique @db.Uuid
  createdAt   DateTime      @default(now())
  user        User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  replacedBy  RefreshToken? @relation("RefreshTokenRotation", fields: [replacedById], references: [id], onDelete: SetNull)
  replaces    RefreshToken? @relation("RefreshTokenRotation")
  @@index([userId, revokedAt])
}

model Clothes {
  id             String          @id @default(uuid()) @db.Uuid
  ownerId        String          @db.Uuid
  name           String
  category       ClothesCategory
  size           String?
  color          String?
  season         Season
  imageObjectKey String?
  status         ClothesStatus   @default(ACTIVE)
  createdAt      DateTime        @default(now())
  updatedAt      DateTime        @updatedAt
  owner          User            @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  outfitItems    OutfitItem[]
  @@index([ownerId, status, createdAt(sort: Desc), id(sort: Desc)])
}

model Outfit {
  id         String       @id @default(uuid()) @db.Uuid
  ownerId    String       @db.Uuid
  name       String
  occasion   String?
  createdAt  DateTime     @default(now())
  updatedAt  DateTime     @updatedAt
  owner      User         @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  items      OutfitItem[]
  posts      Post[]
  @@index([ownerId, createdAt(sort: Desc), id(sort: Desc)])
}

model OutfitItem {
  outfitId  String  @db.Uuid
  clothesId String  @db.Uuid
  position  Int
  outfit    Outfit  @relation(fields: [outfitId], references: [id], onDelete: Cascade)
  clothes   Clothes @relation(fields: [clothesId], references: [id], onDelete: Restrict)
  @@id([outfitId, clothesId])
  @@unique([outfitId, position])
  @@index([clothesId])
}

model Post {
  id             String         @id @default(uuid()) @db.Uuid
  ownerId        String         @db.Uuid
  outfitId       String         @db.Uuid
  title          String
  description    String?
  visibility     PostVisibility @default(PRIVATE)
  coverObjectKey String?
  createdAt      DateTime       @default(now())
  updatedAt      DateTime       @updatedAt
  owner          User           @relation(fields: [ownerId], references: [id], onDelete: Cascade)
  outfit         Outfit         @relation(fields: [outfitId], references: [id], onDelete: Restrict)
  favorites      Favorite[]
  @@index([visibility, createdAt(sort: Desc), id(sort: Desc)])
  @@index([ownerId, createdAt(sort: Desc), id(sort: Desc)])
}

model Favorite {
  userId    String   @db.Uuid
  postId    String   @db.Uuid
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  @@id([userId, postId])
  @@index([userId, createdAt(sort: Desc)])
  @@index([postId, createdAt(sort: Desc)])
}
```

`DATABASE_URL` est chargée depuis `.env` par `prisma.config.ts` (Prisma récent) ; elle n’est donc pas répétée en `url = env(...)` dans ce schéma. `imageObjectKey` et `coverObjectKey` sont uniquement des clés MinIO, jamais des fichiers ni des URLs signées. Les contraintes inter-propriétaires (vêtement d’une tenue et tenue d’un post appartenant au même utilisateur) sont contrôlées dans une transaction de service. L’archivage est préféré à la suppression des vêtements. Utiliser `prisma migrate dev` en développement et `prisma migrate deploy` au déploiement ; si les catégories deviennent une table plutôt qu’un enum, ajouter un seed initial.

## 7. Contrat API `/api/v1`

- `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me` ;
- `GET/POST /clothes`, `GET/PATCH/DELETE /clothes/:id`, `POST /media/presign`, `POST /media/:id/complete` ;
- `GET/POST /outfits`, `GET/PATCH/DELETE /outfits/:id` ;
- `GET/POST /posts`, `GET/PATCH/DELETE /posts/:id`, `GET /feed` ;
- `PUT/DELETE /posts/:id/favorite`, `GET /favorites` ;
- bonus : `POST /recommendations/outfit`.

Réponses standardisées `{data, meta}` (curseur `nextCursor`) et erreurs `{error:{code,message,details?}}`. Zod valide corps, paramètres et réponses ; limites de taille, rate limiting et idempotence des opérations sensibles sont documentés.

## 8. Médias MinIO

Bucket privé par environnement, clé préfixée par utilisateur et ressource (`users/{userId}/clothes/{uuid}`), URL signées GET/PUT à durée courte, validation MIME réel et taille maximale stricte de 20 Mo par image côté API puis vérification à la confirmation MinIO. Un job périodique supprime les clés non référencées ; en cas d’échec DB après upload, compensation immédiate puis reprise idempotente.

## 9. Authentification et sécurité

Mots de passe Argon2id, access token JWT de courte durée, refresh token aléatoire rotatif stocké uniquement sous forme hashée ; révocation et détection de réutilisation. TLS en production, secrets hors dépôt, CORS allowlist, Helmet, rate limiting, logs sans tokens ni données sensibles, validation Zod, contrôle MIME/taille et isolation stricte par propriétaire. Prévoir des sauvegardes PostgreSQL/MinIO.

## 10. Bonus météo + Llama

`WeatherAdapter` normalise lieu, température, pluie et code météo ; cache et timeout évitent de bloquer l’UI. Le moteur filtre d’abord les vêtements par saison, température, disponibilité et occasion, puis envoie à `LlmProvider` (Ollama/Llama en local) un contexte minimal et la liste blanche d’IDs. Sortie attendue :

```json
{"clothesIds":["uuid"],"reason":"...","confidence":0.0}
```

Zod impose IDs existants et bornes ; le serveur recontrôle les IDs, l’occasion et le nombre de pièces. En cas d’échec, sélection déterministe par règles (couches, catégorie, saison), avec indication « suggestion automatique ». Provider et modèle sont configurables sans changer le domaine.

## 11. Docker et configuration

Compose fournit `api`, `mobile` (dev), `postgres`, `minio`, `ollama` et éventuellement un conteneur de migrations. Variables : `DATABASE_URL`, `JWT_SECRET`, `ACCESS_TTL`, `REFRESH_TTL`, `MINIO_ENDPOINT/PORT/ACCESS_KEY/SECRET_KEY/BUCKET`, `WEATHER_PROVIDER/KEY`, `OLLAMA_BASE_URL/OLLAMA_MODEL`, `CORS_ORIGINS`. Un fichier `.env.example` versionné, commenté et sans secret réel sert de modèle au vrai `.env` (ce dernier reste ignoré par Git) :

- **API/Express** : chaque variable indique son rôle, son format ou exemple non sensible, si elle est obligatoire ou facultative et, le cas échéant, sa valeur par défaut locale (`JWT_SECRET`, `ACCESS_TTL`, `REFRESH_TTL`, `CORS_ORIGINS`, etc.) ;
- **PostgreSQL** : `POSTGRES_DB`, `POSTGRES_USER` et `POSTGRES_PASSWORD` sont documentés avec leurs formats et valeurs locales de développement ;
- **MinIO** : endpoint, port, identifiants, bucket et durée des URL signées sont commentés, avec valeurs locales non sensibles ;
- **Ollama/Llama** : URL de base et nom du modèle local sont précisés, ainsi que leur caractère facultatif pour le bonus ;
- **Météo** : fournisseur et clé sont séparés, la clé est facultative en local si le fournisseur est désactivé ;
- **Mobile/Expo iOS uniquement** : URL de l’API et variables Expo sont commentées. Les URLs accessibles depuis les conteneurs (noms de services comme `api` ou `postgres`) diffèrent de celles accessibles depuis le simulateur iOS ou un iPhone réel (souvent `localhost` ou l’adresse IP du poste) et cette distinction est explicitement documentée. Android est hors périmètre.

Le monorepo utilise npm workspaces et le `package.json` racine exposera une seule commande nominale de lancement : `npm run dev:ios` (exemple : `"dev:ios": "bash scripts/dev-ios.sh"`). `scripts/dev-ios.sh` orchestre tout le parcours local ; `npm run dev:down` est une commande de maintenance séparée pour arrêter les conteneurs conservés après l’arrêt.

À l’exécution de `npm run dev:ios`, le script vérifie Docker, Node/npm, Xcode et un simulateur iOS disponibles. Il crée `.env` depuis `.env.example` uniquement s’il est absent (les valeurs locales de l’exemple doivent être directement exécutables et ne contiennent aucun secret réel), puis valide la configuration typée. Il démarre Docker Compose en arrière-plan, avec build des services nécessaires (`postgres`, `minio` et son initialisation de bucket, `ollama`, `api`, ainsi que tout service de migration/init pertinent), sans prétendre exécuter le simulateur iOS dans Docker. Il attend les healthchecks avec timeout et message d’erreur exploitable ; toute erreur Docker, migration ou Ollama arrête le lancement avec un code non nul et n’est jamais masquée.

### 11.1 Définition Compose générale (local)

Le fichier `docker-compose.yml` à implémenter à la racine doit rester compatible avec Compose v2 et fournir les services suivants (le simulateur iOS reste lancé par Expo sur l’hôte) :

```yaml
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-dressing}
      POSTGRES_USER: ${POSTGRES_USER:-dressing}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-dressing-dev}
    volumes: [postgres-data:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 12

  minio:
    image: minio/minio:latest
    command: server /data --console-address ":9001"
    environment:
      MINIO_ROOT_USER: ${MINIO_ACCESS_KEY:-minioadmin}
      MINIO_ROOT_PASSWORD: ${MINIO_SECRET_KEY:-minioadmin-dev}
    ports: ["9000:9000", "9001:9001"]
    volumes: [minio-data:/data]
    healthcheck:
      test: ["CMD-SHELL", "curl -fsS http://localhost:9000/minio/health/live >/dev/null || exit 1"]
      interval: 5s
      timeout: 5s
      retries: 12

  minio-init:
    image: minio/mc:latest
    depends_on:
      minio: { condition: service_healthy }
    entrypoint: /bin/sh
    command: -c "mc alias set local http://minio:9000 $${MINIO_ACCESS_KEY} $${MINIO_SECRET_KEY} && mc mb --ignore-existing local/$${MINIO_BUCKET}"
    environment:
      MINIO_ACCESS_KEY: ${MINIO_ACCESS_KEY:-minioadmin}
      MINIO_SECRET_KEY: ${MINIO_SECRET_KEY:-minioadmin-dev}
      MINIO_BUCKET: ${MINIO_BUCKET:-dressing-media}
    restart: "no"

  ollama:
    image: ollama/ollama:latest
    profiles: [llm]
    ports: ["11434:11434"]
    volumes: [ollama-data:/root/.ollama]
    healthcheck:
      test: ["CMD", "ollama", "list"]
      interval: 10s
      timeout: 5s
      retries: 12

  migrations:
    build: ./apps/api
    command: npx prisma migrate deploy
    environment:
      DATABASE_URL: postgresql://${POSTGRES_USER:-dressing}:${POSTGRES_PASSWORD:-dressing-dev}@postgres:5432/${POSTGRES_DB:-dressing}
    depends_on:
      postgres: { condition: service_healthy }
    restart: "no"

  api:
    build: ./apps/api
    environment:
      DATABASE_URL: postgresql://${POSTGRES_USER:-dressing}:${POSTGRES_PASSWORD:-dressing-dev}@postgres:5432/${POSTGRES_DB:-dressing}
      MINIO_ENDPOINT: minio
      MINIO_PORT: 9000
      MINIO_ACCESS_KEY: ${MINIO_ACCESS_KEY:-minioadmin}
      MINIO_SECRET_KEY: ${MINIO_SECRET_KEY:-minioadmin-dev}
      MINIO_BUCKET: ${MINIO_BUCKET:-dressing-media}
      OLLAMA_BASE_URL: ${OLLAMA_BASE_URL:-http://ollama:11434}
      OLLAMA_MODEL: ${OLLAMA_MODEL:-llama3.2}
      JWT_SECRET: ${JWT_SECRET:-local-only-change-me}
      ACCESS_TTL: ${ACCESS_TTL:-15m}
      REFRESH_TTL: ${REFRESH_TTL:-30d}
      CORS_ORIGINS: ${CORS_ORIGINS:-http://localhost:8081}
      WEATHER_PROVIDER: ${WEATHER_PROVIDER:-disabled}
      WEATHER_KEY: ${WEATHER_KEY:-}
    ports: ["3000:3000"]
    depends_on:
      postgres: { condition: service_healthy }
      minio-init: { condition: service_completed_successfully }
      migrations: { condition: service_completed_successfully }
    healthcheck:
      test: ["CMD", "node", "-e", "fetch('http://localhost:3000/api/v1/health').then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"]
      interval: 5s
      timeout: 5s
      retries: 12
      start_period: 10s

  mobile:
    image: node:22-alpine
    profiles: [mobile]
    working_dir: /workspace
    volumes: [.:/workspace]
    command: npm run start --workspace apps/mobile
    environment:
      EXPO_PUBLIC_API_URL: ${EXPO_PUBLIC_API_URL:-http://localhost:3000/api/v1}
    depends_on:
      api: { condition: service_healthy }

volumes:
  postgres-data:
  minio-data:
  ollama-data:
```

Les valeurs `${...}` sont celles de `.env` (avec des défauts strictement locaux). `ollama` et `mobile` sont activés par profil (`--profile llm --profile mobile`) ; `api` ne doit pas exiger Ollama quand le bonus est désactivé. Le script `dev-ios.sh` lance au minimum `postgres`, `minio`, `minio-init`, `migrations` et `api`, attend leurs conditions de santé/succès, puis démarre Expo sur l’hôte avec une URL joignable depuis le simulateur ou l’iPhone (et non `http://api:3000`, réservé au réseau Compose).

Le script applique `prisma migrate deploy` (ou une commande de migration locale cohérente), exécute un seed idempotent, vérifie/crée le bucket MinIO et télécharge le modèle Ollama uniquement s’il est absent. Il lance ensuite Metro/Expo au premier plan et ouvre le simulateur iOS depuis macOS, en affichant les URLs utiles. Ctrl+C arrête proprement Expo et conserve les conteneurs pour un redémarrage rapide ; `npm run dev:down` les arrête explicitement. Le workflow est idempotent : les volumes ne sont pas recréés et le modèle déjà présent n’est pas retéléchargé.

L’API doit échouer rapidement si une variable obligatoire manque ou est invalide, au moyen d’une validation typée (Zod). Les secrets de production sont injectés par le gestionnaire de secrets ou la CI et ne sont jamais copiés depuis l’exemple. Healthchecks, volumes persistants et réseau interne sont obligatoires. Une procédure manuelle (`cp`, `docker compose`, puis Expo) peut être conservée uniquement comme diagnostic, jamais comme parcours nominal.

## 12. Phases ordonnées et livrables

1. Initialisation monorepo, Compose, conventions TypeScript/Zod et CI minimale.
2. Schéma Prisma, migrations, seed et module auth sécurisé.
3. Wardrobe + MinIO (presign/complete, nettoyage) et écrans mobiles associés.
4. Outfits, posts, fil, favoris, navigation et états d’erreur.
5. Durcissement : pagination, limites, logs, tests d’intégration et documentation API.
6. Bonus météo/adaptateur, provider Ollama/Llama, validation JSON et fallback.
7. Stabilisation, tests end-to-end, mesure performance, validation de configuration au démarrage et préparation déploiement ; valider le parcours nominal complet via `npm run dev:ios` sur macOS avec simulateur iOS.

## 14. Définition de fini

Fonctionnalité documentée, critères d’acceptation démontrés, tests verts et reproductibles, migrations versionnées, validation d’erreurs/permissions, observabilité minimale, accessibilité de base et aucune donnée sensible exposée. `.env.example` est versionné, commenté par service et exempt de secrets ; `.env` est ignoré par Git et créé automatiquement seulement s’il manque. La validation Zod fait échouer rapidement toute configuration obligatoire absente ou invalide. Le MVP est lançable localement avec une seule commande utilisateur, `npm run dev:ios`, qui couvre Docker/healthchecks, migrations/seed, MinIO, modèle Ollama, Metro/Expo et simulateur iOS macOS ; les relances sont idempotentes. Les tests vérifient aussi l’arrêt propre d’Expo, la conservation des conteneurs et la disponibilité de `npm run dev:down`.

## 15. Risques et décisions à confirmer

- Choisir fournisseur météo, licence/modèle Llama et matériel requis pour Ollama ;
- décider JWT signé symétriquement ou asymétriquement et stratégie de révocation distribuée ;
- définir la visibilité future (privé, abonnés) et la modération ;
- confirmer l’hébergement de production, l’observabilité et le budget MinIO.
