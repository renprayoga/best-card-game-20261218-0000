// main.js — input, turn flow, screens, and staged screenshot states.
import { newDuel, playCard, attackWith, endPlayerTurn, runRivalTurn, logLine } from "./engine.js";
import { cardById, LANES } from "./cards.js";
import { renderAll, ui, showToast, floatNumber, titleScreenHtml, endScreenHtml } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || (Date.now() % 2147483647);
let state = newDuel(seed);
let started = false;

const overlay = document.getElementById("overlay");
function showOverlay(html, onStart) {
  overlay.innerHTML = html; overlay.classList.add("show");
  overlay.querySelector(".cta")?.addEventListener("click", () => { overlay.classList.remove("show"); onStart?.(); });
}
function refresh() { renderAll(state, handlers); maybeEnd(); }
function maybeEnd() {
  if (!state.over || overlay.classList.contains("show")) return;
  if (state.over === "win") sfx.win(); else sfx.loss();
  setTimeout(() => showOverlay(endScreenHtml(state), restart), 650);
}
function restart() { state = newDuel((Date.now() % 2147483647) + 7); ui.selected = -1; ui.busy = false; started = true; refresh(); }

const handlers = {
  onHand(i) {
    if (ui.busy || state.over || !started) return;
    const card = state.player.hand[i]; if (!card) return;
    if (card.cost > state.player.stamps) { showToast("NOT ENOUGH STAMPS"); return; }
    ui.selected = ui.selected === i ? -1 : i; sfx.pick(); refresh();
  },
  onSlot(lane) {
    if (ui.busy || state.over || ui.selected < 0) return;
    const res = playCard(state, "player", ui.selected, lane);
    if (!res) { showToast("WRONG ROUTE"); return; }
    ui.selected = -1;
    if (res.sorted) { showToast("SORTED! +1 ✉"); sfx.sorted(); } else sfx.deliver();
    refresh();
  },
  onStrike(lane) {
    if (ui.busy || state.over) return;
    const res = attackWith(state, "player", lane);
    if (!res) return;
    if (res.back === 0 && res.dealt > 0) { sfx.faceHit(); floatNumber(lane, "rival", `-${res.dealt}`); }
    else { sfx.hit(); floatNumber(lane, "rival", res.dealt ? `-${res.dealt}` : "🛡"); }
    refresh();
  },
};

function endTurn() {
  if (ui.busy || state.over || !started) return;
  ui.selected = -1; ui.busy = true; sfx.turn();
  endPlayerTurn(state); refresh();
  setTimeout(() => {
    const actions = runRivalTurn(state);
    ui.busy = false;
    if (actions.some((a) => a.type === "attack" && a.back === 0)) sfx.faceHit(); else if (actions.length) sfx.deliver();
    if (actions.some((a) => a.sorted)) showToast("POSTMASTER SORTED!");
    refresh();
  }, 850);
}

document.getElementById("btn-end-turn").addEventListener("click", endTurn);
document.getElementById("btn-restart").addEventListener("click", restart);
document.getElementById("btn-help").addEventListener("click", () =>
  showOverlay(titleScreenHtml(), () => { started = true; refresh(); }));
document.getElementById("btn-sound").addEventListener("click", (e) => {
  e.target.textContent = sfx.toggleMute() ? "🔇 Muted" : "🔊 Sound";
});
document.addEventListener("keydown", (e) => {
  if (overlay.classList.contains("show") && (e.key === "Enter" || e.key === " ")) {
    overlay.querySelector(".cta")?.click(); return;
  }
  if (e.key >= "1" && e.key <= "8") handlers.onHand(Number(e.key) - 1);
  else if (["q", "w", "e"].includes(e.key.toLowerCase()))
    handlers.onSlot(LANES[["q", "w", "e"].indexOf(e.key.toLowerCase())]);
  else if (e.key === " " || e.key === "Enter") { e.preventDefault(); endTurn(); }
  else if (e.key.toLowerCase() === "r") restart();
  else if (e.key.toLowerCase() === "m") document.getElementById("btn-sound").click();
  else if (e.key.toLowerCase() === "h") document.getElementById("btn-help").click();
});

// --- Staged states so screenshots are real renders of a rich mid-duel ---
function place(side, lane, id, hp, ready = true) {
  const base = cardById(id);
  state[side].board[lane] = { ...base, uid: `${id}-shot`, hp: hp ?? base.guard,
    shield: base.keyword === "insured", ready, justPlayed: false };
}
function handOf(side, ids) { state[side].hand = ids.map((id, i) => ({ uid: `${id}-h${i}`, ...cardById(id) })); }
function stageTable() {
  state.round = 5; state.player.hp = 19; state.rival.hp = 14;
  state.player.stamps = 4; state.player.maxStamps = 6;
  state.rival.stamps = 2; state.rival.maxStamps = 6;
  place("rival", "rail", "saxophone", 2); place("rival", "river", "barrel", 4); place("rival", "sky", "balloon", 3);
  place("player", "rail", "typewriter", 4); place("player", "river", "aquarium", 5); place("player", "sky", "pigeon", 1);
  handOf("player", ["postcard", "teacups", "boots", "anvil", "letter"]);
  handOf("rival", ["kettle", "ferry", "glider", "whale"]);
  state.lastRoute = "sky"; state.sortedChain = 1;
  state.intent = "Intent: blocks your Sky route, then strikes your weakest parcel.";
  state.log = ["Postmaster delivers Weather Balloon to the Sky route.",
    "SORTED! Tidy Sky pile — +1 stamp (chain 1).",
    "Carrier Pigeon crashes into Weather Balloon for 5.",
    "FULL CIRCUIT — every parcel +2 power!"];
  started = true; ui.selected = 3; // Grand Piano Anvil lifted, road = any route
}
function stageEnd(kind) {
  stageTable(); ui.selected = -1;
  if (kind === "win") { state.rival.hp = 0; state.player.hp = 11; state.over = "win"; }
  else { state.player.hp = 0; state.rival.hp = 9; state.over = "loss"; }
  state.round = 8; refresh();
  overlay.innerHTML = endScreenHtml(state); overlay.classList.add("show");
  overlay.querySelector(".cta")?.addEventListener("click", () => { overlay.classList.remove("show"); restart(); });
}

const shot = params.get("shot");
if (shot === "table") { stageTable(); refresh(); }
else if (shot === "win" || shot === "loss") stageEnd(shot);
else if (shot === "title") { stageTable(); ui.selected = -1; refresh(); showOverlay(titleScreenHtml(), () => { started = true; }); }
else { refresh(); showOverlay(titleScreenHtml(), () => { started = true; sfx.turn(); refresh(); }); }
