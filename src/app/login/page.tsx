import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { isAuthConfigured } from "@/lib/env";
import { LoginClient } from "@/components/auth/login-client";

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{ error?: string; next?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }

  const params = await searchParams;

  return (
    <LoginClient
      authConfigured={isAuthConfigured()}
      errorCode={params.error}
      nextPath={params.next ?? "/"}
    />
  );
}
