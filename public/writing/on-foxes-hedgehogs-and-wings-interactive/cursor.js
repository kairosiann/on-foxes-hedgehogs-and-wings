// The pointer flies like Icarus. In the middle of the window it leaves a plain trail.
// Near the top the wax warms and it sheds feathers; near the bottom it throws up spray.
// To remove the effect, delete this file and its <script> tag in index.html.

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d");
canvas.setAttribute("aria-hidden", "true");
canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1";
document.body.append(canvas);

const calm = matchMedia("(prefers-reduced-motion: reduce)");
const COLOURS = {
  essay: { trail: "211, 147, 47", feather: "185, 65, 42", spray: "28, 74, 156" },
  chat: { trail: "226, 130, 78", feather: "243, 231, 218", spray: "120, 160, 215" },
};
const TRAIL_LIFE = 0.38; // seconds
const STEP = 46; // pixels travelled between one feather or drop and the next

let trail = [];
let bits = [];
let travelled = 0;
let lastFrame = 0;
let running = false;

function fitCanvas() {
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * scale;
  canvas.height = innerHeight * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
}
fitCanvas();
addEventListener("resize", fitCanvas);

const between = (low, high) => low + Math.random() * (high - low);

addEventListener("pointermove", (event) => {
  if (event.pointerType !== "mouse" || calm.matches) return;
  const point = { x: event.clientX, y: event.clientY, age: 0 };
  const last = trail.at(-1);
  trail.push(point);
  if (last) travelled += Math.hypot(point.x - last.x, point.y - last.y);

  if (travelled > STEP) {
    travelled = 0;
    const height = point.y / innerHeight;
    if (height < 0.3) bits.push(feather(point));
    else if (height > 0.82) bits.push(drop(point), drop(point));
  }
  if (!running) {
    running = true;
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }
}, { passive: true });

document.documentElement.addEventListener("pointerleave", () => { trail = []; });

const feather = ({ x, y }) => ({
  kind: "feather", x, y, vx: between(-14, 14), vy: between(18, 40), size: between(9, 15),
  turn: between(0, Math.PI * 2), sway: between(1.6, 2.8), phase: between(0, 6), age: 0, life: between(1.6, 2.6),
});
const drop = ({ x, y }) => ({
  kind: "spray", x, y, vx: between(-55, 55), vy: between(-120, -50), size: between(1.2, 2.4), age: 0, life: between(0.5, 0.8),
});

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  const colours = COLOURS[document.body.dataset.view];
  ctx.clearRect(0, 0, innerWidth, innerHeight);

  for (const point of trail) point.age += dt;
  trail = trail.filter((point) => point.age < TRAIL_LIFE);
  ctx.lineCap = "round";
  for (let i = 1; i < trail.length; i++) {
    const fade = 1 - trail[i].age / TRAIL_LIFE;
    ctx.strokeStyle = `rgba(${colours.trail}, ${0.6 * fade})`;
    ctx.lineWidth = 0.5 + 2.5 * fade;
    ctx.beginPath();
    ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
    ctx.lineTo(trail[i].x, trail[i].y);
    ctx.stroke();
  }

  for (const bit of bits) {
    bit.age += dt;
    if (bit.kind === "spray") bit.vy += 420 * dt;
    bit.x += bit.vx * dt + (bit.kind === "feather" ? Math.sin(bit.age * bit.sway + bit.phase) * 26 * dt : 0);
    bit.y += bit.vy * dt;
  }
  bits = bits.filter((bit) => bit.age < bit.life);
  for (const bit of bits) {
    const alpha = 0.7 * (1 - bit.age / bit.life);
    if (bit.kind === "feather") drawFeather(bit, `rgba(${colours.feather}, ${alpha})`);
    else {
      ctx.fillStyle = `rgba(${colours.spray}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(bit.x, bit.y, bit.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Stop completely when nothing is moving, so an idle page costs nothing.
  if (trail.length || bits.length) requestAnimationFrame(frame);
  else running = false;
}

function drawFeather({ x, y, size, turn, age, sway, phase }, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn + Math.sin(age * sway + phase) * 0.6);
  ctx.fillStyle = ctx.strokeStyle = colour;
  ctx.beginPath(); // the vane
  ctx.moveTo(-size, 0);
  ctx.quadraticCurveTo(-size * 0.2, -size * 0.5, size * 0.8, 0);
  ctx.quadraticCurveTo(-size * 0.2, size * 0.32, -size, 0);
  ctx.fill();
  ctx.lineWidth = 1; // the quill
  ctx.beginPath();
  ctx.moveTo(size * 0.7, 0);
  ctx.lineTo(size * 1.3, size * 0.08);
  ctx.stroke();
  ctx.restore();
}
