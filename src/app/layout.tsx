import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Rubik } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { isAuthConfigured } from "@/lib/env";

const bodyFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const displayFont = Rubik({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display-rubik",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ComicsLarp — Suivi de lecture et critiques comics",
    template: "%s · ComicsLarp",
  },
  description:
    "Suivez vos séries numéro par numéro, notez chaque parution, publiez vos critiques et organisez vos parcours de lecture comics.",
};

export const viewport: Viewport = {
  themeColor: "#0A0A0B",
  colorScheme: "dark",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentUser = await getCurrentUser();
  const authConfigured = isAuthConfigured();

  return (
    <html
      lang="fr"
      className={`dark ${bodyFont.variable} ${displayFont.variable}`}
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-dvh bg-[var(--bg)] text-[var(--text)] antialiased selection:bg-[var(--accent)] selection:text-[var(--on-accent)]">
        <AppShell
          currentUser={currentUser}
          authConfigured={authConfigured}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
