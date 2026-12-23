import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import crypto from "crypto";

function getR2Client(): {
  client: S3Client;
  bucket: string;
  publicBaseUrl: string;
} | null {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL;

  if (
    !accountId ||
    !accessKeyId ||
    !secretAccessKey ||
    !bucket ||
    !publicBaseUrl
  ) {
    return null;
  }

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  return {
    client,
    bucket,
    publicBaseUrl: publicBaseUrl.replace(/\/+$/, ""),
  };
}

export function isR2Configured(): boolean {
  return getR2Client() !== null;
}

/**
 * Compresses an image buffer to WebP (max 600x900 for 2:3 comic covers)
 * and uploads it to Cloudflare R2. Returns null if R2 is not configured.
 */
export async function uploadCoverBufferToR2(
  input: Buffer,
  folder: "covers" | "issues" | "avatars",
  keyPrefix: string
): Promise<string | null> {
  const r2 = getR2Client();
  if (!r2) return null;

  const isAvatar = folder === "avatars";
  const webpBuffer = await sharp(input)
    .rotate()
    .resize({
      width: isAvatar ? 256 : 600,
      height: isAvatar ? 256 : 900,
      fit: isAvatar ? "cover" : "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer();

  const hash = crypto.createHash("sha1").update(webpBuffer).digest("hex").slice(0, 10);
  const safePrefix = keyPrefix
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
  const key = `${folder}/${safePrefix}-${hash}.webp`;

  await r2.client.send(
    new PutObjectCommand({
      Bucket: r2.bucket,
      Key: key,
      Body: webpBuffer,
      ContentType: "image/webp",
      CacheControl: "public, max-age=31536000, immutable",
    })
  );

  return `${r2.publicBaseUrl}/${key}`;
}

/**
 * Downloads an external cover image (Metron, Comic Vine, Google Books),
 * converts it to WebP, and caches it on R2. Falls back to the original URL
 * when R2 is not configured or if downloading fails.
 */
export async function cacheExternalCoverToR2(
  externalUrl: string | null | undefined,
  folder: "covers" | "issues",
  keyPrefix: string
): Promise<string | null> {
  if (!externalUrl) return null;
  if (!isR2Configured()) return externalUrl;

  try {
    const res = await fetch(externalUrl, {
      headers: {
        "User-Agent": "ComicsLarp/0.1 (cover cache)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return externalUrl;

    const arrayBuffer = await res.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > 10 * 1024 * 1024) {
      return externalUrl;
    }

    const uploaded = await uploadCoverBufferToR2(
      Buffer.from(arrayBuffer),
      folder,
      keyPrefix
    );
    return uploaded ?? externalUrl;
  } catch (err) {
    console.warn("[r2] External cover cache fallback:", err);
    return externalUrl;
  }
}
