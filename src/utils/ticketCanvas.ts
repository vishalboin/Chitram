import { CompletedDailyRun } from '../types/game';
import { getVerdictForTotal, TIERS } from '../engine/scoring';

export interface TicketRenderOptions {
  run: CompletedDailyRun;
  editionCode: string;
  includeMoviePicks: boolean;
}

const W = 1080;
const H = 1350;

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

/**
 * Renders a crisp 1080×1350 vintage perforated Telugu Cinema Ticket Stub
 * onto an HTML5 Canvas element.
 */
export function renderTicketStubCanvas(
  canvas: HTMLCanvasElement,
  options: TicketRenderOptions
): void {
  const { run, editionCode, includeMoviePicks } = options;
  canvas.width = W;
  canvas.height = H;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // 1. Deep cinema backdrop
  ctx.fillStyle = '#0E0E11';
  ctx.fillRect(0, 0, W, H);

  // Overhead warm brass projector glow
  const glow = ctx.createRadialGradient(W / 2, 40, 30, W / 2, 160, 740);
  glow.addColorStop(0, run.archivalCut ? 'rgba(226, 168, 59, 0.28)' : 'rgba(226, 168, 59, 0.16)');
  glow.addColorStop(0.55, 'rgba(226, 168, 59, 0.04)');
  glow.addColorStop(1, 'rgba(14, 14, 17, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 2. Vintage perforated Ticket Stub body
  const marginX = 76;
  const topY = 74;
  const bottomY = H - 74;
  const ticketW = W - marginX * 2;
  const ticketH = bottomY - topY;
  const notchY = 932;
  const notchR = 26;

  ctx.save();
  ctx.beginPath();

  // Top perforated serrated edge
  const toothCount = 26;
  const toothW = ticketW / toothCount;
  ctx.moveTo(marginX, topY + 12);
  for (let i = 0; i < toothCount; i++) {
    const x1 = marginX + i * toothW + toothW / 2;
    const x2 = marginX + (i + 1) * toothW;
    ctx.lineTo(x1, topY);
    ctx.lineTo(x2, topY + 12);
  }

  // Right edge with semicircular ticket tear notch
  ctx.lineTo(marginX + ticketW, notchY - notchR);
  ctx.arc(marginX + ticketW, notchY, notchR, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(marginX + ticketW, bottomY - 12);

  // Bottom perforated serrated edge
  for (let i = toothCount; i > 0; i--) {
    const x1 = marginX + (i - 1) * toothW + toothW / 2;
    const x2 = marginX + (i - 1) * toothW;
    ctx.lineTo(x1, bottomY);
    ctx.lineTo(x2, bottomY - 12);
  }

  // Left edge with semicircular ticket tear notch
  ctx.lineTo(marginX, notchY + notchR);
  ctx.arc(marginX, notchY, notchR, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();

  // Ticket card fill
  ctx.fillStyle = '#18181D';
  ctx.fill();

  // Subtle brass outer ticket outline
  ctx.lineWidth = 2;
  ctx.strokeStyle = run.archivalCut ? 'rgba(226, 168, 59, 0.55)' : '#2C2C36';
  ctx.stroke();

  // Clip interior for subtle paper grain
  ctx.clip();
  ctx.fillStyle = 'rgba(243, 239, 230, 0.022)';
  for (let i = 0; i < 420; i++) {
    const gx = marginX + ((i * 197) % ticketW);
    const gy = topY + ((i * 353) % ticketH);
    ctx.fillRect(gx, gy, 2, 2);
  }
  ctx.restore();

  // Inner editorial double-hairline frame
  const innerX = marginX + 34;
  const innerW = ticketW - 68;
  ctx.strokeStyle = 'rgba(226, 168, 59, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(innerX, topY + 34, innerW, notchY - topY - 58);

  // 3. Header Section (Top Strip)
  const centerX = W / 2;

  ctx.fillStyle = '#E2A83B';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`ADMIT ONE  ·  EDITION ${editionCode}  ·  TELUGU CINEMA TRIVIA`, centerX, topY + 84);

  // Wordmark: చిత్రం · CHITRAM
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '600 66px "Noto Serif Telugu", Georgia, serif';
  ctx.fillText('చిత్రం', centerX - 154, topY + 172);

  ctx.fillStyle = '#E2A83B';
  ctx.font = '400 54px "Instrument Serif", Georgia, serif';
  ctx.fillText('·', centerX - 36, topY + 168);

  ctx.fillStyle = '#F3EFE6';
  ctx.font = '400 68px "Instrument Serif", Georgia, serif';
  ctx.fillText('CHITRAM', centerX + 122, topY + 172);

  // Hairline divider
  ctx.strokeStyle = '#282830';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX + 26, topY + 210);
  ctx.lineTo(innerX + innerW - 26, topY + 210);
  ctx.stroke();

  // 4. Seven-Round Ledger Rows
  const listStartY = topY + 258;
  const rowHeight = 82;

  run.results.forEach((result, idx) => {
    const y = listStartY + idx * rowHeight;
    const tier = TIERS[result.tier];

    // Row background strip (very subtle alternating tone)
    if (idx % 2 === 0) {
      ctx.fillStyle = 'rgba(243, 239, 230, 0.025)';
      ctx.fillRect(innerX + 22, y - 34, innerW - 44, 68);
    }

    // Round index
    ctx.textAlign = 'left';
    ctx.fillStyle = '#96938B';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.fillText(`0${result.roundNumber}`, innerX + 42, y + 6);

    // Tier indicator square bar
    ctx.fillStyle = tier.color;
    ctx.fillRect(innerX + 94, y - 16, 10, 32);

    // Prompt label OR player's movie pick
    ctx.fillStyle = '#F3EFE6';
    ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
    const primaryLabel = includeMoviePicks
      ? result.matchedAnswer
        ? result.matchedAnswer.canonical
        : 'Assam'
      : result.shortLabel;
    ctx.fillText(truncateText(ctx, primaryLabel, 420), innerX + 122, y - 1);

    // Sub-label
    ctx.fillStyle = '#96938B';
    ctx.font = '400 18px "Plus Jakarta Sans", sans-serif';
    const secondaryLabel = includeMoviePicks
      ? result.shortLabel
      : `${tier.label} · ${tier.tagline}`;
    ctx.fillText(truncateText(ctx, secondaryLabel, 420), innerX + 122, y + 23);

    // Right side: Tier Label + Score
    ctx.textAlign = 'right';
    ctx.fillStyle = tier.color;
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(tier.label.toUpperCase(), innerX + innerW - 184, y + 6);

    ctx.fillStyle = result.score > 0 ? '#F3EFE6' : '#96938B';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(result.score > 0 ? `+${result.score} ft` : '0 ft', innerX + innerW - 42, y + 7);
  });

  // 5. Perforated Tear Line across notches
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = 'rgba(226, 168, 59, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX + 36, notchY);
  ctx.lineTo(marginX + ticketW - 36, notchY);
  ctx.stroke();
  ctx.restore();

  // 6. Stub Bottom Section: Total Score, Verdict, Emoji Strip, Barcode Accent
  const verdict = getVerdictForTotal(run.totalScore);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#96938B';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText('TOTAL REEL FOOTAGE', innerX + 24, notchY + 54);

  ctx.fillStyle = '#E2A83B';
  ctx.font = '700 84px "JetBrains Mono", monospace';
  ctx.fillText(run.totalScore.toLocaleString('en-IN'), innerX + 24, notchY + 138);

  const scoreWidth = ctx.measureText(run.totalScore.toLocaleString('en-IN')).width;
  ctx.fillStyle = '#96938B';
  ctx.font = '500 30px "JetBrains Mono", monospace';
  ctx.fillText('/ 7,000 FT', innerX + 36 + scoreWidth, notchY + 136);

  // Verdict title
  ctx.fillStyle = '#F3EFE6';
  ctx.font = '400 44px "Instrument Serif", Georgia, serif';
  ctx.fillText(verdict.title, innerX + 24, notchY + 202);

  ctx.fillStyle = '#96938B';
  ctx.font = '400 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(truncateText(ctx, verdict.subtitle, 510), innerX + 24, notchY + 238);

  // 7. 35MM ARCHIVAL CUT Easter Egg Rubber Stamp (cleanly positioned in upper-right stub zone)
  if (run.archivalCut) {
    ctx.save();
    ctx.translate(innerX + innerW - 152, notchY + 56);
    ctx.rotate(-0.06);

    ctx.strokeStyle = '#E2A83B';
    ctx.lineWidth = 3;
    ctx.strokeRect(-128, -24, 256, 48);

    ctx.strokeStyle = 'rgba(226, 168, 59, 0.42)';
    ctx.lineWidth = 1.25;
    ctx.strokeRect(-122, -18, 244, 36);

    ctx.fillStyle = 'rgba(226, 168, 59, 0.1)';
    ctx.fillRect(-128, -24, 256, 48);

    ctx.fillStyle = '#E2A83B';
    ctx.font = '700 17px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('35MM ARCHIVAL CUT', 0, 6);
    ctx.restore();
  }

  // Right side stub: 7-block tier color strip + Seat/Reel metadata + Barcode
  const blockW = 28;
  const blockH = 18;
  const blockGap = 8;
  const stripTotalW = run.results.length * blockW + (run.results.length - 1) * blockGap;
  const stripStartX = innerX + innerW - 24 - stripTotalW;
  run.results.forEach((r, idx) => {
    ctx.fillStyle = TIERS[r.tier].color;
    ctx.fillRect(stripStartX + idx * (blockW + blockGap), notchY + 116, blockW, blockH);
  });

  ctx.textAlign = 'right';
  ctx.fillStyle = '#96938B';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText(
    includeMoviePicks ? 'SPOILER EDITION · PICKS INCLUDED' : 'SPOILER-FREE TICKET STUB',
    innerX + innerW - 24,
    notchY + 168
  );

  // Minimalist Cinema Barcode (deterministic lines)
  const barStartX = innerX + innerW - 260;
  const barY = notchY + 194;
  const barPattern = [4, 2, 6, 3, 2, 5, 2, 4, 7, 2, 3, 5, 2, 6, 3, 2, 4, 2, 5, 3, 2, 6, 4];
  let cursorX = barStartX;
  ctx.fillStyle = 'rgba(243, 239, 230, 0.52)';
  barPattern.forEach((w, idx) => {
    if (idx % 2 === 0) {
      ctx.fillRect(cursorX, barY, w * 2.2, 46);
    }
    cursorX += w * 2.8;
  });

  // Footer micro-line inside stub
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6E6B64';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(`CHITRAM DAILY  ·  ${editionCode}  ·  PLAY DAILY AT 00:00 IST`, centerX, bottomY - 36);
}
