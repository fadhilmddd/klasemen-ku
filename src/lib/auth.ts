import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface AuthUser {
  id: string;
  email?: string;
}

/**
 * Cepat untuk UI Server Components: memverifikasi JWT via getClaims() dan
 * di-deduplikasi per request dengan React.cache().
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

/**
 * Ketat untuk mutasi (Server Actions): verifikasi langsung ke Supabase Auth server.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Akses ditolak. Silakan login sebagai Admin terlebih dahulu.");
  }
  return user;
}
