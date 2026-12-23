// A short guided tour. It opens once, on a first visit, and again from the Guide button.
// It drives the real page (opens a note, switches tabs) and puts everything back at the end.

const SEEN_KEY = "wings-tour-seen";
const SETTLE_MS = 1200;
const GAP = 14; // between the panel and its target
const MARGIN = 16; // between the panel and the window edge
const RING = 6; // how far the highlight sits outside its target

const $ = (selector) => document.querySelector(selector);
const firstRef = () => $("#essay-text [data-note]");
const card = () => $(".card");
const cardIsOpen = () => Boolean(card() && !card().hidden);
const canHover = () => !matchMedia("(hover: none)").matches;

const STEPS = [
  {
    view: "essay",
    note: true,
    title: "Marked phrases have notes",
    text: () => `${canHover() ? "Hover over" : "Tap"} an underlined phrase to open a note on the idea behind it. This one is about Berlin’s essay.`,
    target: firstRef,
    avoid: card,
  },
  {
    view: "essay",
    note: true,
    title: "Take a question with you",
    text: () => "Each note links to its source. The button at the bottom opens the chat with that question ready to send.",
    target: () => (cardIsOpen() ? $(".card-ask") : null),
    avoid: card,
  },
  {
    view: "essay",
    title: "The chat is here",
    text: () => "Switch to it to discuss the essay with Berlin, his two animals, Daedalus and Icarus.",
    target: () => $('[data-tab="chat"]'),
  },
  {
    view: "chat",
    title: "Choose who to talk to",
    text: () => "Each character argues from its own point of view. Choose Symposium to have them argue with each other.",
    target: () => $(".cast"),
  },
  {
    view: "chat",
    title: "Ask your own question",
    text: () => "Type here, or start from a suggested question. Claude writes the replies. To see this tour again, press Guide.",
    target: () => $(".composer"),
    avoid: () => $(".opening"),
  },
];

/* ---------- Elements ---------- */

const root = document.createElement("div");
root.className = "tour";
root.innerHTML = `
  <svg class="tour-defs" width="0" height="0" aria-hidden="true">
    <filter id="tour-lens" x="0" y="0" filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage x="0" y="0" preserveAspectRatio="none" result="map"/>
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="soft"/>
      <feDisplacementMap in="soft" in2="map" scale="76" xChannelSelector="R" yChannelSelector="G" result="bent"/>
      <feColorMatrix in="bent" type="saturate" values="1.6"/>
    </filter>
  </svg>
  <div class="tour-ring" hidden></div>
  <div class="tour-panel" role="dialog" aria-labelledby="tour-title" tabindex="-1" hidden>
    <div class="tour-copy" aria-live="polite">
      <p class="tour-count"></p>
      <h2 id="tour-title"></h2>
      <p class="tour-text"></p>
    </div>
    <div class="tour-actions">
      <button type="button" class="tour-back"></button>
      <button type="button" class="tour-next"></button>
    </div>
    <button type="button" class="tour-close" aria-label="Close the tour">×</button>
  </div>`;
document.body.append(root);

const panel = root.querySelector(".tour-panel");
const ring = root.querySelector(".tour-ring");
const count = root.querySelector(".tour-count");
const title = root.querySelector("#tour-title");
const text = root.querySelector(".tour-text");
const back = root.querySelector(".tour-back");
const next = root.querySelector(".tour-next");
const close = root.querySelector(".tour-close");

let mode = "off"; // "off", "invite" or "tour"
let step = 0;
let origin = null; // where the reader was when the tour began
let inviteTimer;
let inviteScroll = 0;
let glidingUntil = 0;
let frame = 0;

/* ---------- Driving the page ---------- */

const hashView = () => (location.hash === "#chat" ? "chat" : "essay");

// Switches tabs through the page's own hashchange handler, without filling the Back button's history.
function goTo(url) {
  history.replaceState(history.state, "", url);
  dispatchEvent(new HashChangeEvent("hashchange"));
}

function closeNote() {
  // The page closes a note on any press outside it.
  if (cardIsOpen()) document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
}

function openNote() {
  const ref = firstRef();
  if (!ref || (cardIsOpen() && ref.classList.contains("open"))) return;
  closeNote();
  // Leave room under the phrase for the note, which the page places as it opens.
  const top = innerWidth <= 640 || innerHeight < 760 ? 88 : innerHeight * 0.3;
  scrollTo({ top: ref.getBoundingClientRect().top + scrollY - top, behavior: "instant" });
  ref.click();
}

function revealTarget(target) {
  const note = card();
  if (note?.contains(target)) note.scrollTop = note.scrollHeight;
  const box = target.getBoundingClientRect();
  const over = box.bottom + MARGIN - innerHeight;
  if (over > 0) scrollBy({ top: over, behavior: "instant" });
}

/* ---------- Tour ---------- */

function start() {
  clearTimeout(inviteTimer);
  markSeen();
  if (mode !== "tour") {
    origin = { url: location.pathname + location.search + location.hash, top: scrollY, focus: document.activeElement };
  }
  mode = "tour";
  root.classList.add("is-touring");
  document.documentElement.classList.add("touring");
  showStep(0);
  panel.focus({ preventScroll: true });
}

function showStep(index) {
  step = index;
  const current = STEPS[step];
  if (hashView() !== current.view) goTo(`#${current.view}`);
  if (current.note) openNote();
  else closeNote();
  if (current.view === "chat") scrollTo({ top: 0, behavior: "instant" });

  count.textContent = `${step + 1} of ${STEPS.length}`;
  title.textContent = current.title;
  text.textContent = current.text();
  back.textContent = "Back";
  next.textContent = step === STEPS.length - 1 ? "Done" : "Next";
  if (step === 0 && document.activeElement === back) next.focus({ preventScroll: true });
  back.hidden = step === 0;

  const target = current.target();
  if (target) revealTarget(target);
  reveal();
}

// `stay` leaves the reader where they are, for when they have started a conversation.
function finish({ stay = false } = {}) {
  if (mode !== "tour") return;
  mode = "off";
  const hadFocus = panel.contains(document.activeElement);
  hidePanel();
  closeNote();
  if (!stay) {
    if (origin.url !== location.pathname + location.search + location.hash) goTo(origin.url);
    scrollTo({ top: origin.top, behavior: "instant" });
  }
  if (hadFocus) {
    const usable = origin.focus?.isConnected && origin.focus !== document.body
      && !panel.contains(origin.focus) && origin.focus.getClientRects().length;
    (usable ? origin.focus : $("#tour-open"))?.focus({ preventScroll: true });
  }
  origin = null;
}

/* ---------- Invitation ---------- */

function invite() {
  if (mode !== "off") return;
  markSeen();
  mode = "invite";
  inviteScroll = scrollY;
  count.textContent = "";
  title.textContent = "Take a quick tour";
  text.textContent = "Five short steps show you how the notes and the chat work.";
  back.textContent = "Not now";
  back.hidden = false;
  next.textContent = "Show me";
  reveal();
}

function dismissInvite() {
  if (mode !== "invite") return;
  mode = "off";
  hidePanel();
}

function wasSeen() {
  try {
    return localStorage.getItem(SEEN_KEY) !== null;
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Storage is blocked: the invitation will simply appear again next time.
  }
}

/* ---------- Placement ---------- */

function reveal() {
  const appearing = panel.hidden;
  panel.hidden = false;
  if (appearing) root.classList.add("is-still"); // arrive in place instead of gliding from a corner
  else glidingUntil = performance.now() + 750;
  shapeLens();
  place();
  if (appearing) {
    panel.getBoundingClientRect(); // apply the position before transitions come back
    root.classList.remove("is-still");
  }
}

function hidePanel() {
  panel.hidden = true;
  ring.hidden = true;
  root.classList.remove("is-touring", "is-still");
  document.documentElement.classList.remove("touring");
}

const overlap = (a, b) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

const grow = (box, by) => ({ left: box.left - by, top: box.top - by, right: box.right + by, bottom: box.bottom + by });

function corner(width, height) {
  let bottom = innerHeight - MARGIN;
  const composer = document.body.dataset.view === "chat" && $(".composer");
  if (composer) bottom = Math.min(bottom, composer.getBoundingClientRect().top - GAP);
  return { x: document.documentElement.clientWidth - width - MARGIN, y: Math.max(MARGIN, bottom - height) };
}

// Tries each side of the target, and of anything else worth keeping clear,
// and takes the nearest spot that covers the least.
function bestSpot(width, height, target, avoid) {
  const clear = grow(target, RING + 2);
  const boxes = avoid ? [target, avoid] : [target];
  const maxX = document.documentElement.clientWidth - width - MARGIN;
  const maxY = innerHeight - height - MARGIN;
  const middle = { x: (target.left + target.right) / 2, y: (target.top + target.bottom) / 2 };
  let best = null;
  for (const box of boxes) {
    const xs = [box.left, (box.left + box.right - width) / 2, box.right - width];
    const ys = [box.top, (box.top + box.bottom - height) / 2, box.bottom - height];
    const spots = [
      ...xs.flatMap((x) => [[x, box.bottom + GAP], [x, box.top - GAP - height]]),
      ...ys.flatMap((y) => [[box.right + GAP, y], [box.left - GAP - width, y]]),
    ];
    for (const [rawX, rawY] of spots) {
      const x = Math.max(MARGIN, Math.min(rawX, maxX));
      const y = Math.max(MARGIN, Math.min(rawY, maxY));
      const at = { left: x, top: y, right: x + width, bottom: y + height };
      const distance = Math.hypot(x + width / 2 - middle.x, y + height / 2 - middle.y);
      const cost = overlap(at, clear) * 1000 + (avoid ? overlap(at, avoid) * 10 : 0) + distance;
      if (!best || cost < best.cost) best = { x, y, cost };
    }
  }
  return best;
}

function place() {
  if (mode === "off") return;
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const current = STEPS[step];
  const target = mode === "tour" ? current.target() : null;
  const box = target?.getClientRects().length ? target.getBoundingClientRect() : null;

  ring.hidden = !box;
  let spot;
  if (box) {
    const avoid = current.avoid?.();
    spot = bestSpot(width, height, box, avoid?.getClientRects().length ? avoid.getBoundingClientRect() : null);
    const around = grow(box, RING);
    ring.style.transform = `translate(${around.left}px, ${around.top}px)`;
    ring.style.width = `${around.right - around.left}px`;
    ring.style.height = `${around.bottom - around.top}px`;
  } else {
    spot = corner(width, height);
  }
  panel.style.transform = `translate(${Math.round(spot.x)}px, ${Math.round(spot.y)}px)`;
}

// Follows the page. Outside a step change it tracks exactly, with no spring.
function follow() {
  if (mode === "off" || frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    if (mode === "off") return;
    root.classList.toggle("is-still", performance.now() > glidingUntil);
    place();
    panel.getBoundingClientRect();
    root.classList.remove("is-still");
  });
}

/* ---------- Glass ---------- */

// Only Chromium draws SVG filters in backdrop-filter. Others accept the syntax and draw
// nothing, so feature detection cannot tell them apart; they get the plain blur in tour.css.
const bends = /\bChrom(e|ium)\//.test(navigator.userAgent) && CSS.supports("backdrop-filter", "url(#tour-lens)");
root.classList.toggle("bends", bends);
let lensSize = "";

// Paints a displacement map the size of the panel: flat in the middle, and curving
// inward around the rim the way the thick edge of a lens does.
function shapeLens() {
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  if (!bends || !width || lensSize === `${width}x${height}`) return;
  lensSize = `${width}x${height}`;

  const scale = 0.5; // half resolution is enough, the map is smooth
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d");
  const image = context.createImageData(canvas.width, canvas.height);
  const radius = Math.min(parseFloat(getComputedStyle(panel).borderTopLeftRadius) || 0, height / 2);
  const bezel = 26;

  for (let row = 0; row < canvas.height; row++) {
    for (let column = 0; column < canvas.width; column++) {
      const px = (column + 0.5) / scale - width / 2;
      const py = (row + 0.5) / scale - height / 2;
      const qx = Math.abs(px) - (width / 2 - radius);
      const qy = Math.abs(py) - (height / 2 - radius);
      const inCorner = qx > 0 && qy > 0;
      const reach = inCorner ? Math.hypot(qx, qy) : Math.max(qx, qy);
      const depth = Math.max(0, radius - reach); // distance in from the rim
      const t = Math.max(0, 1 - depth / bezel);
      const bend = 1 - Math.sqrt(1 - t * t);
      let nx = 0;
      let ny = 0;
      if (inCorner) [nx, ny] = [qx / reach, qy / reach];
      else if (qx > qy) nx = 1;
      else ny = 1;
      const i = (row * canvas.width + column) * 4;
      image.data[i] = 128 - Math.sign(px) * nx * bend * 127;
      image.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const map = root.querySelector("feImage");
  map.setAttribute("href", canvas.toDataURL());
  for (const node of [map, root.querySelector("filter")]) {
    node.setAttribute("width", width);
    node.setAttribute("height", height);
  }
}

/* ---------- Events ---------- */

next.addEventListener("click", () => {
  if (mode === "invite") start();
  else if (step === STEPS.length - 1) finish();
  else showStep(step + 1);
});
back.addEventListener("click", () => {
  if (mode === "invite") dismissInvite();
  else showStep(step - 1);
});
close.addEventListener("click", () => (mode === "invite" ? dismissInvite() : finish()));
$("#tour-open")?.addEventListener("click", start);

panel.addEventListener("keydown", (event) => {
  if (mode !== "tour") return;
  if (event.key === "ArrowRight" && step < STEPS.length - 1) showStep(step + 1);
  else if (event.key === "ArrowLeft" && step > 0) showStep(step - 1);
  else return;
  event.preventDefault();
});

// Capture, so this runs before the page's own Escape handler and can claim the key.
addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || event.defaultPrevented) return;
  if (mode === "tour") finish();
  else if (mode === "invite" && panel.contains(document.activeElement)) dismissInvite();
  else return;
  event.preventDefault();
}, true);

// The reader can use the page mid-tour. If they change tabs, catch up with them.
addEventListener("hashchange", () => {
  if (mode === "tour" && STEPS[step].view !== hashView()) showStep(hashView() === "chat" ? 3 : 2);
  else follow();
});
// Once they ask something, step aside and leave them in the conversation.
document.addEventListener("submit", () => finish({ stay: true }), true);
document.addEventListener("click", (event) => {
  if (event.target.closest?.(".opening button")) finish({ stay: true });
}, true);

addEventListener("scroll", () => {
  // Someone who reads on has ignored the invitation, so clear it out of their way.
  if (mode === "invite" && Math.abs(scrollY - inviteScroll) > innerHeight) dismissInvite();
  follow();
}, { passive: true, capture: true });
addEventListener("resize", follow);
new ResizeObserver(() => {
  if (mode === "off") return;
  shapeLens();
  follow();
}).observe(panel);
if (card()) new MutationObserver(follow).observe(card(), { attributes: true, attributeFilter: ["hidden"] });

if (!wasSeen()) {
  const wait = () => { inviteTimer = setTimeout(invite, SETTLE_MS); };
  if (document.readyState === "complete") wait();
  else addEventListener("load", wait, { once: true });
}
