# Implémentation du backend Dressing

## Objectif

Construire une API Express ESM complète pour les comptes, profils, vêtements, tenues, partages, favoris et recommandations.
Persister les données dans Supabase PostgreSQL avec Prisma v7, exclusivement via `DATABASE_URL`, et les photos dans MinIO.
Partager les contrats Zod entre applications et exposer une API sécurisée, paginée, documentée et testable.
Aucun PostgreSQL local ne sera ajouté et `docker-compose.yml` restera strictement inchangé.

## TodoList

- [x] Mettre à jour `apps/api/package.json` et le lockfile avec Prisma/auth/S3/OpenAPI/Vitest/Supertest et la dépendance runtime workspace `@projet-dressing/contracts`.
- [x] Ajouter les scripts ESM `prisma generate`, `prisma validate`, `prisma migrate dev`, `prisma migrate deploy`, `prisma db seed`, `test` et `test:watch`; les tests suivent la convention `*.spec.ts` (jamais `.test.ts`) et aucun PostgreSQL local n’est ajouté.
- [x] Étendre `apps/api/src/config/env.ts` et `.env.example` : `PORT` est la variable API et Compose mappe `API_PORT`; supprimer `POSTGRES_*` et les URL localhost, utiliser un placeholder `DATABASE_URL` Supabase non secret, et valider JWT, MinIO, uploads, CORS et météo.
- [x] Adapter `apps/api/Dockerfile` au workspace npm : copier le lockfile, les manifests et `packages/contracts`, construire les contrats avant l’API, générer Prisma et embarquer les artefacts runtime nécessaires.
- [x] Créer `apps/api/prisma.config.ts` avec `defineConfig`, le schéma, le dossier de migrations, la commande de seed TypeScript et la datasource Prisma v7 lisant exclusivement `DATABASE_URL`, en documentant que cette URL Supabase doit permettre les migrations.
- [x] Créer `apps/api/prisma/schema.prisma` avec la datasource PostgreSQL sans URL embarquée et le générateur Prisma v7 `prisma-client` configuré avec un dossier de sortie TypeScript ESM explicite.
- [x] Définir dans `apps/api/prisma/schema.prisma` les modèles `User`, `Profile` et `AuthSession`, avec email normalisé unique, hash de mot de passe, refresh token hashé, expiration/révocation, dates, contraintes et suppressions en cascade.
- [x] Définir dans `apps/api/prisma/schema.prisma` les modèles et enums des vêtements : propriétaire, `available` distinct de `status`, attributs optionnels représentés explicitement, catégories, couleurs, taille, marque, matières, saisons, chaleur, imperméabilité, style, description et index de filtres.
- [x] Définir dans `apps/api/prisma/schema.prisma` `GarmentPhoto`, avec clé objet MinIO, type MIME, taille, ordre d’affichage, métadonnées et relation avec le vêtement.
- [x] Définir `Outfit`, `OutfitGarment` et les enums d’occasion/visibilité, avec ordre, unicité et identifiant de partage public non prédictible; garantir atomiquement `private => shareId null` et `published => shareId non-null unique` lors des transitions.
- [x] Définir dans `apps/api/prisma/schema.prisma` `GarmentFavorite` et `OutfitFavorite`, avec contraintes composées empêchant les doublons et index de consultation par utilisateur.
- [x] Générer une migration initiale versionnée dans `apps/api/prisma/migrations/` créant les enums, tables, clés étrangères, contraintes d’unicité et index du schéma Dressing sur Supabase via `DATABASE_URL`.
- [x] Créer `apps/api/prisma/seed.ts` avec un seed idempotent refusant la production et alimentant un compte de démonstration, son profil, plusieurs vêtements et une tenue sans dépendre d’objets MinIO.
- [x] Créer `apps/api/src/infrastructure/database/prisma.ts` avec `PrismaPg`, le client Prisma v7 généré en ESM, une instance partagée, des paramètres de pool et timeout adaptés à Supabase, puis la fermeture propre des connexions sans utiliser le SDK Supabase.
- [x] Configurer `packages/contracts/package.json` et son build ESM vers `dist` (déclarations incluses, `main`/`types`/`exports` pointant vers `dist`) pour l’API et le mobile.
- [x] Créer `packages/contracts/src/common.ts` avec les schémas Zod communs pour UUID, dates sérialisées, pagination par curseur, tri, enveloppes de succès, métadonnées et erreurs structurées.
- [x] Créer `auth.ts`/`profiles.ts` avec la forme `AuthSession`, les entrées/sorties d’authentification et une définition explicite des statistiques de profil (garments/outfits/favoris).
- [x] Créer `garments.ts` avec `available`, attributs optionnels et contrats CRUD/photos, incluant `presign` et `confirm`.
- [x] Créer `outfits.ts`, `favorites.ts`, `weather.ts` et `recommendations.ts` : items Outfit ordonnés avec garments/photos résolus et `isFavorite` authentifié; recommandations avec météo, recommandation et garments enrichis.
- [x] Créer `packages/contracts/src/health.ts`, puis exporter tous les contrats publics depuis `packages/contracts/src/index.ts`.
- [x] Créer `apps/api/src/shared/errors/` avec des erreurs métier typées, un mapping stable vers les statuts HTTP et le format d’erreur partagé incluant code, détails et identifiant de requête.
- [x] Créer `apps/api/src/shared/http/validation.ts`, `request-context.ts` et `error-handler.ts` pour valider params/query/body avec Zod, attribuer un request ID, sérialiser les réponses et masquer les détails internes.
- [x] Créer `apps/api/src/modules/auth/` avec repository Prisma, service, contrôleurs et routes pour inscription, connexion, rotation des refresh tokens hashés, déconnexion, compte courant, changement de mot de passe et suppression du compte.
- [x] Créer `apps/api/src/middleware/authentication.ts` pour valider les access tokens Bearer et gérer les refresh tokens de façon adaptée au client mobile, avec expiration, rotation et révocation bornées.
- [x] Créer `apps/api/src/middleware/authorization.ts` avec des politiques centralisées d’ownership et des requêtes filtrées par `ownerId`, retournant une erreur non révélatrice lorsqu’une ressource privée appartient à un autre utilisateur.
- [x] Créer `apps/api/src/modules/profiles/` avec agrégats persistants `garments`, `outfits`, `garmentFavorites`, `outfitFavorites`, `totalFavorites`, et définir précisément les éléments archivés.
- [x] Créer `apps/api/src/infrastructure/storage/minio.ts` avec le client S3 compatible MinIO, la configuration du bucket, les URL signées, `HeadObject`, la suppression d’objet, les délais d’appel et la normalisation des erreurs.
- [x] Créer des serializers propriétaire/public générant les URL GET signées à partir des clés MinIO sans persister les URL ni exposer les clés internes.
- [x] Créer `apps/api/src/modules/garments/` avec CRUD, `status` actif par défaut, pagination/filtres et règle explicite de suppression d’un garment référencé par une tenue.
- [x] Créer `apps/api/src/modules/garment-photos/` avec le flux propriétaire presign → upload direct par le mobile → confirmation idempotente après `HeadObject` → écriture DB, liste ordonnée et suppression cohérente; compenser les échecs et nettoyer les uploads non confirmés.
- [x] Restreindre dans `apps/api/src/modules/garment-photos/` les clés MinIO au préfixe propriétaire/vêtement, les types MIME, tailles, quantités et extensions autorisés afin d’empêcher l’accès arbitraire au bucket.
- [x] Créer `apps/api/src/modules/outfits/` avec service transactionnel, composition ordonnée et réponses résolvant garments/photos sans fuite privée; refuser vêtement absent, archivé ou d’autrui.
- [x] Créer `apps/api/src/modules/sharing/` avec endpoints owner atomiques et `GET /api/v1/shared/:shareId` public unique; dépublier nullifie `shareId` et une rotation invalide l’ancien lien.
- [x] Créer `apps/api/src/modules/favorites/` avec PUT/DELETE idempotents séparés, listes paginées et `isFavorite` dans les DTO authentifiés.
- [x] Créer `apps/api/src/infrastructure/weather/` avec un client de fournisseur météo injectable, validation des coordonnées, timeouts, cache court, limitation des appels et normalisation de température, pluie et vent.
- [x] Créer `apps/api/src/modules/recommendations/` avec `lat`/`lon`/`occasion`, tentative bornée, sélection `active + available` uniquement et réponse enrichie météo + recommandation + garments.
- [x] Créer `apps/api/src/openapi/` pour enregistrer les contrats Zod, documenter authentification, routes, paramètres, réponses et erreurs, puis exposer `/openapi.json` et une interface `/docs`.
- [x] Créer `apps/api/src/modules/health/` avec `/health/live` sans dépendance externe et `/health/ready` contrôlant Supabase PostgreSQL et le bucket MinIO avec timeouts et réponse sans donnée sensible.
- [x] Refactoriser `apps/api/src/app.ts` en composition root injectable assemblant repositories, services et routes, puis appliquer Helmet, CORS sur liste blanche, JSON borné, limitation de débit des routes d’authentification, route 404 et gestionnaire d’erreurs.
- [x] Adapter `apps/api/src/server.ts` au cycle de vie ESM pour démarrer sur le port normalisé et fermer proprement HTTP et Prisma lors des signaux système.
- [x] Créer `apps/api/tests/support/` avec une fabrique d’application injectable, fixtures, doubles Prisma/MinIO/météo et helpers d’authentification sans connexion à une base PostgreSQL locale.
- [x] Créer les tests API d’authentification, rotation/révocation des sessions, validation Zod, CORS, limitation de débit et refus d’accès inter-utilisateurs.
- [x] Créer les tests API des CRUD vêtements/tenues, transactions de composition, pagination, filtres, visibilité publique, partage et favoris.
- [x] Créer les tests API des uploads MinIO simulés, limites média, suppression, météo, recommandations, erreurs structurées, healthchecks et OpenAPI; ajouter doubles unit/HTTP et intégration migration/repositories avec `DATABASE_URL` Supabase de test non-prod uniquement.
- [x] Corriger le défaut Zod de CORS dans `apps/api/src/config/env.ts` afin qu’une variable absente produise un `string[]` vide, puis ajuster `apps/api/src/app.ts` uniquement si l’erreur de type persiste sans cast de masquage.
- [x] Adapter `apps/api/Dockerfile` pour que `prisma generate` reçoive uniquement pendant le build une URL PostgreSQL factice valide et non secrète, sans copier de `.env`, sans build-arg secret et sans modifier Compose.
- [x] Corriger `apps/api/Dockerfile` pour matérialiser le workspace `packages/contracts`, installer ses dépendances, construire ses artefacts `dist` avant Prisma et l’API, puis les conserver dans l’image runtime sans dépendre d’un `dist` local préexistant.

## Tests et qualité

- [x] `npm run typecheck --workspace ./packages/contracts`
- [x] `npm run build --workspace ./packages/contracts`
- [x] `npm run typecheck --workspace @projet-dressing/api`
- [x] `npm run build --workspace @projet-dressing/api`
- [x] `npm test --workspace @projet-dressing/api` et vérifier que tous les fichiers de test sont `*.spec.ts`.
- [x] `npm run prisma:validate --workspace @projet-dressing/api` et `npm run prisma:generate --workspace @projet-dressing/api`.
- [x] `docker compose config` puis `docker build` de l’image API.
- [ ] Sur Supabase de test : migration, seed exécuté deux fois, redémarrage et vérification de persistance; couvrir les invariants private/published, ownership, disponibilité, partage, favoris et upload idempotent.

## Décisions à verrouiller

- [ ] URL Supabase directe ou poolée, SSL et droits de migration via `DATABASE_URL`.
- [ ] URL MinIO signée joignable par le mobile malgré l’endpoint Docker interne.
- [ ] Suppression d’un garment référencé, définition des statistiques et durée des URL signées.

## Hors périmètre backend / travaux mobile futurs

Client HTTP Bearer + refresh sur 401, adoption des contrats partagés, remplacement des mocks/Sets, DTO résolus et upload présigné côté mobile.
