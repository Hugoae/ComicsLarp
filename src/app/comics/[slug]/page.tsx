import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { getComicDetailBySlug } from "@/lib/data/queries";
import { SeriesDetailClient } from "@/components/comics/series-detail-client";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const comic = await getComicDetailBySlug(slug, null);
  if (!comic) return { title: "Introuvable" };

  return {
    title: comic.title,
    description: comic.synopsis,
  };
}

export default async function ComicDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const currentUser = await getCurrentUser();
  const comic = await getComicDetailBySlug(slug, currentUser);
  if (!comic) notFound();

  return (
    <SeriesDetailClient
      comic={comic}
      currentUsername={currentUser?.username ?? "hugo"}
      currentDisplayName={currentUser?.displayName ?? "Hugo"}
      currentInitials={currentUser?.initials ?? "HU"}
    />
  );
}
