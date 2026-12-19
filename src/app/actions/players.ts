"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Player } from "@/lib/types";

const playerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama pemain wajib diisi.")
    .max(50, "Nama pemain maksimal 50 karakter."),
  nickname: z
    .string()
    .trim()
    .max(20, "Nama panggilan maksimal 20 karakter.")
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
});

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export async function createPlayerAction(input: {
  name: string;
  nickname?: string;
}): Promise<ActionResult<Player>> {
  try {
    const user = await requireAdmin();
    const parsed = playerSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Data pemain tidak valid." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("players")
      .insert({
        owner_id: user.id,
        name: parsed.data.name,
        nickname: parsed.data.nickname,
      })
      .select("id, name, nickname, is_active, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: `Pemain "${parsed.data.name}" sudah terdaftar.` };
      }
      return { ok: false, error: error.message };
    }

    revalidatePath("/players");
    revalidatePath("/tournaments/new");
    return { ok: true, data: data as Player };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menambah pemain." };
  }
}

export async function updatePlayerAction(input: {
  id: string;
  name: string;
  nickname?: string;
}): Promise<ActionResult<Player>> {
  try {
    await requireAdmin();
    const idSchema = z.string().uuid("ID pemain tidak valid.");
    if (!idSchema.safeParse(input.id).success) {
      return { ok: false, error: "ID pemain tidak valid." };
    }

    const parsed = playerSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Data pemain tidak valid." };
    }

    const supabase = await createClient();
    const { data, error } = await supabase
      .from("players")
      .update({
        name: parsed.data.name,
        nickname: parsed.data.nickname,
      })
      .eq("id", input.id)
      .select("id, name, nickname, is_active, created_at")
      .single();

    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: `Nama "${parsed.data.name}" sudah dipakai pemain lain.` };
      }
      return { ok: false, error: error.message };
    }

    revalidatePath("/players");
    revalidatePath("/tournaments");
    revalidatePath("/recap");
    revalidatePath("/");
    return { ok: true, data: data as Player };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal mengubah pemain." };
  }
}

export async function togglePlayerActiveAction(input: {
  id: string;
  isActive: boolean;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("players")
      .update({ is_active: input.isActive })
      .eq("id", input.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/players");
    revalidatePath("/tournaments/new");
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengubah status pemain.",
    };
  }
}
