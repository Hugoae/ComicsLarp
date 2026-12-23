"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import {
  BarChart3,
  BookOpen,
  Compass,
  Home,
  ListOrdered,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  Search,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { CURRENT_USER } from "@/lib/mock-data";
import type { SessionUser } from "@/lib/auth";
import type { UnifiedSearchItem } from "@/app/api/comics/search/route";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { ComicCover } from "@/components/comics/comic-cover";

const DESKTOP_NAV = [
  { href: "/", label: "Accueil", icon: Home },
  { href: "/explore", label: "Explorer", icon: Compass },
  { href: "/lists", label: "Listes", icon: ListOrdered },
  { href: "/stats", label: "Stats", icon: BarChart3 },
];

interface AppShellProps {
  children: React.ReactNode;
  currentUser: SessionUser | null;
  authConfigured: boolean;
}

export function AppShell({
  children,
  currentUser,
  authConfigured,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<UnifiedSearchItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [openingKey, setOpeningKey] = React.useState<string | null>(null);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  React.useEffect(() => {
    if (!searchOpen) return;
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/comics/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          series?: UnifiedSearchItem[];
          editions?: UnifiedSearchItem[];
        };
        setResults([
          ...(data.series ?? []).slice(0, 5),
          ...(data.editions ?? []).slice(0, 5),
        ]);
      } catch {
        // Ignore abort errors
      } finally {
        setLoading(false);
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [query, searchOpen]);

  const handleOpenResult = async (item: UnifiedSearchItem) => {
    if (item.localSlug) {
      setSearchOpen(false);
      setQuery("");
      router.push(`/comics/${item.localSlug}`);
      return;
    }
    if (!item.importPayload) return;

    setOpeningKey(item.key);
    try {
      const res = await fetch("/api/comics/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.importPayload),
      });
      const data = (await res.json()) as { slug?: string };
      if (res.ok && data.slug) {
        setSearchOpen(false);
        setQuery("");
        router.push(`/comics/${data.slug}`);
      }
    } finally {
      setOpeningKey(null);
    }
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const profileHref = currentUser
    ? `/profile/${currentUser.username}`
    : authConfigured
      ? "/login"
      : `/profile/${CURRENT_USER.username}`;

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 h-[60px] border-b border-white/[0.08] bg-[var(--bg)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-full"
            >
              <span className="font-[family-name:var(--font-display)] text-[22px] font-extrabold tracking-[-0.03em] text-[var(--text)]">
                comics<span className="text-[var(--accent)]">larp</span>
              </span>
            </Link>

            <nav
              aria-label="Navigation principale"
              className="hidden md:flex items-center gap-1"
            >
              {DESKTOP_NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors",
                      active
                        ? "bg-[var(--surface-2)] text-[var(--text)] ring-1 ring-white/[0.09]"
                        : "text-[var(--text-muted)] hover:bg-white/[0.05] hover:text-[var(--text)]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-3.5 w-3.5",
                        active ? "text-[var(--accent)]" : "text-[var(--text-subtle)]"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-white/[0.09] bg-[var(--surface-1)] px-3 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-white/[0.18] hover:text-[var(--text)] cursor-pointer"
              aria-label="Rechercher un comic"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Rechercher…</span>
              <kbd className="hidden lg:inline-flex items-center rounded-full border border-white/[0.1] bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-subtle)]">
                ⌘&nbsp;K
              </kbd>
            </button>

            <Button
              variant="primary"
              size="sm"
              className="hidden md:inline-flex h-9 px-4"
              onClick={() => router.push("/explore")}
            >
              <Plus className="h-4 w-4 stroke-[2.5]" />
              <span>Ajouter</span>
            </Button>

            {currentUser ? (
              <div className="hidden md:flex items-center gap-1.5">
                <Link
                  href={`/profile/${currentUser.username}`}
                  aria-label={`Profil de ${currentUser.displayName}`}
                  title={currentUser.displayName}
                  className={cn(
                    "inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[var(--surface-2)] text-xs font-bold text-[var(--text)] ring-1 transition-all",
                    pathname.startsWith("/profile")
                      ? "ring-2 ring-[var(--accent)]"
                      : "ring-white/15 hover:ring-[var(--accent)]/80"
                  )}
                >
                  {currentUser.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={currentUser.avatarUrl}
                      alt={currentUser.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    currentUser.initials
                  )}
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Se déconnecter"
                  title="Se déconnecter"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-subtle)] transition-colors hover:bg-white/[0.06] hover:text-[var(--text)] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-full border border-white/[0.12] bg-[var(--surface-1)] px-3.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--accent)]"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Connexion</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 pb-24 md:pb-16">{children}</main>

      <footer className="hidden md:block border-t border-white/[0.07] py-6">
        <div className="mx-auto flex max-w-[1160px] items-center justify-between px-6 text-xs text-[var(--text-subtle)]">
          <p className="flex items-center gap-2">
            <BookOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>ComicsLarp — Suivi de lecture et critiques comics</span>
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigation mobile"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.09] bg-[var(--surface-1)]/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
          <MobileTab href="/" label="Accueil" icon={Home} active={isActive("/")} />
          <MobileTab
            href="/explore"
            label="Explorer"
            icon={Compass}
            active={isActive("/explore")}
          />

          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Rechercher un comic"
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] shadow-sm transition-transform active:scale-95 cursor-pointer"
            >
              <Plus className="h-5 w-5 stroke-[2.5]" />
            </button>
          </div>

          <MobileTab
            href="/lists"
            label="Listes"
            icon={ListOrdered}
            active={isActive("/lists")}
          />
          <MobileTab
            href={profileHref}
            label={currentUser ? "Profil" : "Compte"}
            icon={User}
            active={
              pathname.startsWith("/profile") || pathname.startsWith("/login")
            }
          />
        </div>
      </nav>

      {/* Unified Quick Search Modal (⌘K) */}
      <Dialog.Root open={searchOpen} onOpenChange={setSearchOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs" />
          <Dialog.Content className="fixed left-1/2 top-[12%] z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-2xl border border-white/[0.12] bg-[var(--surface-1)] shadow-2xl focus:outline-none">
            <Dialog.Title className="sr-only">
              Rechercher un comic
            </Dialog.Title>

            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && query.trim()) {
                    setSearchOpen(false);
                    router.push(
                      `/explore?q=${encodeURIComponent(query.trim())}`
                    );
                  }
                }}
                placeholder="Ultimate Spider-Man, Batman, Watchmen…"
                className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] focus:outline-none"
              />
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Fermer"
                  className="rounded-full p-1.5 text-[var(--text-subtle)] hover:bg-white/[0.07] hover:text-[var(--text)] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </Dialog.Close>
            </div>

            <div className="max-h-[380px] overflow-y-auto p-2.5">
              {!query.trim() ? (
                <p className="px-3 py-8 text-center text-xs text-[var(--text-subtle)]">
                  Tapez le nom d&apos;une série ou d&apos;un album pour l&apos;ouvrir
                  directement.
                </p>
              ) : loading ? (
                <div className="flex items-center justify-center gap-2 py-8 text-xs text-[var(--text-muted)]">
                  <Loader2 className="h-4 w-4 animate-spin text-[var(--accent)]" />
                  <span>Recherche…</span>
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="text-sm text-[var(--text-muted)]">
                    Aucun résultat pour « {query.trim()} ».
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(
                        `/explore?q=${encodeURIComponent(query.trim())}`
                      );
                    }}
                  >
                    Ouvrir dans Explorer
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.05]">
                  {results.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        disabled={Boolean(openingKey)}
                        onClick={() => handleOpenResult(item)}
                        className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-white/[0.05] cursor-pointer"
                      >
                        <div className="w-9 shrink-0">
                          <ComicCover
                            title={item.title}
                            coverUrl={item.coverUrl}
                            interactive={false}
                            className="rounded-md"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[var(--text)]">
                            {item.title}
                          </p>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {item.kind === "SERIES" ? "Série" : "Album"}
                            {item.publisher ? ` · ${item.publisher}` : ""}
                            {item.startYear ? ` · ${item.startYear}` : ""}
                          </p>
                        </div>
                        {openingKey === item.key && (
                          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function MobileTab({
  href,
  label,
  icon: Icon,
  active,
}: {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-semibold transition-colors",
        active ? "text-[var(--accent)]" : "text-[var(--text-subtle)]"
      )}
    >
      <Icon className="h-5 w-5" />
      <span>{label}</span>
    </Link>
  );
}
