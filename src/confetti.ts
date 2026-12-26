type Piece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  sway: number;
  phase: number;
  color: string;
  round: boolean;
};

const COLORS = ["#ff4d6d", "#ffd23f", "#3ddc97", "#4ea1ff", "#ff8a3d", "#c77dff", "#fff6d8", "#ff6ad5", "#7af0ff"];

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let pieces: Piece[] = [];
let raf = 0;
let running = false;
let last = 0;
let width = 0;
let height = 0;

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function resize(): void {
  if (!canvas || !ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.max(1, Math.floor(width * dpr));
  canvas.height = Math.max(1, Math.floor(height * dpr));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function spawn(burst: boolean): Piece {
  const fromTop = !burst || Math.random() > 0.35;
  return {
    x: Math.random() * width,
    y: fromTop ? -12 - Math.random() * height * 0.25 : height * (0.15 + Math.random() * 0.35),
    vx: (Math.random() - 0.5) * (burst ? 220 : 70),
    vy: burst ? 40 + Math.random() * 180 : 50 + Math.random() * 70,
    w: 6 + Math.random() * 7,
    h: 8 + Math.random() * 10,
    rot: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 8,
    sway: 18 + Math.random() * 28,
    phase: Math.random() * Math.PI * 2,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    round: Math.random() > 0.72,
  };
}

function draw(): void {
  if (!ctx) return;
  ctx.clearRect(0, 0, width, height);
  for (const piece of pieces) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.fillStyle = piece.color;
    if (piece.round) {
      ctx.beginPath();
      ctx.ellipse(0, 0, piece.w * 0.45, piece.h * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
    }
    ctx.restore();
  }
}

function tick(now: number): void {
  if (!running) return;
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
  last = now;
  const calm = reducedMotion();
  for (const piece of pieces) {
    piece.phase += dt * (calm ? 1.2 : 3.4);
    piece.x += (piece.vx + Math.sin(piece.phase) * piece.sway) * dt;
    piece.y += piece.vy * dt;
    piece.rot += piece.vr * dt;
    piece.vy += (calm ? 18 : 42) * dt;
    if (piece.y > height + 16 || piece.x < -24 || piece.x > width + 24) {
      Object.assign(piece, spawn(false));
      piece.y = -10 - Math.random() * 40;
    }
  }
  draw();
  raf = window.requestAnimationFrame(tick);
}

function onResize(): void {
  resize();
  draw();
}

export function startConfetti(): void {
  if (running) return;
  running = true;
  canvas = document.createElement("canvas");
  canvas.className = "confetti";
  canvas.setAttribute("aria-hidden", "true");
  ctx = canvas.getContext("2d");
  document.body.appendChild(canvas);
  resize();
  const count = reducedMotion() ? 36 : 120;
  pieces = Array.from({ length: count }, () => spawn(true));
  last = performance.now();
  window.addEventListener("resize", onResize);
  if (reducedMotion()) {
    for (const piece of pieces) {
      piece.y = Math.random() * height;
      piece.vy = 12;
    }
    draw();
    return;
  }
  raf = window.requestAnimationFrame(tick);
}

export function stopConfetti(): void {
  if (!running && !canvas) return;
  running = false;
  if (raf) window.cancelAnimationFrame(raf);
  raf = 0;
  window.removeEventListener("resize", onResize);
  canvas?.remove();
  canvas = null;
  ctx = null;
  pieces = [];
}
