# ARCHITECTURE — ComicsLarp

Vue d'ensemble technique de **ComicsLarp**, conçu pour tourner à **0 €/mois** sur un espace privé tout en restant modulaire, typé de bout en bout et facile à faire évoluer.

---

## 1. Architecture système

```mermaid
flowchart LR
  subgraph client [Client - Navigateur / Mobile]
    ui[Next.js App Router + React + Tailwind v4]
  end

  subgraph vercel [Vercel - Serverless]
    app[Server Components & Server Actions]
    api[Route Handlers /api/*]
    auth[Better Auth /api/auth/*]
  end

  subgraph data [Données & Médias]
    pg[(Neon Postgres)]
    r2[(Cloudflare R2 - Covers WebP)]
  end

  subgraph external [APIs Métadonnées & OAuth]
    discord[Discord OAuth]
    metron[Metron API]
    cv[Comic Vine API]
    gbooks[Google Books API - VF/ISBN]
  end

  ui --> app
  ui --> api
  ui --> auth
  ui -->|Covers CDN| r2
  app -->|Prisma 7 + adapter-pg| pg
  auth -->|Prisma Adapter| pg
  auth -->|OAuth2| discord
  api -->|Lazy-import + Cache| metron
  api -->|Fallback| cv
  api -->|Tomes VF| gbooks
  api -->|Upload WebP| r2
```

---

## 2. Choix technologiques

| Couche | Technologie | Justification |
| :--- | :--- | :--- |
| **Framework** | **Next.js 15 (App Router)** + TypeScript | Projet unifié (UI + backend), Server Components, déploiement Vercel natif. |
| **UI & Style** | **Tailwind CSS v4** + Radix / shadcn + **Lucide Icons** | Design *Obsidienne & Ambre*, composants accessibles (Drawer, Dialog, Tabs). |
| **Base de données** | **Neon PostgreSQL** + **Prisma 7** (`@prisma/adapter-pg`) | Postgres serverless gratuit (0,5 Go), zéro suspension après 7 jours, typage strict. |
| **Auth** | **Better Auth** (Discord OAuth) | Auto-hébergé dans l'app, tables `user`/`session`/`account` dans Neon, cache cookie 5 min. |
| **Stockage médias** | **Cloudflare R2** (`comicslarp-media`, 10 Go gratuits) | Covers converties en WebP via `sharp` (~60 Ko/cover), egress illimité gratuit. |

---

## 3. Modèle de données (résumé)

- **`User` / `Session` / `Account` / `Verification`** : tables Better Auth enrichies avec `username`, `bio` et `role` (`MEMBER` | `ADMIN`). Le premier inscrit devient automatiquement `ADMIN`.
- **`Comic`** : entité centrale (`SERIES` | `GRAPHIC_NOVEL` | `ONESHOT` | `VOLUME`), provenance (`METRON` | `COMICVINE` | `GOOGLE_BOOKS` | `MANUAL`), `coverUrl` R2.
- **`ComicIssue`** : numéros rattachés à une série (`issueNumber`, `sortOrder`, `title`, `coverUrl`).
- **`UserComicEntry`** : statut, progression (`progress` / `customTotalUnits`), note libre (`rating`), moyenne auto des numéros (`issueRatingAvg`), critique détaillée (`reviewBody` avec balises `||spoiler||`).
- **`UserIssueLog`** : suivi individuel par numéro (`isRead`, `rating`, `shortReview`, `hasSpoilers`).
- **`ReviewVote` & `ReviewComment`** : votes Like (`+1`) / Dislike (`-1`) avec score net façon Reddit, et commentaires.
- **`ReadingList` & `ReadingListItem`** : parcours et ordres de lecture collaboratifs.
- **`ActivityEvent`** : fil d'activité.

---

## 4. Stratégie API & Lazy-Import

1. **Adaptateurs unifiés (`src/lib/comics/providers.ts`)** : Metron (VO principal), Comic Vine (fallback), Google Books (Tomes VF / ISBN).
2. **Import à la demande (`/api/comics/import`)** : n'enregistre en base que les œuvres importées, copie la couverture optimisée en WebP sur R2 (`src/lib/r2.ts`).
3. **Fiche manuelle (`/api/comics/manual`)** : création complète avec upload direct d'image vers R2 et génération automatique des slots de numéros.
