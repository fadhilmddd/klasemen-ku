"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { buildKnockoutBracket, getMatchWinnerId } from "@/lib/bracket";
import { generateRoundRobinPairs } from "@/lib/standings";
import { createClient } from "@/lib/supabase/server";
import type { TournamentFormat } from "@/lib/types";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

const createTournamentSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Judul turnamen wajib diisi.")
      .max(100, "Judul turnamen maksimal 100 karakter."),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal turnamen tidak valid."),
    format: z.enum(["group", "knockout"]).default("group"),
    playerIds: z.array(z.string().uuid()).min(2, "Pilih minimal 2 pemain."),
    autoGenerateSchedule: z.boolean().default(false),
  })
  .refine((data) => data.format !== "knockout" || data.playerIds.length <= 16, {
    message: "Format Knockout maksimal 16 pemain.",
    path: ["playerIds"],
  });

export async function createTournamentAction(input: {
  title: string;
  date: string;
  format?: TournamentFormat;
  playerIds: string[];
  autoGenerateSchedule: boolean;
}): Promise<ActionResult<{ id: string }>> {
  let createdId: string | null = null;

  try {
    const user = await requireAdmin();
    const uniquePlayerIds = Array.from(new Set(input.playerIds));
    const parsed = createTournamentSchema.safeParse({
      ...input,
      format: input.format ?? "group",
      playerIds: uniquePlayerIds,
    });

    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Data turnamen tidak valid." };
    }

    const supabase = await createClient();
    const isKnockout = parsed.data.format === "knockout";
    const tempBracket = isKnockout
      ? buildKnockoutBracket("00000000-0000-0000-0000-000000000000", parsed.data.playerIds)
      : null;

    const { data: tournament, error: tError } = await supabase
      .from("tournaments")
      .insert({
        title: parsed.data.title,
        date: parsed.data.date,
        status: "ongoing",
        format: parsed.data.format,
        knockout_size: tempBracket ? tempBracket.bracketSize : null,
        created_by: user.id,
      })
      .select("id")
      .single();

    if (tError || !tournament) {
      return { ok: false, error: tError?.message ?? "Gagal membuat turnamen." };
    }

    createdId = tournament.id;

    const tpRows = parsed.data.playerIds.map((playerId) => ({
      tournament_id: createdId!,
      player_id: playerId,
    }));

    const { error: tpError } = await supabase.from("tournament_players").insert(tpRows);
    if (tpError) {
      await supabase.from("tournaments").delete().eq("id", createdId);
      return { ok: false, error: `Gagal menambahkan peserta: ${tpError.message}` };
    }

    if (isKnockout) {
      const { matches: bracketRows } = buildKnockoutBracket(createdId!, parsed.data.playerIds);
      const { error: bError } = await supabase.from("matches").insert(bracketRows);
      if (bError) {
        await supabase.from("tournaments").delete().eq("id", createdId);
        return { ok: false, error: `Gagal membuat bagan Knockout: ${bError.message}` };
      }
    } else if (parsed.data.autoGenerateSchedule) {
      const pairs = generateRoundRobinPairs(parsed.data.playerIds, 1);
      if (pairs.length > 0) {
        const matchRows = pairs.map((pair) => ({
          tournament_id: createdId!,
          home_player_id: pair.home_player_id,
          away_player_id: pair.away_player_id,
          stage: "group" as const,
          round: pair.round,
        }));
        const { error: mError } = await supabase.from("matches").insert(matchRows);
        if (mError) {
          return {
            ok: false,
            error: `Turnamen dibuat, tapi jadwal gagal di-generate: ${mError.message}`,
          };
        }
      }
    }

    revalidatePath("/dashboard");
    revalidatePath("/tournaments");
    revalidatePath("/recap");
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal membuat turnamen." };
  }

  redirect(`/tournaments/${createdId}`);
}

const updateTournamentSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1, "Judul wajib diisi.").max(100, "Maksimal 100 karakter."),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
});

export async function updateTournamentAction(input: {
  id: string;
  title: string;
  date: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = updateTournamentSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("tournaments")
      .update({
        title: parsed.data.title,
        date: parsed.data.date,
      })
      .eq("id", parsed.data.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${parsed.data.id}`);
    revalidatePath("/recap");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal mengubah turnamen." };
  }
}

export async function toggleTournamentStatusAction(input: {
  id: string;
  status: "ongoing" | "completed";
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("tournaments")
      .update({ status: input.status })
      .eq("id", input.id);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${input.id}`);
    revalidatePath("/recap");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal mengubah status." };
  }
}

export async function deleteTournamentAction(
  id: string,
  shouldRedirect = true
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("tournaments").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath("/recap");
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menghapus turnamen." };
  }

  if (shouldRedirect) {
    redirect("/tournaments");
  }
  return { ok: true };
}

export async function addParticipantToTournamentAction(input: {
  tournamentId: string;
  playerId: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase.from("tournament_players").insert({
      tournament_id: input.tournamentId,
      player_id: input.playerId,
    });

    if (error) {
      if (error.code === "23505") {
        return { ok: false, error: "Pemain sudah terdaftar di turnamen ini." };
      }
      return { ok: false, error: error.message };
    }

    revalidatePath(`/tournaments/${input.tournamentId}`);
    revalidatePath("/tournaments");
    revalidatePath("/recap");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menambah peserta." };
  }
}

const createMatchSchema = z
  .object({
    tournamentId: z.string().uuid(),
    homePlayerId: z.string().uuid("Pilih pemain Home."),
    awayPlayerId: z.string().uuid("Pilih pemain Away."),
    homeScore: z.number().int().min(0).max(99).nullable(),
    awayScore: z.number().int().min(0).max(99).nullable(),
  })
  .refine((data) => data.homePlayerId !== data.awayPlayerId, {
    message: "Pemain Home dan Away harus berbeda.",
  })
  .refine(
    (data) =>
      (data.homeScore === null && data.awayScore === null) ||
      (data.homeScore !== null && data.awayScore !== null),
    {
      message: "Isi kedua skor atau kosongkan keduanya.",
    }
  );

export async function createMatchAction(input: {
  tournamentId: string;
  homePlayerId: string;
  awayPlayerId: string;
  homeScore: number | null;
  awayScore: number | null;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = createMatchSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Data match tidak valid." };
    }

    const hasScore = parsed.data.homeScore !== null && parsed.data.awayScore !== null;
    const supabase = await createClient();
    const { error } = await supabase.from("matches").insert({
      tournament_id: parsed.data.tournamentId,
      home_player_id: parsed.data.homePlayerId,
      away_player_id: parsed.data.awayPlayerId,
      home_score: parsed.data.homeScore,
      away_score: parsed.data.awayScore,
      round: null,
      played_at: hasScore ? new Date().toISOString() : null,
    });

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${parsed.data.tournamentId}`);
    revalidatePath("/recap");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menambah match." };
  }
}

export async function generateScheduleAction(tournamentId: string): Promise<ActionResult<{ count: number }>> {
  try {
    await requireAdmin();
    const supabase = await createClient();

    const [tpRes, matchesRes] = await Promise.all([
      supabase
        .from("tournament_players")
        .select("player_id")
        .eq("tournament_id", tournamentId),
      supabase
        .from("matches")
        .select("round")
        .eq("tournament_id", tournamentId),
    ]);

    if (tpRes.error) return { ok: false, error: tpRes.error.message };
    if (matchesRes.error) return { ok: false, error: matchesRes.error.message };

    const playerIds = (tpRes.data ?? []).map((row) => row.player_id);
    if (playerIds.length < 2) {
      return { ok: false, error: "Minimal butuh 2 peserta untuk generate jadwal." };
    }

    const maxRound = (matchesRes.data ?? []).reduce(
      (max, m) => (typeof m.round === "number" && m.round > max ? m.round : max),
      0
    );

    const pairs = generateRoundRobinPairs(playerIds, maxRound + 1);
    const matchRows = pairs.map((pair) => ({
      tournament_id: tournamentId,
      home_player_id: pair.home_player_id,
      away_player_id: pair.away_player_id,
      round: pair.round,
    }));

    const { error: insertError } = await supabase.from("matches").insert(matchRows);
    if (insertError) return { ok: false, error: insertError.message };

    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${tournamentId}`);
    revalidatePath("/recap");
    return { ok: true, data: { count: matchRows.length } };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal generate jadwal." };
  }
}

const updateScoreSchema = z
  .object({
    matchId: z.string().uuid(),
    tournamentId: z.string().uuid(),
    homeScore: z.number().int().min(0).max(99).nullable(),
    awayScore: z.number().int().min(0).max(99).nullable(),
    homePenalties: z.number().int().min(0).max(99).nullable().optional(),
    awayPenalties: z.number().int().min(0).max(99).nullable().optional(),
  })
  .refine(
    (data) =>
      (data.homeScore === null && data.awayScore === null) ||
      (data.homeScore !== null && data.awayScore !== null),
    {
      message: "Isi kedua skor atau reset keduanya.",
    }
  );

export async function updateMatchScoreAction(input: {
  matchId: string;
  tournamentId: string;
  homeScore: number | null;
  awayScore: number | null;
  homePenalties?: number | null;
  awayPenalties?: number | null;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = updateScoreSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: parsed.error.issues[0]?.message ?? "Skor tidak valid." };
    }

    const supabase = await createClient();

    // Ambil detail match untuk cek apakah knockout & punya next_match_id
    const { data: existingMatch, error: fetchError } = await supabase
      .from("matches")
      .select(
        "id, stage, home_player_id, away_player_id, next_match_id, next_match_slot"
      )
      .eq("id", parsed.data.matchId)
      .eq("tournament_id", parsed.data.tournamentId)
      .single();

    if (fetchError || !existingMatch) {
      return { ok: false, error: fetchError?.message ?? "Pertandingan tidak ditemukan." };
    }

    const hasScore = parsed.data.homeScore !== null && parsed.data.awayScore !== null;
    const isKnockout = existingMatch.stage === "knockout";
    const isDraw = hasScore && parsed.data.homeScore === parsed.data.awayScore;

    let homePenalties: number | null = null;
    let awayPenalties: number | null = null;

    if (isKnockout && hasScore && isDraw) {
      homePenalties = parsed.data.homePenalties ?? null;
      awayPenalties = parsed.data.awayPenalties ?? null;
      if (homePenalties === null || awayPenalties === null) {
        return {
          ok: false,
          error: "Skor seri di fase Knockout wajib isi skor Adu Penalti.",
        };
      }
      if (homePenalties === awayPenalties) {
        return {
          ok: false,
          error: "Skor Adu Penalti tidak boleh seri.",
        };
      }
    }

    const { error } = await supabase
      .from("matches")
      .update({
        home_score: parsed.data.homeScore,
        away_score: parsed.data.awayScore,
        home_penalties: homePenalties,
        away_penalties: awayPenalties,
        played_at: hasScore ? new Date().toISOString() : null,
      })
      .eq("id", parsed.data.matchId)
      .eq("tournament_id", parsed.data.tournamentId);

    if (error) return { ok: false, error: error.message };

    // Auto-advance pemenang ke slot match ronde berikutnya (jika knockout)
    if (isKnockout && existingMatch.next_match_id && existingMatch.next_match_slot) {
      const winnerId = hasScore
        ? getMatchWinnerId({
            home_player_id: existingMatch.home_player_id,
            away_player_id: existingMatch.away_player_id,
            home_score: parsed.data.homeScore,
            away_score: parsed.data.awayScore,
            home_penalties: homePenalties,
            away_penalties: awayPenalties,
          })
        : null;

      const slotUpdate =
        existingMatch.next_match_slot === "home"
          ? { home_player_id: winnerId }
          : { away_player_id: winnerId };

      await supabase
        .from("matches")
        .update(slotUpdate)
        .eq("id", existingMatch.next_match_id)
        .eq("tournament_id", parsed.data.tournamentId);
    }

    revalidatePath("/dashboard");
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${parsed.data.tournamentId}`);
    revalidatePath("/recap");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menyimpan skor." };
  }
}

export async function deleteMatchAction(input: {
  matchId: string;
  tournamentId: string;
}): Promise<ActionResult> {
  try {
    await requireAdmin();
    const supabase = await createClient();
    const { error } = await supabase
      .from("matches")
      .delete()
      .eq("id", input.matchId)
      .eq("tournament_id", input.tournamentId);

    if (error) return { ok: false, error: error.message };

    revalidatePath("/");
    revalidatePath("/tournaments");
    revalidatePath(`/tournaments/${input.tournamentId}`);
    revalidatePath("/recap");
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Gagal menghapus match." };
  }
}
