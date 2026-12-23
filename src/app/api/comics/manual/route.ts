import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { isAuthConfigured, isDatabaseConfigured, slugify } from "@/lib/env";
import { getCurrentUser } from "@/lib/auth";
import { uploadCoverBufferToR2 } from "@/lib/r2";

const manualComicSchema = z.object({
  title: z.string().trim().min(1, "Le titre est requis").max(200),
  frenchTitle: z.string().trim().max(200).optional(),
  publisher: z.string().trim().max(120).optional(),
  startYear: z.coerce.number().int().min(1900).max(2100).optional(),
  type: z.enum(["SERIES", "GRAPHIC_NOVEL", "VOLUME", "ONESHOT"]).default("SERIES"),
  defaultTotalUnits: z.coerce.number().int().min(1).max(1000).default(1),
  creators: z.string().trim().max(300).optional(),
  synopsis: z.string().trim().max(5000).optional(),
});

export async function POST(request: Request) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Base de données non configurée (DATABASE_URL manquant)." },
      { status: 503 }
    );
  }

  if (isAuthConfigured()) {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Connexion requise pour ajouter une fiche." },
        { status: 401 }
      );
    }
  }

  const formData = await request.formData();

  const rawPayload = {
    title: String(formData.get("title") ?? ""),
    frenchTitle: String(formData.get("frenchTitle") ?? "") || undefined,
    publisher: String(formData.get("publisher") ?? "") || undefined,
    startYear: formData.get("startYear")
      ? String(formData.get("startYear"))
      : undefined,
    type: String(formData.get("type") ?? "SERIES"),
    defaultTotalUnits: formData.get("defaultTotalUnits")
      ? String(formData.get("defaultTotalUnits"))
      : "1",
    creators: String(formData.get("creators") ?? "") || undefined,
    synopsis: String(formData.get("synopsis") ?? "") || undefined,
  };

  const parsed = manualComicSchema.safeParse(rawPayload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Champs invalides.", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const db = getDb();

  const baseSlug = slugify(
    input.startYear ? `${input.title}-${input.startYear}` : input.title
  );
  let slug = baseSlug || `comic-${Date.now()}`;
  const conflict = await db.comic.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (conflict) {
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  }

  // Optional cover upload compressed to WebP on Cloudflare R2
  let coverUrl: string | null = null;
  const file = formData.get("cover");
  if (file instanceof File && file.size > 0) {
    if (file.size > 8 * 1024 * 1024) {
      return NextResponse.json(
        { error: "L'image dépasse la limite de 8 Mo." },
        { status: 400 }
      );
    }
    const buf = Buffer.from(await file.arrayBuffer());
    coverUrl = await uploadCoverBufferToR2(buf, "covers", slug);
  }

  const creatorsList = input.creators
    ? input.creators
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean)
    : [];

  // Auto-generate issue slots for SERIES so the issue grid works immediately
  const issueSlotsCount =
    input.type === "SERIES" ? Math.min(input.defaultTotalUnits, 200) : 0;

  const created = await db.comic.create({
    data: {
      slug,
      type: input.type,
      title: input.title,
      frenchTitle: input.frenchTitle ?? null,
      publisher: input.publisher ?? null,
      startYear: input.startYear ?? null,
      synopsis: input.synopsis ?? null,
      creators: creatorsList,
      defaultTotalUnits: input.defaultTotalUnits,
      coverUrl,
      source: "MANUAL",
      issues:
        issueSlotsCount > 0
          ? {
              createMany: {
                data: Array.from({ length: issueSlotsCount }, (_, idx) => ({
                  issueNumber: String(idx + 1),
                  sortOrder: idx + 1,
                  title: `Numéro ${idx + 1}`,
                })),
              },
            }
          : undefined,
    },
    select: { id: true, slug: true },
  });

  return NextResponse.json({ id: created.id, slug: created.slug });
}
