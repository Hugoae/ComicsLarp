export type ReadingStatus =
  | "READING"
  | "COMPLETED"
  | "PLAN_TO_READ"
  | "ON_HOLD"
  | "DROPPED";

export type ComicType = "SERIES" | "GRAPHIC_NOVEL" | "ONESHOT" | "VOLUME";

export interface MemberProfile {
  username: string;
  displayName: string;
  initials: string;
  accentHex: string;
  bio: string;
  stats: {
    seriesCount: number;
    issuesRead: number;
    reviewsCount: number;
    thisYear: number;
  };
  favoriteSlugs: string[];
}

export interface IssueReviewByMember {
  issueLogId?: string;
  username: string;
  displayName: string;
  initials: string;
  rating: number | null;
  shortReview: string;
  hasSpoilers: boolean;
  readAt: string;
  likes: number;
  dislikes: number;
  userVote?: 1 | -1 | 0;
}

export interface ComicIssueItem {
  id: string;
  number: number;
  label: string;
  title: string;
  releaseYear: number;
  coverUrl?: string | null;
  palette: [string, string];
  isRead: boolean;
  userRating: number | null;
  userShortReview: string;
  userHasSpoilers: boolean;
  memberReviews: IssueReviewByMember[];
}

export interface MemberComicProgress {
  username: string;
  displayName: string;
  initials: string;
  status: ReadingStatus;
  progress: number;
  totalUnits: number;
  rating: number | null;
  issueAvg: number | null;
}

export interface SeriesReviewItem {
  id: string;
  username: string;
  displayName: string;
  initials: string;
  rating: number;
  issueAvg?: number | null;
  status: ReadingStatus;
  progressLabel: string;
  date: string;
  body: string;
  hasSpoilers: boolean;
  likes: number;
  dislikes: number;
  userVote?: 1 | -1 | 0;
  comments: number;
}

export interface ComicItem {
  slug: string;
  title: string;
  frenchTitle?: string;
  type: ComicType;
  publisher: string;
  startYear: number;
  endYear?: number;
  creators: string[];
  editionLabel: string;
  defaultTotalUnits: number;
  synopsis: string;
  palette: [string, string];
  accentStrip: string;
  communityAvgRating: number;
  userEntry: {
    status: ReadingStatus;
    progress: number;
    customTotalUnits: number;
    freeRating: number | null;
    reviewBody: string;
    hasSpoilers: boolean;
    isLiked: boolean;
  };
  memberProgress: MemberComicProgress[];
  reviews: SeriesReviewItem[];
  issues: ComicIssueItem[];
}

export interface ActivityFeedItem {
  id: string;
  username: string;
  displayName: string;
  initials: string;
  comicSlug: string;
  comicTitle: string;
  comicCoverUrl?: string | null;
  comicPalette: [string, string];
  comicAccent: string;
  comicPublisher: string;
  actionLabel: string;
  issueBadge?: string;
  rating?: number | null;
  reviewExcerpt?: string;
  hasSpoilers?: boolean;
  timestamp: string;
  likes: number;
  dislikes: number;
  userVote?: 1 | -1 | 0;
  comments: number;
}

export interface SharedReadingList {
  slug: string;
  title: string;
  description: string;
  isOrdered: boolean;
  isCollaborative: boolean;
  creators: string[];
  items: Array<{
    position: number;
    comicSlug: string;
    note: string;
    completedBy: string[];
  }>;
}

export const CURRENT_USER: MemberProfile = {
  username: "hugo",
  displayName: "Hugo",
  initials: "HU",
  accentHex: "#F5B727",
  bio: "Lecture de runs Marvel, DC et indépendants — du kiosque VF aux intégrales.",
  stats: {
    seriesCount: 11,
    issuesRead: 84,
    reviewsCount: 19,
    thisYear: 62,
  },
  favoriteSlugs: [
    "ultimate-spider-man-2001",
    "batman-la-cour-des-hiboux",
    "invincible",
    "watchmen",
  ],
};

export const STATUS_META: Record<
  ReadingStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  READING: {
    label: "En cours",
    dotClass: "bg-[var(--status-reading)]",
    badgeClass:
      "bg-[var(--status-reading-bg)] text-[var(--status-reading)] border border-[var(--status-reading)]/25",
  },
  COMPLETED: {
    label: "Terminé",
    dotClass: "bg-[var(--status-done)]",
    badgeClass:
      "bg-[var(--status-done-bg)] text-[var(--status-done)] border border-[var(--status-done)]/25",
  },
  PLAN_TO_READ: {
    label: "À lire",
    dotClass: "bg-[var(--text-subtle)]",
    badgeClass:
      "bg-white/[0.05] text-[var(--text-muted)] border border-white/[0.08]",
  },
  ON_HOLD: {
    label: "En pause",
    dotClass: "bg-[var(--accent)]",
    badgeClass:
      "bg-[var(--accent-tint)] text-[var(--accent)] border border-[var(--accent)]/25",
  },
  DROPPED: {
    label: "Abandonné",
    dotClass: "bg-[var(--status-danger)]",
    badgeClass:
      "bg-[var(--status-danger-bg)] text-[var(--status-danger)] border border-[var(--status-danger)]/25",
  },
};

function buildUltimateSpiderManIssues(): ComicIssueItem[] {
  const titles = [
    "Pouvoirs et responsabilités (1)",
    "Douleurs de croissance",
    "Apprentissage",
    "Le Bouffon Vert",
    "Vie publique",
    "Double vie",
    "Le Caïd entre en scène",
    "Révélations",
    "Sous pression",
    "L'ombre d'Osborn",
    "Kraven le Chasseur",
    "Docteur Octopus",
    "Confessions",
    "Hérédité",
    "Venom — Partie 1",
    "Venom — Partie 2",
    "Irrésistible",
    "Chatte Noire",
    "Six contre Un",
    "Carnage",
    "Hollywood",
    "Superstars",
    "Silver Sable",
    "La Saga du Clone (1)",
  ];

  const palettes: Array<[string, string]> = [
    ["#7F1D1D", "#18181B"],
    ["#991B1B", "#172554"],
    ["#1E3A8A", "#7F1D1D"],
    ["#14532D", "#18181B"],
    ["#7C2D12", "#18181B"],
    ["#27272A", "#7F1D1D"],
  ];

  const presetRatings: Record<number, number> = {
    1: 4.5,
    2: 4.0,
    3: 4.5,
    4: 5.0,
    5: 4.0,
    6: 3.5,
    7: 4.5,
    8: 4.0,
    10: 4.5,
    12: 5.0,
    15: 5.0,
    16: 4.5,
    18: 4.0,
  };

  const presetReviews: Record<number, { text: string; spoiler: boolean }> = {
    1: {
      text: "Excellente entrée en matière : l'écriture moderne de Bendis rend la lecture immédiate sans avoir besoin de connaître la continuité classique.",
      spoiler: false,
    },
    4: {
      text: "La confrontation au lycée et le trait nerveux de Bagley sur le Bouffon Vert donnent au run sa véritable identité.",
      spoiler: false,
    },
    12: {
      text: "Octopus est remarquablement mis en scène. ||La séquence dans le laboratoire avec Justin Hammer installe une vraie tension.||",
      spoiler: true,
    },
    15: {
      text: "L'arc Venom démarre sur un très bon rythme, la relation entre Peter et Eddie est bien construite.",
      spoiler: false,
    },
  };

  return titles.map((title, idx) => {
    const num = idx + 1;
    const isRead = num <= 18;
    const rev = presetReviews[num];
    return {
      id: `usm-${num}`,
      number: num,
      label: `N°${num}`,
      title,
      releaseYear: 2001 + Math.floor(idx / 6),
      palette: palettes[idx % palettes.length],
      isRead,
      userRating: isRead ? (presetRatings[num] ?? null) : null,
      userShortReview: rev?.text ?? "",
      userHasSpoilers: rev?.spoiler ?? false,
      memberReviews:
        num === 4
          ? [
              {
                username: "alex",
                displayName: "Alex",
                initials: "AL",
                rating: 4.5,
                shortReview:
                  "Le premier vrai tournant de la série, le rythme s'accélère nettement à partir d'ici.",
                hasSpoilers: false,
                readAt: "Il y a 3 jours",
                likes: 3,
                dislikes: 0,
              },
            ]
          : num === 12
            ? [
                {
                  username: "maya",
                  displayName: "Maya",
                  initials: "MA",
                  rating: 5.0,
                  shortReview:
                    "Le meilleur numéro de cette première partie. ||Le cliffhanger final est redoutable.||",
                  hasSpoilers: true,
                  readAt: "Hier",
                  likes: 4,
                  dislikes: 1,
                },
              ]
            : [],
    };
  });
}

export const COMICS: ComicItem[] = [
  {
    slug: "ultimate-spider-man-2001",
    title: "Ultimate Spider-Man (2001)",
    frenchTitle: "Ultimate Spider-Man — Kiosque VF",
    type: "SERIES",
    publisher: "Marvel / Panini VF",
    startYear: 2001,
    endYear: 2009,
    creators: ["Brian Michael Bendis", "Mark Bagley"],
    editionLabel: "Kiosque VF (70 n°)",
    defaultTotalUnits: 70,
    synopsis:
      "La réinvention moderne des origines de Peter Parker. Conçue comme une porte d'entrée autonome dans l'univers Spider-Man, avec une narration feuilletonnante, des dialogues précis et des arcs emblématiques du N°1 au N°70.",
    palette: ["#8B1A1A", "#141418"],
    accentStrip: "#DC2626",
    communityAvgRating: 4.5,
    userEntry: {
      status: "READING",
      progress: 18,
      customTotalUnits: 70,
      freeRating: 4.5,
      reviewBody:
        "Point d'entrée remarquablement maîtrisé. Les dialogues de Bendis sonnent juste et le découpage dynamique de Bagley rend chaque numéro très fluide. ||L'arc du Bouffon Vert puis l'arrivée d'Octopus placent le niveau très haut dès le début.||",
      hasSpoilers: true,
      isLiked: true,
    },
    memberProgress: [
      {
        username: "hugo",
        displayName: "Hugo",
        initials: "HU",
        status: "READING",
        progress: 18,
        totalUnits: 70,
        rating: 4.5,
        issueAvg: 4.4,
      },
      {
        username: "maya",
        displayName: "Maya",
        initials: "MA",
        status: "READING",
        progress: 24,
        totalUnits: 70,
        rating: 5.0,
        issueAvg: 4.6,
      },
      {
        username: "alex",
        displayName: "Alex",
        initials: "AL",
        status: "READING",
        progress: 12,
        totalUnits: 70,
        rating: 4.0,
        issueAvg: 4.2,
      },
      {
        username: "leo",
        displayName: "Léo",
        initials: "LE",
        status: "PLAN_TO_READ",
        progress: 0,
        totalUnits: 70,
        rating: null,
        issueAvg: null,
      },
    ],
    reviews: [
      {
        id: "rev-usm-1",
        username: "maya",
        displayName: "Maya",
        initials: "MA",
        rating: 5.0,
        issueAvg: 4.6,
        status: "READING",
        progressLabel: "24 / 70",
        date: "Il y a 2 jours",
        body: "Même en connaissant les origines par les adaptations cinéma, Bendis prend le temps de donner une vraie épaisseur à Peter, Mary Jane et Tante May. Très difficile de poser le numéro suivant.",
        hasSpoilers: false,
        likes: 5,
        dislikes: 0,
        comments: 2,
      },
      {
        id: "rev-usm-2",
        username: "alex",
        displayName: "Alex",
        initials: "AL",
        rating: 4.0,
        issueAvg: 4.2,
        status: "READING",
        progressLabel: "12 / 70",
        date: "Il y a 5 jours",
        body: "Très solide dans l'ensemble. Quelques numéros de transition un peu plus lents autour du N°6, mais la montée en tension avec le Caïd et Osborn rattrape largement.",
        hasSpoilers: false,
        likes: 2,
        dislikes: 1,
        comments: 1,
      },
    ],
    issues: buildUltimateSpiderManIssues(),
  },
  {
    slug: "batman-la-cour-des-hiboux",
    title: "Batman : La Cour des Hiboux",
    frenchTitle: "Batman — La Cour des Hiboux (New 52)",
    type: "SERIES",
    publisher: "DC / Urban Comics",
    startYear: 2011,
    endYear: 2016,
    creators: ["Scott Snyder", "Greg Capullo"],
    editionLabel: "Série VF (10 tomes)",
    defaultTotalUnits: 10,
    synopsis:
      "Bruce Wayne pensait connaître chaque recoin de Gotham City. Lorsqu'une société secrète séculaire sort de l'ombre, Batman se retrouve traqué dans sa propre ville.",
    palette: ["#27272A", "#0E0E11"],
    accentStrip: "#F5B727",
    communityAvgRating: 4.6,
    userEntry: {
      status: "COMPLETED",
      progress: 10,
      customTotalUnits: 10,
      freeRating: 4.5,
      reviewBody:
        "Le dessin de Greg Capullo installe une atmosphère gothique et oppressante à Gotham. Les deux premiers tomes consacrés à la Cour des Hiboux restent incontournables.",
      hasSpoilers: false,
      isLiked: true,
    },
    memberProgress: [
      {
        username: "hugo",
        displayName: "Hugo",
        initials: "HU",
        status: "COMPLETED",
        progress: 10,
        totalUnits: 10,
        rating: 4.5,
        issueAvg: 4.4,
      },
      {
        username: "leo",
        displayName: "Léo",
        initials: "LE",
        status: "READING",
        progress: 4,
        totalUnits: 10,
        rating: 4.5,
        issueAvg: 4.5,
      },
    ],
    reviews: [],
    issues: Array.from({ length: 10 }, (_, idx) => ({
      id: `bat-${idx + 1}`,
      number: idx + 1,
      label: `Tome ${idx + 1}`,
      title:
        idx === 0
          ? "La Cour des Hiboux"
          : idx === 1
            ? "La Nuit des Hiboux"
            : idx === 2
              ? "Le Deuil de la Famille"
              : `Arc #${idx + 1}`,
      releaseYear: 2012 + Math.floor(idx / 2),
      palette: ["#27272A", "#111114"],
      isRead: true,
      userRating: idx < 2 ? 5.0 : 4.0,
      userShortReview:
        idx === 0
          ? "La séquence du labyrinthe et sa mise en page inversée sont particulièrement réussies."
          : "",
      userHasSpoilers: false,
      memberReviews: [],
    })),
  },
  {
    slug: "invincible",
    title: "Invincible",
    frenchTitle: "Invincible — Intégrale VF",
    type: "SERIES",
    publisher: "Image / Delcourt",
    startYear: 2003,
    endYear: 2018,
    creators: ["Robert Kirkman", "Ryan Ottley", "Cory Walker"],
    editionLabel: "Série VF (144 n°)",
    defaultTotalUnits: 144,
    synopsis:
      "Mark Grayson mène une existence presque ordinaire, à un détail près : son père est le super-héros le plus puissant de la planète. Une fresque super-héroïque complète avec un vrai début et une vraie fin.",
    palette: ["#0369A1", "#18181B"],
    accentStrip: "#38BDF8",
    communityAvgRating: 4.8,
    userEntry: {
      status: "READING",
      progress: 42,
      customTotalUnits: 144,
      freeRating: 5.0,
      reviewBody:
        "Aucun remplissage et des conséquences durables sur toute la série. Le passage à l'échelle de la narration force le respect.",
      hasSpoilers: false,
      isLiked: true,
    },
    memberProgress: [
      {
        username: "hugo",
        displayName: "Hugo",
        initials: "HU",
        status: "READING",
        progress: 42,
        totalUnits: 144,
        rating: 5.0,
        issueAvg: 4.7,
      },
      {
        username: "alex",
        displayName: "Alex",
        initials: "AL",
        status: "COMPLETED",
        progress: 144,
        totalUnits: 144,
        rating: 5.0,
        issueAvg: 4.8,
      },
    ],
    reviews: [],
    issues: Array.from({ length: 12 }, (_, idx) => ({
      id: `inv-${idx + 1}`,
      number: idx + 1,
      label: `N°${idx + 1}`,
      title: `Chapitre ${idx + 1}`,
      releaseYear: 2003 + Math.floor(idx / 6),
      palette: ["#075985", "#141417"],
      isRead: true,
      userRating: idx === 11 ? 5.0 : 4.5,
      userShortReview: "",
      userHasSpoilers: false,
      memberReviews: [],
    })),
  },
  {
    slug: "watchmen",
    title: "Watchmen",
    frenchTitle: "Watchmen — Les Gardiens",
    type: "GRAPHIC_NOVEL",
    publisher: "DC / Urban Comics",
    startYear: 1986,
    endYear: 1987,
    creators: ["Alan Moore", "Dave Gibbons"],
    editionLabel: "Intégrale (12 chap.)",
    defaultTotalUnits: 12,
    synopsis:
      "Dans une Amérique uchronique au bord de la guerre nucléaire, le meurtre d'un ancien justicier pousse Rorschach à enquêter sur un complot qui menace l'humanité.",
    palette: ["#854D0E", "#121215"],
    accentStrip: "#EAB308",
    communityAvgRating: 4.9,
    userEntry: {
      status: "COMPLETED",
      progress: 12,
      customTotalUnits: 12,
      freeRating: 5.0,
      reviewBody:
        "Chaque planche est construite au millimètre. Le chapitre dédié au Dr Manhattan reste un sommet de narration graphique.",
      hasSpoilers: false,
      isLiked: true,
    },
    memberProgress: [
      {
        username: "hugo",
        displayName: "Hugo",
        initials: "HU",
        status: "COMPLETED",
        progress: 12,
        totalUnits: 12,
        rating: 5.0,
        issueAvg: 4.9,
      },
      {
        username: "maya",
        displayName: "Maya",
        initials: "MA",
        status: "COMPLETED",
        progress: 12,
        totalUnits: 12,
        rating: 4.5,
        issueAvg: 4.6,
      },
      {
        username: "leo",
        displayName: "Léo",
        initials: "LE",
        status: "PLAN_TO_READ",
        progress: 0,
        totalUnits: 12,
        rating: null,
        issueAvg: null,
      },
    ],
    reviews: [],
    issues: Array.from({ length: 12 }, (_, idx) => ({
      id: `wm-${idx + 1}`,
      number: idx + 1,
      label: `Ch. ${idx + 1}`,
      title: `Chapitre ${idx + 1}`,
      releaseYear: 1986,
      palette: ["#713F12", "#141417"],
      isRead: true,
      userRating: idx === 3 ? 5.0 : 4.5,
      userShortReview: "",
      userHasSpoilers: false,
      memberReviews: [],
    })),
  },
  {
    slug: "spider-man-blue",
    title: "Spider-Man : Bleu",
    frenchTitle: "Spider-Man : Bleu",
    type: "ONESHOT",
    publisher: "Marvel / Panini VF",
    startYear: 2002,
    creators: ["Jeph Loeb", "Tim Sale"],
    editionLabel: "Mini-série (6 n°)",
    defaultTotalUnits: 6,
    synopsis:
      "Un 14 février, Peter Parker enregistre sur cassette ses souvenirs de la période où il est tombé amoureux de Gwen Stacy. Un récit mélancolique, lumineux et intemporel.",
    palette: ["#1D4ED8", "#121218"],
    accentStrip: "#60A5FA",
    communityAvgRating: 4.7,
    userEntry: {
      status: "PLAN_TO_READ",
      progress: 0,
      customTotalUnits: 6,
      freeRating: null,
      reviewBody: "",
      hasSpoilers: false,
      isLiked: false,
    },
    memberProgress: [
      {
        username: "maya",
        displayName: "Maya",
        initials: "MA",
        status: "COMPLETED",
        progress: 6,
        totalUnits: 6,
        rating: 5.0,
        issueAvg: 4.8,
      },
    ],
    reviews: [],
    issues: Array.from({ length: 6 }, (_, idx) => ({
      id: `smb-${idx + 1}`,
      number: idx + 1,
      label: `N°${idx + 1}`,
      title: `Partie ${idx + 1}`,
      releaseYear: 2002,
      palette: ["#1E40AF", "#121215"],
      isRead: false,
      userRating: null,
      userShortReview: "",
      userHasSpoilers: false,
      memberReviews: [],
    })),
  },
  {
    slug: "saga",
    title: "Saga",
    frenchTitle: "Saga (Urban Indies)",
    type: "SERIES",
    publisher: "Image / Urban Comics",
    startYear: 2012,
    creators: ["Brian K. Vaughan", "Fiona Staples"],
    editionLabel: "Tomes VF (12 tomes)",
    defaultTotalUnits: 12,
    synopsis:
      "Deux soldats issus de peuples galactiques ennemis tombent amoureux et fuient à travers l'univers avec leur nouveau-né. Un space-opera audacieux, mordant et sans compromis.",
    palette: ["#1E3A5F", "#121215"],
    accentStrip: "#38BDF8",
    communityAvgRating: 4.4,
    userEntry: {
      status: "ON_HOLD",
      progress: 3,
      customTotalUnits: 12,
      freeRating: 4.0,
      reviewBody: "",
      hasSpoilers: false,
      isLiked: false,
    },
    memberProgress: [
      {
        username: "hugo",
        displayName: "Hugo",
        initials: "HU",
        status: "ON_HOLD",
        progress: 3,
        totalUnits: 12,
        rating: 4.0,
        issueAvg: 4.2,
      },
      {
        username: "alex",
        displayName: "Alex",
        initials: "AL",
        status: "READING",
        progress: 6,
        totalUnits: 12,
        rating: 4.5,
        issueAvg: 4.5,
      },
    ],
    reviews: [],
    issues: Array.from({ length: 12 }, (_, idx) => ({
      id: `saga-${idx + 1}`,
      number: idx + 1,
      label: `Tome ${idx + 1}`,
      title: `Tome ${idx + 1}`,
      releaseYear: 2013 + idx,
      palette: ["#1E3A5F", "#121215"],
      isRead: idx < 3,
      userRating: idx < 3 ? 4.0 : null,
      userShortReview: "",
      userHasSpoilers: false,
      memberReviews: [],
    })),
  },
];

export const ACTIVITY_FEED: ActivityFeedItem[] = [
  {
    id: "act-1",
    username: "maya",
    displayName: "Maya",
    initials: "MA",
    comicSlug: "ultimate-spider-man-2001",
    comicTitle: "Ultimate Spider-Man (2001)",
    comicPalette: ["#8B1A1A", "#141418"],
    comicAccent: "#DC2626",
    comicPublisher: "Marvel / Panini VF",
    actionLabel: "a noté le numéro",
    issueBadge: "N°12",
    rating: 5.0,
    reviewExcerpt:
      "Le meilleur numéro de cette première partie. ||Le cliffhanger final avec Octopus donne immédiatement envie d'enchaîner sur le 13.||",
    hasSpoilers: true,
    timestamp: "Il y a 2 h",
    likes: 4,
    dislikes: 1,
    comments: 2,
  },
  {
    id: "act-2",
    username: "hugo",
    displayName: "Hugo",
    initials: "HU",
    comicSlug: "ultimate-spider-man-2001",
    comicTitle: "Ultimate Spider-Man (2001)",
    comicPalette: ["#8B1A1A", "#141418"],
    comicAccent: "#DC2626",
    comicPublisher: "Marvel / Panini VF",
    actionLabel: "a avancé au N°18 / 70 et mis à jour sa critique",
    rating: 4.5,
    reviewExcerpt:
      "Point d'entrée remarquablement maîtrisé. Les dialogues de Bendis sonnent juste et le découpage dynamique de Bagley rend chaque numéro très fluide.",
    hasSpoilers: false,
    timestamp: "Hier",
    likes: 5,
    dislikes: 0,
    comments: 3,
  },
  {
    id: "act-3",
    username: "alex",
    displayName: "Alex",
    initials: "AL",
    comicSlug: "invincible",
    comicTitle: "Invincible",
    comicPalette: ["#0369A1", "#18181B"],
    comicAccent: "#38BDF8",
    comicPublisher: "Image / Delcourt",
    actionLabel: "a terminé la série (144 / 144)",
    rating: 5.0,
    reviewExcerpt:
      "Une fresque maîtrisée du premier au dernier numéro. ||L'épilogue conclut l'ensemble des arcs avec une justesse rare.||",
    hasSpoilers: true,
    timestamp: "Il y a 3 jours",
    likes: 6,
    dislikes: 1,
    comments: 5,
  },
  {
    id: "act-4",
    username: "leo",
    displayName: "Léo",
    initials: "LE",
    comicSlug: "batman-la-cour-des-hiboux",
    comicTitle: "Batman : La Cour des Hiboux",
    comicPalette: ["#27272A", "#0E0E11"],
    comicAccent: "#F5B727",
    comicPublisher: "DC / Urban Comics",
    actionLabel: "a lu le Tome 4 / 10",
    rating: 4.5,
    reviewExcerpt:
      "La direction artistique de Capullo donne une identité visuelle marquante à Gotham.",
    hasSpoilers: false,
    timestamp: "Il y a 4 jours",
    likes: 2,
    dislikes: 0,
    comments: 1,
  },
];

export const SHARED_LISTS: SharedReadingList[] = [
  {
    slug: "par-ou-commencer-spider-man",
    title: "Par où commencer Spider-Man",
    description:
      "Un parcours structuré pour découvrir l'univers de Peter Parker sans avoir à naviguer dans soixante ans de continuité.",
    isOrdered: true,
    isCollaborative: true,
    creators: ["Hugo", "Maya"],
    items: [
      {
        position: 1,
        comicSlug: "ultimate-spider-man-2001",
        note: "La porte d'entrée de référence : lecture suivie du N°1 au N°70 VF.",
        completedBy: [],
      },
      {
        position: 2,
        comicSlug: "spider-man-blue",
        note: "Récit court et poignant, idéal en parenthèse après l'arc Venom.",
        completedBy: ["MA"],
      },
    ],
  },
  {
    slug: "les-incontournables-comicslarp",
    title: "Les incontournables",
    description:
      "Sélection de classiques essentiels (DC, Marvel, Indé) pour bâtir des bases solides.",
    isOrdered: true,
    isCollaborative: true,
    creators: ["Hugo", "Alex", "Léo"],
    items: [
      {
        position: 1,
        comicSlug: "watchmen",
        note: "Œuvre fondatrice en 12 chapitres, dense et ciselée.",
        completedBy: ["HU", "MA"],
      },
      {
        position: 2,
        comicSlug: "batman-la-cour-des-hiboux",
        note: "Le point d'entrée moderne le plus efficace sur Batman.",
        completedBy: ["HU"],
      },
      {
        position: 3,
        comicSlug: "invincible",
        note: "Une saga super-héroïque complète au rythme soutenu.",
        completedBy: ["AL"],
      },
      {
        position: 4,
        comicSlug: "saga",
        note: "Un space-opera indépendant audacieux pour sortir des super-héros.",
        completedBy: [],
      },
    ],
  },
];

export function getComicBySlug(slug: string): ComicItem | undefined {
  return COMICS.find((c) => c.slug === slug);
}
