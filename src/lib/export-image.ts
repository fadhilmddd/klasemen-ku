import { getKnockoutChampion, getKnockoutRoundName, getTotalBracketRounds } from "./bracket";
import { formatDateId, formatGoalDiff, formatMonthId, getPlayerDisplayName } from "./format";
import type { Match, MonthlyRecapData, Player, StandingRow, Tournament } from "./types";

const COLORS = {
  bg: "#080C14",
  surface: "#111827",
  surface2: "#1A2232",
  border: "#1F2937",
  primary: "#C6FF00",
  primaryFg: "#0A0F05",
  success: "#22C55E",
  danger: "#EF4444",
  warning: "#FACC15",
  text: "#F9FAFB",
  muted: "#9CA3AF",
};

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "klasemenku"
  );
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawHudBackground(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle HUD grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
  ctx.lineWidth = 1;
  const step = 48;
  for (let x = 0; x <= width; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
}

function drawHudCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  withCorners = true
) {
  drawRoundedRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = COLORS.surface;
  ctx.fill();
  ctx.strokeStyle = COLORS.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  if (withCorners) {
    const len = 24;
    ctx.strokeStyle = COLORS.primary;
    ctx.lineWidth = 4;
    // Top-left
    ctx.beginPath();
    ctx.moveTo(x, y + len);
    ctx.lineTo(x, y);
    ctx.lineTo(x + len, y);
    // Top-right
    ctx.moveTo(x + w - len, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + len);
    // Bottom-left
    ctx.moveTo(x, y + h - len);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + len, y + h);
    // Bottom-right
    ctx.moveTo(x + w - len, y + h);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w, y + h - len);
    ctx.stroke();
  }
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let result = text;
  while (result.length > 1 && ctx.measureText(`${result}…`).width > maxWidth) {
    result = result.slice(0, -1);
  }
  return `${result}…`;
}

async function saveOrShareCanvas(canvas: HTMLCanvasElement, filename: string, title: string) {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Gagal membuat gambar PNG.");

  const file = new File([blob], filename, { type: "image/png" });
  if (
    typeof navigator !== "undefined" &&
    typeof navigator.canShare === "function" &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({ files: [file], title });
      return "shared" as const;
    } catch {
      // User cancelled share sheet -> fallback to download
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return "downloaded" as const;
}

export async function exportTournamentStandingsPng(params: {
  tournament: Tournament;
  standings: StandingRow[];
  playedMatchCount: number;
}) {
  const { tournament, standings, playedMatchCount } = params;
  const rows = standings.slice(0, 12);
  const width = 1080;
  const rowHeight = 76;
  const headerHeight = 250;
  const tableHeaderHeight = 64;
  const footerHeight = 110;
  const championBannerHeight =
    tournament.status === "completed" && playedMatchCount > 0 && rows[0] ? 116 : 0;
  const cardHeight = tableHeaderHeight + Math.max(rows.length, 1) * rowHeight + 44;
  const height = Math.max(
    1080,
    headerHeight + championBannerHeight + cardHeight + footerHeight + 60
  );

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  drawHudBackground(ctx, width, height);

  const pad = 64;
  const contentW = width - pad * 2;

  // Brand + Status badge
  ctx.fillStyle = COLORS.primary;
  ctx.font = "700 48px 'Rajdhani', system-ui, sans-serif";
  ctx.fillText("KLASEMENKU", pad, 102);

  const isCompleted = tournament.status === "completed";
  const badgeText = isCompleted ? "SELESAI" : "● LIVE";
  ctx.font = "700 24px 'Inter', system-ui, sans-serif";
  const badgeW = ctx.measureText(badgeText).width + 44;
  drawRoundedRect(ctx, width - pad - badgeW, 64, badgeW, 46, 23);
  ctx.fillStyle = isCompleted ? COLORS.surface2 : "rgba(34, 197, 94, 0.15)";
  ctx.fill();
  ctx.strokeStyle = isCompleted ? COLORS.border : "rgba(34, 197, 94, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = isCompleted ? COLORS.muted : COLORS.success;
  ctx.textAlign = "center";
  ctx.fillText(badgeText, width - pad - badgeW / 2, 95);
  ctx.textAlign = "left";

  // Tournament Title & Date
  ctx.fillStyle = COLORS.text;
  ctx.font = "700 52px 'Rajdhani', system-ui, sans-serif";
  ctx.fillText(truncateText(ctx, tournament.title.toUpperCase(), contentW), pad, 174);

  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 26px 'Inter', system-ui, sans-serif";
  ctx.fillText(
    `${formatDateId(tournament.date)}  •  ${standings.length} Pemain  •  ${playedMatchCount} Match`,
    pad,
    218
  );

  let cursorY = headerHeight;

  // Champion Banner
  if (championBannerHeight > 0 && rows[0]) {
    drawRoundedRect(ctx, pad, cursorY, contentW, 92, 16);
    ctx.fillStyle = "rgba(250, 204, 21, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLORS.warning;
    ctx.font = "700 22px 'Inter', system-ui, sans-serif";
    ctx.fillText("🏆 JUARA TURNAMEN", pad + 28, cursorY + 38);

    ctx.fillStyle = COLORS.text;
    ctx.font = "700 36px 'Rajdhani', system-ui, sans-serif";
    ctx.fillText(truncateText(ctx, rows[0].player.name.toUpperCase(), contentW - 260), pad + 28, cursorY + 76);

    ctx.fillStyle = COLORS.warning;
    ctx.textAlign = "right";
    ctx.font = "700 42px 'Rajdhani', system-ui, sans-serif";
    ctx.fillText(`${rows[0].points} PTS`, width - pad - 28, cursorY + 62);
    ctx.textAlign = "left";

    cursorY += championBannerHeight;
  }

  // Standings HUD Card
  drawHudCard(ctx, pad, cursorY, contentW, cardHeight, true);

  const tableX = pad + 28;
  const tableW = contentW - 56;
  const headerY = cursorY + 24;

  // Table header row
  drawRoundedRect(ctx, tableX, headerY, tableW, tableHeaderHeight, 12);
  ctx.fillStyle = COLORS.surface2;
  ctx.fill();

  const col = {
    rank: tableX + 34,
    name: tableX + 86,
    mp: tableX + tableW - 350,
    wdl: tableX + tableW - 245,
    gd: tableX + tableW - 125,
    pts: tableX + tableW - 24,
  };

  ctx.fillStyle = COLORS.muted;
  ctx.font = "700 22px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("#", col.rank, headerY + 40);
  ctx.textAlign = "left";
  ctx.fillText("PEMAIN", col.name, headerY + 40);
  ctx.textAlign = "center";
  ctx.fillText("M", col.mp, headerY + 40);
  ctx.fillText("W-D-L", col.wdl, headerY + 40);
  ctx.fillText("SG", col.gd, headerY + 40);
  ctx.textAlign = "right";
  ctx.fillText("PTS", col.pts, headerY + 40);
  ctx.textAlign = "left";

  // Rows
  rows.forEach((row, idx) => {
    const ry = headerY + tableHeaderHeight + idx * rowHeight;
    const isFirst = row.rank === 1 && playedMatchCount > 0;

    if (isFirst) {
      ctx.fillStyle = "rgba(198, 255, 0, 0.1)";
      ctx.fillRect(tableX, ry, tableW, rowHeight);
      ctx.fillStyle = COLORS.primary;
      ctx.fillRect(tableX, ry, 6, rowHeight);
    }

    if (idx > 0) {
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tableX, ry);
      ctx.lineTo(tableX + tableW, ry);
      ctx.stroke();
    }

    const textY = ry + 48;
    ctx.textAlign = "center";
    ctx.fillStyle = isFirst ? COLORS.primary : COLORS.muted;
    ctx.font = "700 26px 'Inter', system-ui, sans-serif";
    ctx.fillText(String(row.rank), col.rank, textY);

    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.text;
    ctx.font = "600 28px 'Inter', system-ui, sans-serif";
    const nameLabel = `${isFirst ? "🏆 " : ""}${getPlayerDisplayName(row.player)}`;
    ctx.fillText(truncateText(ctx, nameLabel, col.mp - col.name - 30), col.name, textY);

    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.muted;
    ctx.font = "500 26px 'Inter', system-ui, sans-serif";
    ctx.fillText(String(row.played), col.mp, textY);
    ctx.fillText(`${row.won}-${row.drawn}-${row.lost}`, col.wdl, textY);

    ctx.fillStyle =
      row.goalDiff > 0 ? COLORS.success : row.goalDiff < 0 ? COLORS.danger : COLORS.muted;
    ctx.font = "600 26px 'Inter', system-ui, sans-serif";
    ctx.fillText(formatGoalDiff(row.goalDiff), col.gd, textY);

    ctx.textAlign = "right";
    ctx.fillStyle = isFirst ? COLORS.primary : COLORS.text;
    ctx.font = "700 34px 'Rajdhani', system-ui, sans-serif";
    ctx.fillText(String(row.points), col.pts, textY + 2);
    ctx.textAlign = "left";
  });

  // Footer watermark
  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 22px 'Inter', system-ui, sans-serif";
  ctx.fillText("Dibuat dengan Klasemenku · Modern Game HUD", pad, height - 48);

  const filename = `klasemen-${slugify(tournament.title)}-${tournament.date}.png`;
  return saveOrShareCanvas(canvas, filename, `Klasemen ${tournament.title}`);
}

export async function exportMonthlyRecapPng(data: MonthlyRecapData) {
  const rows = data.standings.slice(0, 8);
  const width = 1080;
  const rowHeight = 72;
  const height = Math.max(1320, 620 + Math.max(rows.length, 1) * rowHeight + 130);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  drawHudBackground(ctx, width, height);

  const pad = 64;
  const contentW = width - pad * 2;

  ctx.fillStyle = COLORS.primary;
  ctx.font = "700 44px 'Rajdhani', system-ui, sans-serif";
  ctx.fillText("KLASEMENKU · REKAP BULANAN", pad, 98);

  ctx.fillStyle = COLORS.text;
  ctx.font = "700 58px 'Rajdhani', system-ui, sans-serif";
  ctx.fillText(formatMonthId(data.month).toUpperCase(), pad, 166);

  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 26px 'Inter', system-ui, sans-serif";
  ctx.fillText(
    `${data.tournaments.length} Turnamen  •  ${data.totalMatchesPlayed} Match Selesai`,
    pad,
    210
  );

  // 4 Highlight Cards (2x2)
  const cardGap = 24;
  const hlW = (contentW - cardGap) / 2;
  const hlH = 148;
  const highlights = [
    {
      label: "PEMAIN TERBAIK",
      item: data.highlights.bestPlayer,
      color: COLORS.primary,
      border: "rgba(198,255,0,0.35)",
    },
    {
      label: "🏆 JUARA TERBANYAK",
      item: data.highlights.mostTitles,
      color: COLORS.warning,
      border: "rgba(250,204,21,0.35)",
    },
    {
      label: "🔥 TOP SKOR",
      item: data.highlights.topScorer,
      color: COLORS.success,
      border: "rgba(34,197,94,0.35)",
    },
    {
      label: "LUMBUNG GOL",
      item: data.highlights.mostConceded,
      color: COLORS.danger,
      border: "rgba(239,68,68,0.35)",
    },
  ];

  highlights.forEach((hl, i) => {
    const cx = pad + (i % 2) * (hlW + cardGap);
    const cy = 246 + Math.floor(i / 2) * (hlH + cardGap);
    drawRoundedRect(ctx, cx, cy, hlW, hlH, 16);
    ctx.fillStyle = COLORS.surface;
    ctx.fill();
    ctx.strokeStyle = hl.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLORS.muted;
    ctx.font = "700 20px 'Inter', system-ui, sans-serif";
    ctx.fillText(hl.label, cx + 24, cy + 40);

    if (hl.item) {
      ctx.fillStyle = COLORS.text;
      ctx.font = "700 34px 'Rajdhani', system-ui, sans-serif";
      ctx.fillText(truncateText(ctx, hl.item.playerName.toUpperCase(), hlW - 48), cx + 24, cy + 84);
      ctx.fillStyle = hl.color;
      ctx.font = "700 28px 'Rajdhani', system-ui, sans-serif";
      ctx.fillText(hl.item.valueLabel, cx + 24, cy + 122);
    } else {
      ctx.fillStyle = COLORS.muted;
      ctx.font = "500 24px 'Inter', system-ui, sans-serif";
      ctx.fillText("Belum ada data", cx + 24, cy + 90);
    }
  });

  // Top Standings Card
  const tableCardY = 246 + hlH * 2 + cardGap + 32;
  const tableHeaderH = 60;
  const tableCardH = tableHeaderH + Math.max(rows.length, 1) * rowHeight + 44;
  drawHudCard(ctx, pad, tableCardY, contentW, tableCardH, true);

  const tx = pad + 28;
  const tw = contentW - 56;
  const hy = tableCardY + 22;

  drawRoundedRect(ctx, tx, hy, tw, tableHeaderH, 12);
  ctx.fillStyle = COLORS.surface2;
  ctx.fill();

  const col = {
    rank: tx + 32,
    name: tx + 82,
    titles: tx + tw - 340,
    mp: tx + tw - 255,
    wr: tx + tw - 145,
    pts: tx + tw - 24,
  };

  ctx.fillStyle = COLORS.muted;
  ctx.font = "700 22px 'Inter', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("#", col.rank, hy + 38);
  ctx.textAlign = "left";
  ctx.fillText("PEMAIN", col.name, hy + 38);
  ctx.textAlign = "center";
  ctx.fillText("🏆", col.titles, hy + 38);
  ctx.fillText("M", col.mp, hy + 38);
  ctx.fillText("WR", col.wr, hy + 38);
  ctx.textAlign = "right";
  ctx.fillText("PTS", col.pts, hy + 38);
  ctx.textAlign = "left";

  rows.forEach((row, idx) => {
    const ry = hy + tableHeaderH + idx * rowHeight;
    const isFirst = row.rank === 1 && row.played > 0;
    if (isFirst) {
      ctx.fillStyle = "rgba(198, 255, 0, 0.1)";
      ctx.fillRect(tx, ry, tw, rowHeight);
      ctx.fillStyle = COLORS.primary;
      ctx.fillRect(tx, ry, 6, rowHeight);
    }
    if (idx > 0) {
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx, ry);
      ctx.lineTo(tx + tw, ry);
      ctx.stroke();
    }

    const ty = ry + 45;
    ctx.textAlign = "center";
    ctx.fillStyle = isFirst ? COLORS.primary : COLORS.muted;
    ctx.font = "700 24px 'Inter', system-ui, sans-serif";
    ctx.fillText(String(row.rank), col.rank, ty);

    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.text;
    ctx.font = "600 26px 'Inter', system-ui, sans-serif";
    ctx.fillText(truncateText(ctx, getPlayerDisplayName(row.player), col.titles - col.name - 24), col.name, ty);

    ctx.textAlign = "center";
    ctx.fillStyle = COLORS.warning;
    ctx.font = "700 24px 'Inter', system-ui, sans-serif";
    ctx.fillText(row.championships > 0 ? String(row.championships) : "-", col.titles, ty);

    ctx.fillStyle = COLORS.muted;
    ctx.font = "500 24px 'Inter', system-ui, sans-serif";
    ctx.fillText(String(row.played), col.mp, ty);
    ctx.fillText(`${row.winRate}%`, col.wr, ty);

    ctx.textAlign = "right";
    ctx.fillStyle = isFirst ? COLORS.primary : COLORS.text;
    ctx.font = "700 32px 'Rajdhani', system-ui, sans-serif";
    ctx.fillText(String(row.points), col.pts, ty + 2);
    ctx.textAlign = "left";
  });

  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 22px 'Inter', system-ui, sans-serif";
  ctx.fillText("Dibuat dengan Klasemenku · Rekap Bulanan", pad, height - 48);

  const filename = `rekap-${data.month}.png`;
  return saveOrShareCanvas(canvas, filename, `Rekap Bulanan ${formatMonthId(data.month)}`);
}

export async function exportKnockoutBracketPng(params: {
  tournament: Tournament;
  players: Player[];
  matches: Match[];
}) {
  const { tournament, players, matches } = params;
  const playerMap = new Map(players.map((p) => [p.id, p]));
  const knockoutSize = tournament.knockout_size ?? 4;
  const totalRounds = getTotalBracketRounds(knockoutSize);
  const champion = getKnockoutChampion(matches, players);

  // Ambil maksimal 6 match terbaru/terpenting (dari Final mundur ke ronde sebelumnya)
  const importantMatches = matches
    .filter((m) => m.stage === "knockout" && (m.home_player_id || m.away_player_id))
    .sort((a, b) => (b.round ?? 0) - (a.round ?? 0) || (a.bracket_position ?? 0) - (b.bracket_position ?? 0))
    .slice(0, 7);

  const width = 1080;
  const rowH = 112;
  const championH = champion ? 130 : 0;
  const height = Math.max(1100, 320 + championH + importantMatches.length * rowH + 120);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak didukung di browser ini.");

  drawHudBackground(ctx, width, height);

  const pad = 64;
  const contentW = width - pad * 2;

  ctx.fillStyle = COLORS.primary;
  ctx.font = "700 44px 'Rajdhani', system-ui, sans-serif";
  ctx.fillText("KLASEMENKU · KNOCKOUT", pad, 98);

  ctx.fillStyle = COLORS.text;
  ctx.font = "700 54px 'Rajdhani', system-ui, sans-serif";
  ctx.fillText(truncateText(ctx, tournament.title.toUpperCase(), contentW), pad, 166);

  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 26px 'Inter', system-ui, sans-serif";
  ctx.fillText(
    `${formatDateId(tournament.date)}  •  ${players.length} Pemain  •  Sistem Gugur`,
    pad,
    210
  );

  let cursorY = 250;

  if (champion) {
    drawRoundedRect(ctx, pad, cursorY, contentW, 104, 18);
    ctx.fillStyle = "rgba(250, 204, 21, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = COLORS.warning;
    ctx.font = "700 22px 'Inter', system-ui, sans-serif";
    ctx.fillText("🏆 JUARA KNOCKOUT", pad + 28, cursorY + 40);

    ctx.fillStyle = COLORS.text;
    ctx.font = "700 42px 'Rajdhani', system-ui, sans-serif";
    ctx.fillText(truncateText(ctx, champion.name.toUpperCase(), contentW - 56), pad + 28, cursorY + 86);

    cursorY += championH;
  }

  importantMatches.forEach((m) => {
    drawHudCard(ctx, pad, cursorY, contentW, 92, m.round === totalRounds);

    const roundLabel = getKnockoutRoundName(m.round ?? 1, totalRounds).toUpperCase();
    const home = m.home_player_id ? playerMap.get(m.home_player_id) : null;
    const away = m.away_player_id ? playerMap.get(m.away_player_id) : null;
    const played = m.home_score !== null && m.away_score !== null;
    const hasPen = m.home_penalties !== null && m.away_penalties !== null;

    ctx.fillStyle = m.round === totalRounds ? COLORS.warning : COLORS.primary;
    ctx.font = "700 18px 'Inter', system-ui, sans-serif";
    ctx.fillText(roundLabel, pad + 24, cursorY + 28);

    const scoreText = played
      ? hasPen
        ? `${m.home_score} - ${m.away_score} (P ${m.home_penalties}-${m.away_penalties})`
        : `${m.home_score} - ${m.away_score}`
      : !away && home
        ? "BYE"
        : "VS";

    ctx.fillStyle = COLORS.text;
    ctx.font = "600 28px 'Inter', system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(
      truncateText(ctx, home ? getPlayerDisplayName(home) : "TBD", 320),
      width / 2 - 125,
      cursorY + 66
    );

    ctx.textAlign = "center";
    ctx.fillStyle = played ? COLORS.primary : COLORS.muted;
    ctx.font = "700 32px 'Rajdhani', system-ui, sans-serif";
    ctx.fillText(scoreText, width / 2, cursorY + 68);

    ctx.textAlign = "left";
    ctx.fillStyle = COLORS.text;
    ctx.font = "600 28px 'Inter', system-ui, sans-serif";
    ctx.fillText(
      truncateText(ctx, away ? getPlayerDisplayName(away) : !away && home ? "BYE" : "TBD", 320),
      width / 2 + 125,
      cursorY + 66
    );

    cursorY += rowH;
  });

  ctx.fillStyle = COLORS.muted;
  ctx.font = "500 22px 'Inter', system-ui, sans-serif";
  ctx.fillText("Dibuat dengan Klasemenku · Knockout Mode", pad, height - 48);

  const filename = `knockout-${slugify(tournament.title)}-${tournament.date}.png`;
  return saveOrShareCanvas(canvas, filename, `Knockout ${tournament.title}`);
}
