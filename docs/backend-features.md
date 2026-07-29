# Fonctionnalités backend du projet Dressing

## Contexte et décisions

L’application est un projet mobile de garde-robe. Son backend Express ESM doit fournir une API sécurisée pour gérer les comptes, le dressing et les tenues. Les données métier sont persistées dans Supabase PostgreSQL, exclusivement au moyen de `DATABASE_URL`. Le futur backend utilise Prisma v7 avec le client ESM et l’adaptateur PostgreSQL, des migrations versionnées et un seed idempotent.

Les photos sont stockées dans MinIO (compatible S3), avec des URL d’upload et de lecture signées. Aucun PostgreSQL local ne doit être ajouté et `docker-compose.yml` reste inchangé. Les contrats d’API partagés sont validés par Zod et les réponses sont paginées, documentées dans OpenAPI et testables.

## Fonctionnalités principales

### Authentification et comptes

- Inscription avec email normalisé, mot de passe haché et création du profil.
- Connexion, access token Bearer et rotation de refresh tokens hachés, avec expiration et révocation.
- Consultation du compte courant, mise à jour du profil, changement de mot de passe et suppression du compte.
- Déconnexion et contrôle d’ownership sur toutes les ressources privées.

Routes représentatives : `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `GET /api/v1/me`, `PATCH /api/v1/profile`.

### Vêtements et photos

- CRUD des vêtements du propriétaire, avec recherche, tri, pagination par curseur et filtres (catégorie, statut, saison, couleur).
- Informations de garde-robe : marque, taille, matières, couleurs, style, chaleur, imperméabilité, description et disponibilité.
- Gestion de photos via MinIO : génération d’URL signée, confirmation après vérification de l’objet, ordre d’affichage et suppression cohérente.
- Clés MinIO limitées au propriétaire et au vêtement ; types MIME, extensions, tailles et quantités sont contrôlés.

Routes représentatives : `GET|POST /api/v1/garments`, `GET|PATCH|DELETE /api/v1/garments/:id`, `POST /api/v1/garments/:id/photos/upload-url`, `DELETE /api/v1/garments/:id/photos/:photoId`.

### Tenues

- Création, lecture, modification et suppression de tenues composées de vêtements appartenant au même utilisateur.
- Composition ordonnée, avec refus des vêtements absents, archivés ou appartenant à un autre compte.
- Occasion et visibilité (privée ou publiée) sont conservées avec la tenue.

Routes représentatives : `GET|POST /api/v1/outfits`, `GET|PATCH|DELETE /api/v1/outfits/:id`.

### Partage et favoris

- Publication et dépublication d’une tenue, avec identifiant de partage public non prédictible et rotation possible.
- Consultation publique paginée limitée aux tenues visibles et aux champs sûrs des vêtements et photos.
- Ajout et suppression idempotents de favoris sur vêtements et tenues, puis listes paginées selon les droits d’accès.

Routes représentatives : `POST /api/v1/outfits/:id/share`, `DELETE /api/v1/outfits/:id/share`, `GET /api/v1/shared/:shareId`, `PUT|DELETE /api/v1/favorites/garments/:id`.

### Météo et recommandations

- Client météo injectable avec validation des coordonnées, timeout, cache court, limitation d’appels et normalisation de la température, de la pluie et du vent.
- Moteur déterministe recommandant les vêtements disponibles du propriétaire selon météo, saison et occasion.
- Chaque recommandation fournit un score et des raisons lisibles ; un repli est prévu lorsque le dressing est incomplet.

Route représentative : `GET /api/v1/recommendations?lat=…&lon=…&occasion=…`.

## Données principales

Les entités centrales sont `User`, `Profile` et `AuthSession`, puis `Garment` et `GarmentPhoto`, `Outfit` et `OutfitGarment`, ainsi que `GarmentFavorite` et `OutfitFavorite`. Les relations appliquent l’ownership, les suppressions en cascade, les contraintes d’unicité et les index nécessaires aux filtres et listes. Les photos référencent une clé d’objet MinIO plutôt que le contenu binaire en base.

## Exigences transversales

- Validation Zod des paramètres, requêtes et corps ; contrats partagés entre API et application mobile.
- Erreurs structurées et stables (code, détails contrôlés, identifiant de requête), sans fuite d’informations privées.
- Helmet, CORS en liste blanche, JSON borné, limitation de débit sur l’authentification et autorisation centralisée.
- Healthchecks séparant disponibilité du processus et état de PostgreSQL/MinIO, avec délais et réponses sans secrets.
- Documentation OpenAPI exposée via `/openapi.json` et `/docs`.
- Tests API couvrant authentification, CRUD, droits inter-utilisateurs, pagination, médias, météo, recommandations et healthchecks.

## Périmètre et priorités

La priorité est le socle persistant et sécurisé : configuration Supabase/Prisma, comptes, vêtements et photos, puis tenues, partage et favoris. Les recommandations météo constituent le bonus à intégrer après ces flux fondamentaux. La mise en place ne comprend ni base PostgreSQL locale ni modification de l’orchestration Docker.
