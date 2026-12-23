# DESIGN — ComicsLarp

Système de design officiel de **ComicsLarp** : esthétique **Obsidienne & Ambre** ultra-sombre, typographie géométrique épaisse et arrondie, rayons doux et boutons en pilule, avec l'exigence de densité et de lisibilité de **Letterboxd**.

---

## 1. Direction visuelle (Reference Lock)

- **Références principales** :
  - **aniquiz.app** : fond obsidienne profond (`#0A0A0B`), typographie Display épaisse et légèrement arrondie (`Rubik` 700–800), contrôles en pilule (`rounded-full`), covers aux coins nettement arrondis (`rounded-xl`), contraste franc avec un jaune ambre lumineux.
  - **Letterboxd** : interface qui s'efface devant les couvertures, conteneur centré (`1160px`), grille serrée de covers `2:3` bord-à-bord, hiérarchie par filets fins plutôt que par boîtes surchargées.
  - **Comics Tracker / AniList** : grille dense de numéros par série, progression rapide `+1`, suivi par membre et statistiques visuelles.
- **Ton éditorial** : sobre, direct, passionné mais crédible — zéro jargon familier.

---

## 2. Palette & Tokens CSS

| Rôle | Variable CSS | Valeur | Règle d'usage |
| :--- | :--- | :--- | :--- |
| **Canvas principal** | `--bg` | `#0A0A0B` | Fond global obsidienne profond |
| **Surface 1** | `--surface-1` | `#121215` | Header, panneau d'action, tiroirs, modales |
| **Surface 2** | `--surface-2` | `#1A1A1F` | Inputs, boutons secondaires, pilules de vote |
| **Surface 3** | `--surface-3` | `#24242B` | États pressés, fond de pistes de barre |
| **Bordure standard** | `--border` | `rgba(255, 255, 255, 0.08)` | Filets `1px` entre sections et avis |
| **Bordure forte** | `--border-strong` | `rgba(255, 255, 255, 0.14)` | Contour de covers et focus secondaire |
| **Texte primaire** | `--text` | `#F4F4F6` | Titres, corps des critiques |
| **Texte secondaire** | `--text-muted` | `#A1A1AA` | Métadonnées, auteurs, dates (WCAG AA) |
| **Texte discret** | `--text-subtle` | `#71717A` | Compteurs secondaires, horodatages |
| **Accent primaire** | `--accent` | `#F5B727` | **Ambre Doré** : étoiles, CTA principal, état actif |
| **Accent hover** | `--accent-hover` | `#E3A418` | Survol CTA primaire |
| **Texte sur accent** | `--on-accent` | `#0A0A0B` | Texte noir à contraste maximal sur bouton Ambre |
| **Succès / Lu** | `--status-done` | `#22C55E` | Badge `Terminé`, coche numéro lu |
| **En cours** | `--status-reading` | `#38BDF8` | Badge `En cours`, barre de progression active |
| **Négatif / Dislike** | `--status-danger` | `#F43F5E` | Dislike actif, abandon, favori, suppression |

---

## 3. Typographie & Géométrie

- **Display / Titres & Wordmark** : **`Rubik`** (`600`, `700`, `800`) — géométrique, épais et légèrement arrondi, tracking serré (`-0.025em`) sur les gros titres, casse naturelle (pas de tout-majuscules agressif).
- **UI, navigation, critiques** : **`Plus Jakarta Sans`** (`400`, `500`, `600`, `700`) — moderne, lisible sur les longues critiques (`max-width: 65ch`, `line-height: 1.65`).
- **Chiffres & compteurs** : `font-variant-numeric: tabular-nums` obligatoire (`18/70`, `4.5 ★`, scores de votes).
- **Rayons** :
  - Boutons, onglets pills, votes & avatars : `rounded-full`
  - Covers `2:3` : `rounded-xl` (`12px`), image bord-à-bord, `ring-1 ring-white/10`
  - Panneaux, modales & tiroirs : `rounded-2xl` (`16px`)
  - Champs texte & zones de saisie : `rounded-xl` (`12px`)

---

## 4. Composants signatures

1. **Covers (`ComicCover`)** : ratio `2:3`, bord-à-bord, `rounded-xl`, survol net (`ring-2 ring-[var(--accent)]/85 -translate-y-0.5`).
2. **Votes sur critiques (`ReviewVote`)** : pilule compacte `Like / Score net / Dislike` façon Reddit (`ThumbsUp` / `ThumbsDown`), disponible sur le fil d'activité, les avis de série et les micro-avis de numéro.
3. **Grille de numéros & Tiroir rapide (`IssueDrawer`)** : Drawer latéral droit sur desktop, Bottom Sheet arrondi sur mobile, navigation précédent/suivant et bouton *« Lu jusqu'au N°X »*.
4. **Balise Spoiler (`SpoilerText`)** : syntaxe `||texte||` masquée avec révélation au clic.
5. **Navigation responsive** : Topbar sticky `60px` sur desktop (`Accueil`, `Explorer`, `Listes`, `Stats`, recherche `⌘K`, CTA `+ Log`), Bottom Tab Bar fixe sur mobile.
