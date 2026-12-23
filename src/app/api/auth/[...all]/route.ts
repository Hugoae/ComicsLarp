import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

async function handle(request: Request, method: "GET" | "POST") {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured." },
      { status: 503 }
    );
  }
  const handlers = toNextJsHandler(getAuth());
  return method === "GET" ? handlers.GET(request) : handlers.POST(request);
}

export async function GET(request: Request) {
  return handle(request, "GET");
}

export async function POST(request: Request) {
  return handle(request, "POST");
}
