import { NOTES, CAST } from "./notes.js";

const $ = (selector, root = document) => root.querySelector(selector);

/* ---------- Tabs ---------- */

const scrollPositions = { essay: 0, chat: 0 };

function showView() {
  // Other fragments, such as the skip link's #main, leave the view alone.
  if (!["", "#essay", "#chat"].includes(location.hash)) return;
  const next = location.hash === "#chat" ? "chat" : "essay";
  const previous = document.body.dataset.view;
  if (next === previous) return;
  closeCard();
  document.body.dataset.view = next;
  $("#view-essay").hidden = next !== "essay";
  $("#view-chat").hidden = next !== "chat";
  for (const tab of document.querySelectorAll("[data-tab]")) {
    if (tab.dataset.tab === next) tab.setAttribute("aria-current", "page");
    else tab.removeAttribute("aria-current");
  }
  scrollTo({ top: scrollPositions[next], behavior: "instant" });
}

// Remember where the reader was, so a detour into the chat does not lose their place.
addEventListener("scroll", () => {
  scrollPositions[document.body.dataset.view] = scrollY;
}, { passive: true });
addEventListener("hashchange", showView);

/* ---------- Notes ---------- */

const card = $(".card");
let openRef = null;
let pinned = false;
let timer;

function openCard(ref, { pin = false } = {}) {
  clearTimeout(timer);
  pinned = pin;
  if (openRef === ref) return;
  openRef?.classList.remove("open");
  openRef?.setAttribute("aria-expanded", "false");
  openRef = ref;
  ref.classList.add("open");
  ref.setAttribute("aria-expanded", "true");

  const note = NOTES[ref.dataset.note];
  $("#card-title").textContent = note.title;
  $(".card-body").innerHTML = note.body;
  const link = Object.assign(document.createElement("a"), {
    textContent: note.source[0], href: note.source[1], target: "_blank", rel: "noopener",
  });
  $(".card-source").replaceChildren("Source: ", link);
  $(".card-ask").textContent = `Ask ${CAST[note.ask.who].name}: ${note.ask.q}`;

  card.hidden = false;
  card.scrollTop = 0;
  placeCard(ref);
}

function placeCard(ref) {
  const sheet = matchMedia("(max-width: 40rem)").matches;
  card.classList.toggle("sheet", sheet);
  card.style.left = card.style.top = card.style.maxHeight = "";
  if (sheet) return;
  const gap = 8;
  const margin = 16;
  const lines = [...ref.getClientRects()];
  const first = lines[0];
  const last = lines.at(-1);
  const roomAbove = first.top - gap - $(".tabs").getBoundingClientRect().bottom;
  const roomBelow = innerHeight - last.bottom - gap - margin;
  const below = roomBelow >= card.offsetHeight || roomBelow >= roomAbove;
  // A note taller than the space it has scrolls inside itself.
  card.style.maxHeight = `${Math.min(544, Math.max(below ? roomBelow : roomAbove, 200))}px`;
  const top = below ? last.bottom + gap : first.top - gap - card.offsetHeight;
  const rightmost = document.documentElement.clientWidth - card.offsetWidth - margin;
  card.style.left = `${Math.min(Math.max(first.left, margin), rightmost) + scrollX}px`;
  card.style.top = `${top + scrollY}px`;
}

function closeCard({ restoreFocus = false } = {}) {
  clearTimeout(timer);
  if (!openRef) return;
  const ref = openRef;
  ref.classList.remove("open");
  ref.setAttribute("aria-expanded", "false");
  openRef = null;
  pinned = false;
  card.hidden = true;
  if (restoreFocus) ref.focus();
}

const closeSoon = () => {
  clearTimeout(timer);
  if (!pinned) timer = setTimeout(closeCard, 260);
};

for (const ref of document.querySelectorAll("[data-note]")) {
  ref.tabIndex = 0;
  ref.setAttribute("role", "button");
  ref.setAttribute("aria-haspopup", "dialog");
  ref.setAttribute("aria-expanded", "false");
  ref.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || (pinned && openRef)) return;
    clearTimeout(timer);
    timer = setTimeout(() => openCard(ref), 140);
  });
  ref.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") closeSoon();
  });
  ref.addEventListener("click", () => {
    if (openRef === ref && pinned) closeCard();
    else openCard(ref, { pin: true });
  });
  ref.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    openCard(ref, { pin: true });
    card.focus();
  });
}

card.addEventListener("pointerenter", () => clearTimeout(timer));
card.addEventListener("pointerleave", (event) => {
  if (event.pointerType === "mouse") closeSoon();
});
$(".card-close").addEventListener("click", () => closeCard({ restoreFocus: true }));
$(".card-ask").addEventListener("click", () => {
  const { who, q } = NOTES[openRef.dataset.note].ask;
  location.hash = "chat";
  showView(); // now, not on hashchange: a hidden text box cannot take focus
  choose(who);
  setDraft(q);
});
addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !event.defaultPrevented) closeCard({ restoreFocus: true });
});
addEventListener("pointerdown", (event) => {
  if (openRef && !card.contains(event.target) && !event.target.closest("[data-note], .tour")) closeCard();
});
addEventListener("resize", () => openRef && placeCard(openRef));

/* ---------- Chat ---------- */

const FIGURES = {
  berlin: `<circle cx="17" cy="24" r="7"/><circle cx="35" cy="24" r="7"/><path d="M24 23q2-2 4 0M10 22 5 18M42 22l5-4M18 38q8 4 16 0"/>`,
  fox: `<path d="M8 8l10 9h16L44 8l-2 20-16 16L10 28z"/><path class="solid" d="M22 38h8l-4 6z"/><path d="M17 26l4 2M35 26l-4 2"/>`,
  hedgehog: `<path d="M5 38q-1-5 5-8 4-14 18-14 17 0 19 22z"/><path d="M16 21l-4-7M22 17l-2-8M29 16l1-8M36 19l4-7M42 25l6-4M22 27l-2-5M29 26v-5M36 29l3-5"/><circle class="solid" cx="13" cy="32" r="1.8"/>`,
  daedalus: `<path d="M26 7v5M26 12 14 44M26 12l12 32M19 31q7 5 14 0"/><circle cx="26" cy="12" r="3.5"/>`,
  icarus: `<circle class="solid" cx="42" cy="9" r="5"/><path d="M8 44C8 24 18 14 34 14c0 5-3 8-7 9 3 0 5 1 6 2-2 5-6 6-10 6 2 1 3 2 4 4-4 5-12 4-19 9z"/>`,
  symposium: `<path d="M10 15h32c-1 10-8 14-16 14S11 25 10 15zM26 29v12M18 42h16M10 17c-8-4-9 5 3 7M42 17c8-4 9 5-3 7"/>`,
};

const VOICES = {
  berlin: {
    ...CAST.berlin,
    greeting: "Ask Berlin what his animals were for, and whether wings improve on them.",
    starters: [
      "Does this essay replace your fox and hedgehog, or answer a different question?",
      "Was Tolstoy a Daedalus who wanted to be an Icarus?",
      "What is lost when a machine does the integrating for us?",
    ],
  },
  fox: {
    ...CAST.fox,
    greeting: "The Fox distrusts any theory that explains everything, including this essay’s.",
    starters: [
      "Which of the four historical examples fits the essay’s argument worst?",
      "If AI knows many things for everyone, what is left for you?",
      "Would you have told Xerxes to turn back?",
    ],
  },
  hedgehog: {
    ...CAST.hedgehog,
    greeting: "The Hedgehog holds one idea and measures everything against it.",
    starters: [
      "What is the one big thing this essay knows?",
      "Can you have direction if a machine picks the route?",
      "When has holding to one idea ruined someone?",
    ],
  },
  daedalus: {
    ...CAST.daedalus,
    greeting: "Daedalus built what he used. Ask him what that knowledge cost.",
    starters: [
      "Must I be able to build a thing before I may use it?",
      "Would you give your son an AI model?",
      "Was the Japanese army right to wait for an explanation?",
    ],
  },
  icarus: {
    ...CAST.icarus,
    greeting: "Icarus would like it noted that he did fly.",
    starters: [
      "Was the view worth it?",
      "Why should anyone wait to understand a thing that already works?",
      "What did your father fail to tell you?",
    ],
  },
  symposium: {
    name: "Symposium",
    greeting: "Put a question to the whole company. Those with most at stake will quarrel over it.",
    starters: [
      "How far should our capabilities outpace our understanding?",
      "Which metaphor should Professor Gaddis teach next year?",
      "Was Petrov a fox, a hedgehog, a Daedalian or an Icarian?",
    ],
  },
};

const castBar = $(".cast");
const log = $(".log");
const form = $(".composer");
const input = $("#say");
const sendButton = $("button", form);
const conversations = Object.fromEntries(Object.keys(VOICES).map((who) => [who, []]));
let current = "berlin";
let request = null; // the reply being written: { who, controller }

for (const [who, voice] of Object.entries(VOICES)) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.who = who;
  button.innerHTML = `<svg class="figure" viewBox="0 0 52 50" aria-hidden="true">${FIGURES[who]}</svg>`;
  button.append(voice.name);
  button.addEventListener("click", () => choose(who));
  castBar.append(button);
}

function choose(who) {
  if (request && who !== current) request.controller.abort();
  current = who;
  for (const button of castBar.children) {
    button.setAttribute("aria-pressed", String(button.dataset.who === who));
  }
  input.placeholder = who === "symposium" ? "Ask all of them" : `Ask ${VOICES[who].name}`;
  render();
}

function setDraft(text) {
  input.value = text;
  fitInput();
  input.focus();
}

function fitInput() {
  input.style.height = "auto";
  input.style.height = `${input.scrollHeight + 2}px`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Replies are plain text. A symposium reply marks each speaker with a line like [[fox]].
function splitSpeakers(who, text) {
  if (who !== "symposium") return [[VOICES[who].name, text]];
  const visible = text.replace(/\[\[?[a-z]*\]?$/, ""); // hide a marker still being streamed
  const parts = visible.split(/\[\[(berlin|fox|hedgehog|daedalus|icarus)\]\]/);
  const turns = parts[0].trim() ? [["Symposium", parts[0]]] : [];
  for (let i = 1; i < parts.length; i += 2) turns.push([VOICES[parts[i]].name, parts[i + 1]]);
  return turns;
}

function replyNodes(who, text) {
  return splitSpeakers(who, text).map(([name, words]) => {
    const turn = element("div", "turn");
    turn.append(element("p", "who", name));
    for (const paragraph of words.trim().split(/\n{2,}/)) turn.append(element("p", "", paragraph));
    return turn;
  });
}

function render() {
  log.replaceChildren();
  const conversation = conversations[current];
  if (!conversation.length) {
    const voice = VOICES[current];
    const opening = element("div", "opening");
    opening.append(element("p", "", voice.greeting));
    for (const starter of voice.starters) {
      const button = element("button", "", starter);
      button.type = "button";
      button.addEventListener("click", () => send(starter));
      opening.append(button);
    }
    log.append(opening);
    return;
  }
  for (const { role, text } of conversation) {
    if (role === "assistant") log.append(...replyNodes(current, text));
    else {
      const turn = element("div", "turn you");
      turn.append(element("p", "", text));
      log.append(turn);
    }
  }
}

const nearBottom = () => innerHeight + scrollY > document.documentElement.scrollHeight - 160;
const toBottom = () => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" });

async function* readEvents(body) {
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    const lines = buffer.split("\n");
    buffer = lines.pop();
    for (const line of lines) if (line) yield JSON.parse(line);
  }
}

async function send(text) {
  if (request || !text.trim()) return;
  const who = current;
  const conversation = conversations[who];
  const controller = new AbortController();
  request = { who, controller };
  sendButton.disabled = true;
  conversation.push({ role: "user", text: text.trim() });
  render();
  const live = element("div");
  live.append(element("p", "waiting", who === "symposium" ? "They are conferring" : `${VOICES[who].name} is thinking`));
  log.append(live);
  log.setAttribute("aria-busy", "true"); // announce the finished reply, not every fragment
  toBottom();

  let reply = "";
  let problem = "";
  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ who, messages: conversation }),
      signal: controller.signal,
    });
    if (!response.ok) {
      problem = (await response.json().catch(() => ({}))).error ?? "The chat did not respond. Try again.";
    } else {
      let finished = false;
      for await (const event of readEvents(response.body)) {
        if (event.error) problem = event.error;
        if (event.end) finished = true;
        if (event.text) {
          const follow = nearBottom();
          reply += event.text;
          live.replaceChildren(...replyNodes(who, reply));
          if (follow) toBottom();
        }
      }
      if (!finished && !problem) problem = "The connection dropped before the reply finished. Try again.";
    }
  } catch {
    if (!controller.signal.aborted) problem = "Could not reach the chat. Check your connection and try again.";
  }

  request = null;
  log.removeAttribute("aria-busy");
  sendButton.disabled = false;
  if (reply && !problem) {
    conversation.push({ role: "assistant", text: reply });
    return;
  }
  // Nothing usable came back: take the question out of the history and hand it back.
  // "Start over" may have emptied the conversation already.
  if (conversation.at(-1)?.role === "user") conversation.pop();
  if (current !== who || controller.signal.aborted) return;
  live.replaceChildren(element("p", "turn trouble", problem));
  if (!input.value) setDraft(text);
  toBottom();
}

function submit() {
  const text = input.value;
  if (request || !text.trim()) return;
  input.value = "";
  fitInput();
  send(text);
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submit();
});
input.addEventListener("input", fitInput);
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    submit();
  }
});
$(".restart").addEventListener("click", () => {
  request?.controller.abort();
  conversations[current].length = 0;
  render();
  input.focus();
});

choose(current);
showView();
