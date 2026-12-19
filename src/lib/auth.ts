import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface AuthUser {
  id: string;
  email?: string;
}

/**
 * Verifikasi JWT lokal cepat (JWKS) + deduplikasi per request dengan React.cache().
 * Keamanan data tetap dijaga penuh oleh Row Level Security (auth.uid()) di PostgreSQL.
 */
export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    return null;
  }
  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : undefined,
  };
});

export async function requireAdmin(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Akses ditolak. Silakan login terlebih dahulu.");
  }
  return user;
}
