# AGENTS.md — ComicsLarp

Règles de travail impératives pour tout agent intervenant sur ce dépôt.

## Règle Git absolue

- **Ne jamais exécuter `git commit` ni `git push` sans l'autorisation explicite de l'utilisateur.**
- Préparer les modifications localement, lancer les vérifications (`pnpm typecheck`, `pnpm lint`, `pnpm build`) et présenter le résumé à l'utilisateur avant toute opération de commit ou de push.
- Ne jamais inclure `.env` ou `.env.local` dans Git.

## Stack & Conventions

- **Framework** : Next.js 15 (App Router), TypeScript strict, Tailwind CSS v4, Radix / shadcn, Lucide Icons.
- **Base de données** : Neon PostgreSQL + Prisma 7 (`@prisma/adapter-pg`). Migrations via `DATABASE_URL_UNPOOLED`, runtime via `DATABASE_URL` poolée.
- **Auth** : Better Auth (`src/lib/auth.ts`, Discord OAuth, `nextCookies()` en dernier plugin).
- **Médias** : Cloudflare R2 (`comicslarp-media`), covers optimisées en WebP via `sharp` (`src/lib/r2.ts`).
- **Design** : suivre [DESIGN.md](./DESIGN.md) (Obsidienne `#0A0A0B`, Ambre `#F5B727`, `Rubik` + `Plus Jakarta Sans`, coins doux, ton éditorial sobre sans jargon technique visible côté utilisateur).
