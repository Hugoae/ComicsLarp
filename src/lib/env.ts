export function isDatabaseConfigured(): boolean {
  const dbUrl = process.env.DATABASE_URL;
  return Boolean(
    dbUrl &&
      !dbUrl.includes("YOUR_PASSWORD") &&
      !dbUrl.includes("YOUR_NEON") &&
      !dbUrl.includes("placeholder:placeholder")
  );
}

export function isDiscordOAuthConfigured(): boolean {
  return Boolean(
    process.env.DISCORD_CLIENT_ID &&
      process.env.DISCORD_CLIENT_SECRET &&
      process.env.BETTER_AUTH_SECRET
  );
}

export function isAuthConfigured(): boolean {
  return isDatabaseConfigured() && isDiscordOAuthConfigured();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}
