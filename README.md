# ComicsLarp

Plateforme de suivi de lecture, critiques et listes de comics, inspirée de **Letterboxd × AniList**.

Suivez vos séries numéro par numéro (VF ou VO), notez chaque numéro avec un avis court optionnel, attribuez une note globale libre et une critique détaillée par série, votez sur les avis (Like / Dislike), construisez des ordres de lecture et consultez vos statistiques.

## Stack

- **Next.js 15 (App Router)** + TypeScript + Tailwind CSS v4 + Radix / shadcn + Lucide Icons
- **Neon PostgreSQL** + **Prisma 7** (`@prisma/adapter-pg`) — 0 €/mois, pas de mise en pause 7 jours
- **Better Auth** (Discord OAuth, sessions stockées en base + cache cookie)
- **Cloudflare R2** (stockage des couvertures WebP optimisées via `sharp`)
- **Vercel** (hébergement)

## Documentation

- [PLAN.md](./PLAN.md) — Vision produit & feuille de route
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Architecture technique, modèle de données & stratégie API
- [DESIGN.md](./DESIGN.md) — Design system *Obsidienne & Ambre*

## Démarrage local

```bash
pnpm install
cp .env.example .env.local
pnpm db:generate
pnpm db:push
pnpm dev
```

Puis ouvre [http://localhost:3000](http://localhost:3000).
