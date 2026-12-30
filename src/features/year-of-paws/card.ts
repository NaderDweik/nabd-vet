// Draws the recap card on a canvas. The picture uses the site's brand colours, fixed on purpose, so it reads the same in light and dark.
// Mirrored for Arabic: text starts on the right, the paw motif moves to the other side. Digits stay Latin.
export const CARD_W = 800;
export const CARD_H = 1000;
const INK = '#0f5a46';
const LEAF = '#2fa873';
const SUN = '#f6b93b';
const CREAM = '#fff6e6';
const PAPER = '#fffdf7';
const PAD = 64;

export interface CardCopy {
  brand: string;
  title: string;
  walks: string;
  walksSub: (min: number) => string;
  weights: string;
  weightsSub: (n: number) => string;
  visits: string;
  visitsSub: string;
  changes: string;
  noChanges: string;
  change: (name: string, from: number, to: number) => string;
  sample: string;
}

export interface CardInput {
  year: string;
  isAr: boolean;
  head: string;
  body: string;
  sample: boolean;
  walks: number;
  walkMinutes: number;
  weighed: number;
  visits: number;
  changes: { name: string; from: number; to: number }[];
  names: string[];
  copy: CardCopy;
}

/** Breaks text into lines that fit the width. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= maxW || !line) line = next;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

/** Cuts text with an ellipsis so it fits on one line. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number): string {
  if (ctx.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > maxW) t = t.slice(0, -1);
  return `${t}…`;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paw(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = LEAF;
  ctx.beginPath(); ctx.ellipse(cx, cy + 34, 74, 60, 0, 0, Math.PI * 2); ctx.fill();
  const toes: [number, number, number][] = [[-98, -24, -0.35], [-38, -78, -0.12], [38, -78, 0.12], [98, -24, 0.35]];
  for (const [dx, dy, rot] of toes) {
    ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, 26, 32, rot, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawCard(ctx: CanvasRenderingContext2D, d: CardInput) {
  const { isAr, copy } = d;
  const W = CARD_W;
  const H = CARD_H;
  const X = (x: number) => (isAr ? W - x : x); // mirror a left-side position for Arabic
  const head = (size: number) => `700 ${size}px ${d.head}`;
  const body = (size: number, weight = 600) => `${weight} ${size}px ${d.body}`;

  ctx.save();
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'start';
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, W, 380);
  paw(ctx, isAr ? 170 : W - 170, 200);

  ctx.fillStyle = CREAM;
  ctx.font = body(26, 600);
  ctx.fillText(copy.brand, X(PAD), 92);
  ctx.font = head(60);
  ctx.fillText(copy.title, X(PAD), 170);
  ctx.fillStyle = SUN;
  ctx.font = head(150);
  ctx.fillText(d.year, X(PAD), 336);

  // Three stat tiles.
  const gap = 18;
  const tw = (W - PAD * 2 - gap * 2) / 3;
  const tiles = [
    { label: copy.walks, num: String(d.walks), sub: copy.walksSub(d.walkMinutes) },
    { label: copy.weights, num: String(d.weighed), sub: copy.weightsSub(d.weighed) },
    { label: copy.visits, num: String(d.visits), sub: copy.visitsSub },
  ];
  tiles.forEach((t, i) => {
    const x = isAr ? W - PAD - (i + 1) * tw - i * gap : PAD + i * (tw + gap);
    ctx.fillStyle = CREAM;
    roundRect(ctx, x, 420, tw, 230, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15,90,70,0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = INK;
    ctx.font = head(76);
    ctx.fillText(t.num, x + tw / 2, 510);
    ctx.font = body(24, 700);
    ctx.fillText(fit(ctx, t.label, tw - 24), x + tw / 2, 552);
    ctx.font = body(20, 600);
    wrap(ctx, t.sub, tw - 28).slice(0, 2).forEach((line, n) => ctx.fillText(line, x + tw / 2, 592 + n * 26));
    ctx.textAlign = 'start';
  });

  // Weight changes.
  ctx.fillStyle = INK;
  ctx.font = head(38);
  ctx.fillText(copy.changes, X(PAD), 720);
  ctx.font = body(30, 600);
  if (d.changes.length) {
    d.changes.slice(0, 3).forEach((c, i) => {
      ctx.fillText(fit(ctx, copy.change(c.name, c.from, c.to), W - PAD * 2), X(PAD), 774 + i * 50);
    });
  } else {
    wrap(ctx, copy.noChanges, W - PAD * 2).slice(0, 2).forEach((line, i) => ctx.fillText(line, X(PAD), 774 + i * 40));
  }

  if (d.names.length) {
    ctx.globalAlpha = 0.75;
    ctx.font = body(24, 600);
    ctx.fillText(fit(ctx, d.names.join('  ·  '), W - PAD * 2), X(PAD), H - 150);
    ctx.globalAlpha = 1;
  }

  if (d.sample) {
    ctx.fillStyle = SUN;
    ctx.fillRect(0, H - 96, W, 96);
    ctx.fillStyle = INK;
    ctx.font = head(30);
    ctx.textAlign = 'center';
    ctx.fillText(copy.sample, W / 2, H - 38);
  }
  ctx.restore();
}
