# PLAN — ComicsLarp

> Plateforme privée de suivi de lecture, critiques et listes de comics à la **Letterboxd × AniList**, pensée pour le suivi en VF comme en VO (par séries, tomes ou one-shots).

---

## 1. Vision & Principes Produit

- **Privé & soigné** : conçu pour une petite communauté sur invitation, zéro bruit algorithmique, interface obsidienne ultra-sombre où les couvertures sont au premier plan.
- **Modèle hybride AniList × Letterboxd** :
  - **Séries longues** (ex. *Ultimate Spider-Man*, *Invincible*, *Batman*) : suivi de progression rapide (`+1`, statut, clic sur un numéro dans la grille pour dire *« lu jusqu'ici »*) + **notation en demi-étoiles & micro-avis optionnel par numéro**.
  - **Note globale de série intelligente** : affichage automatique de la **moyenne des numéros notés**, accompagné d'une **note de série totalement libre** (synchronisable en 1 clic avec la moyenne si souhaité) et d'un **avis détaillé sur toute la série**.
  - **One-Shots / Romans graphiques / Tomes** (ex. *Watchmen*, *Killing Joke*, *La Cour des Hiboux*) : log daté, note demi-étoiles, review avec balises spoiler et relectures.
- **Flexibilité VF / VO** : les fiches canoniques viennent de Metron / Comic Vine (et Google Books pour les tomes VF par ISBN), tout en permettant un titre FR, un nombre total de numéros adapté à l'édition lue (ex. 70 revues Panini VF au lieu de 133 issues VO) et une couverture personnalisée.
- **Suivi collectif & parcours** :
  - **Listes & Ordres de lecture partagés** (*« Par où commencer Spider-Man »*, *« Les incontournables »*) avec avancement par étape.
  - **Comparateur de progression** sur chaque fiche : voir immédiatement où en est chaque membre (`18/70`, `12/70`, `À lire`) et sa note.
  - **Votes Like / Dislike** sur chaque critique (série ou numéro) avec score net façon Reddit.

---

## 2. Feuille de route

### Phase 0 — Fondations & Design System *(terminé)*
- [x] Architecture (`ARCHITECTURE.md`), Design System (`DESIGN.md`) et Plan (`PLAN.md`)
- [x] Initialisation Next.js (App Router, TypeScript, Tailwind CSS v4, shadcn/ui)
- [x] Tokens CSS *Obsidienne & Ambre* (`#0A0A0B` / `#F5B727`), typos `Rubik` + `Plus Jakarta Sans`
- [x] Shell responsive complet : Topbar desktop (`56px`, `⌘K`, `+ Log`) & Bottom Tab Bar mobile
- [x] Schéma Prisma 7 PostgreSQL (Neon) + client Prisma (`@prisma/adapter-pg`) + Better Auth
- [x] Écrans clés fonctionnels (Accueil, Fiche Série avec grille de numéros & drawer/bottom-sheet de notation, Explorer, Listes partagées, Profil, Stats)

### Phase 1 — MVP complet *(code prêt — Neon + Better Auth + R2)*
- [x] Connexion Discord OAuth via **Better Auth** (`/api/auth/[...all]`, `/login`, cache cookie, sync `username` & premier inscrit `ADMIN`)
- [x] Adaptateurs API côté serveur :
  - Metron API (séries, grilles de numéros, couvertures)
  - Comic Vine API (fallback catalogue historique / indés)
  - Google Books API (recherche tomes VF / ISBN)
  - Création manuelle de fiches avec upload de couverture
- [x] Pipeline *lazy-import* vers Postgres + compression/cache des covers WebP sur **Cloudflare R2** (`comicslarp-media` provisionné et vérifié)
- [x] Persistance complète via Server Actions Prisma : statuts, progression `+1` / *« lu jusqu'ici »*, notes & micro-avis par numéro avec recalcul auto de la moyenne, note série libre & critique détaillée, votes Like/Dislike (`ReviewVote`), listes
- [ ] Mise en ligne : connecter le repo GitHub sur Vercel, ajouter l'intégration **Neon Postgres** (Marketplace Vercel), puis renseigner `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` et lancer `pnpm db:push`

### Phase 2 — Social & Intégration Discord
- [ ] Fil d'activité en direct (logs, progressions, nouvelles critiques)
- [ ] Commentaires & votes Like/Dislike persistés sur les critiques (séries et numéros)
- [ ] Listes collaboratives & ordres de lecture numérotés avec suivi par membre
- [ ] Webhook Discord automatique (embed riche à chaque critique / série terminée)
- [ ] Cartes OpenGraph dynamiques (`opengraph-image.tsx`) pour les partages de liens sur Discord

### Phase 3 — Statistiques avancées
- [ ] Dashboard Stats personnel & global (heatmap annuelle, répartition éditeurs/auteurs, courbe de notes)
- [ ] Score d'affinité entre membres
- [ ] **ComicsLarp Wrapped** annuel exportable en image
