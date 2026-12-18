// render.js — draws the sorting-office table from engine state.
import { ROUTES, LANES } from "./cards.js";
import { MAX_HP, legalLanes, effectivePower, fullCircuit } from "./engine.js";

const $ = (id) => document.getElementById(id);
export const ui = { selected: -1, busy: false };

function duelistHtml(side, icon) {
  const pct = Math.max(0, Math.round((side.hp / MAX_HP) * 100));
  const stamps = "✉".repeat(Math.max(0, side.stamps)) + "·".repeat(Math.max(0, side.maxStamps - side.stamps));
  return `<div class="who"><span>${icon} ${side.name}</span><span>❤ ${side.hp}</span></div>
    <div class="title">${side.title}</div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div></div>
    <div class="stats"><span class="stamps" title="Stamps to spend">${stamps} ${side.stamps}</span>
    <span>🂠 ${side.deck.length}</span><span>♻ ${side.discard.length}</span></div>`;
}
export function cardHtml(card, opts = {}) {
  const route = ROUTES[card.route];
  const power = opts.power ?? card.power, guard = opts.hp ?? card.guard;
  return `<div class="card route-${card.route} ${opts.cls || ""}" ${opts.attrs || ""}>
    <div class="cost" title="Stamp cost">${card.cost}</div>
    <div class="route-tag" style="color:${route.color}">${route.shape} ${route.label} route</div>
    <div class="art">${card.art}</div>
    <div class="name">${card.name}</div>
    <div class="text">${card.text}</div>
    <div class="pips"><span class="pip pow" title="Power">⚔ ${power}</span>
    <span class="pip grd" title="Guard">🛡 ${guard}</span></div></div>`;
}

export function renderAll(state, handlers) {
  $("round-banner").textContent = state.over
    ? "Duel settled — the ledger is closed"
    : `Round ${state.round} · ${state.turn === "player" ? "Your delivery" : "Postmaster is sorting…"}`;
  $("rival-panel").innerHTML = duelistHtml(state.rival, "🎩");
  $("player-panel").innerHTML = duelistHtml(state.player, "🧑‍✈️");
  $("rival-intent").innerHTML = `<b>👁 POSTMASTER'S INTENT</b><br>${state.intent.replace(/^Intent: /, "")}`;
  $("rival-hand").innerHTML = state.rival.hand.map(() => `<div class="card-back">✉</div>`).join("")
    || `<div style="font-style:italic;color:#4a5875">empty tray</div>`;

  const circuit = fullCircuit(state.player);
  $("combo-meter").innerHTML =
    `<b>Sorting combos</b><br>Same route twice in a row = <b>SORTED!</b> +1 stamp` +
    (state.sortedChain ? ` · chain ×${state.sortedChain}` : "") +
    `<br>Three different routes on your side = <b>FULL CIRCUIT</b> +2 power` +
    (circuit ? ` · <b>ACTIVE!</b>` : "") +
    `<br>Last route: ${state.lastRoute ? ROUTES[state.lastRoute].shape + " " + ROUTES[state.lastRoute].label : "—"}`;

  // Lanes: rival slot, versus line, player slot.
  const selectedCard = ui.selected >= 0 ? state.player.hand[ui.selected] : null;
  const targets = selectedCard && !ui.busy ? legalLanes(state, state.player, selectedCard) : [];
  $("lanes").innerHTML = LANES.map((lane) => {
    const foe = state.rival.board[lane], mine = state.player.board[lane];
    const foeHtml = foe
      ? cardHtml(foe, { power: effectivePower(state, state.rival, lane), hp: foe.hp,
          cls: foe.shield ? "shielded" : "", attrs: `data-lane="${lane}" data-side="rival"` })
      : `<span>no parcel</span>`;
    const mineHtml = mine
      ? cardHtml(mine, { power: effectivePower(state, state.player, lane), hp: mine.hp,
          cls: `${mine.shield ? "shielded" : ""} ${mine.ready && !ui.busy ? "ready" : "spent"}`,
          attrs: `data-lane="${lane}" data-side="player" title="${mine.ready ? "Click to strike!" : "Resting until next round"}"` })
      : `<span>${targets.includes(lane) ? "▼ deliver here ▼" : "empty route"}</span>`;
    return `<div class="lane lane-${lane}">
      <h3>${ROUTES[lane].shape} ${ROUTES[lane].label.toUpperCase()} ROUTE</h3>
      <div class="lane-sub">${lane === "rail" ? "heavy freight, straight lines" : lane === "river" ? "slow water, deep guard" : "fast air, fragile wings"}</div>
      <div class="slot ${foe ? "" : "empty"}">${foeHtml}</div>
      <div class="vs-line">— ⚔ versus ⚔ —</div>
      <div class="slot ${mine ? "" : "empty"} ${targets.includes(lane) ? "targetable" : ""}" data-slot="${lane}">${mineHtml}</div>
    </div>`;
  }).join("");

  $("player-hand").innerHTML = state.player.hand.map((card, i) =>
    cardHtml(card, { cls: `${i === ui.selected ? "selected" : ""} ${card.cost > state.player.stamps ? "unaffordable" : ""}`,
      attrs: `data-hand="${i}" title="Key ${i + 1}"` })).join("")
    || `<div style="font-style:italic">Your tray is empty — end the turn to draw.</div>`;

  $("log").innerHTML = state.log.slice(-3).map((l) => `<div>${l}</div>`).join("");
  $("btn-end-turn").disabled = ui.busy || !!state.over;
  $("hint").textContent = state.over ? "The duel is settled. Restart for a rematch."
    : ui.busy ? "The Postmaster General is sorting… watch the intent panel."
    : selectedCard ? `Delivering ${selectedCard.name} — click a glowing ${selectedCard.route === "road" ? "route (road goes anywhere!)" : ROUTES[selectedCard.route].label + " route"} slot, or press Q/W/E.`
    : "Pick a card (click or keys 1–8), deliver it to its route, click a green parcel to strike. Space ends turn.";

  // Wire clicks.
  document.querySelectorAll("[data-hand]").forEach((el) =>
    el.addEventListener("click", () => handlers.onHand(Number(el.dataset.hand))));
  document.querySelectorAll("[data-slot]").forEach((el) =>
    el.addEventListener("click", () => handlers.onSlot(el.dataset.slot)));
  document.querySelectorAll('[data-side="player"]').forEach((el) =>
    el.addEventListener("click", (ev) => { ev.stopPropagation(); handlers.onStrike(el.dataset.lane); }));
}

export function showToast(text) {
  const toast = $("toast"); toast.textContent = text; toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 1100);
}
export function floatNumber(lane, side, text) {
  const slot = document.querySelector(`.lane-${lane} .slot${side === "player" ? "[data-slot]" : ":not([data-slot])"}`);
  if (!slot) return;
  const el = document.createElement("div"); el.className = "float-num"; el.textContent = text;
  el.style.left = "45%"; el.style.top = "10px"; slot.style.position = "relative"; slot.appendChild(el);
  slot.classList.add("shake"); setTimeout(() => { el.remove(); slot.classList.remove("shake"); }, 1050);
}

export function titleScreenHtml() {
  return `<div class="panel">
    <div class="big-stamp">✉</div>
    <h1>PARCEL <em>&amp;</em> POSTMARK</h1>
    <div class="tagline">A sorting-office card duel against the Postmaster General — deliver, sort, strike.</div>
    <div class="route-legend">
      <span style="color:#c0392b">▲ RAIL</span><span style="color:#2471a3">● RIVER</span>
      <span style="color:#7d3c98">◆ SKY</span><span style="color:#b9770e">■ ROAD (any route)</span>
    </div>
    <div class="rules-grid">
      <div class="rule"><b>✉ Spend stamps, deliver parcels</b>Each round your stamp purse grows (3 → 6). A parcel lands on its own route — road parcels go anywhere — and strikes the parcel opposite, or the office behind it.</div>
      <div class="rule"><b>🔀 Sort for combos</b>Two same-route deliveries in a row: <b>SORTED!</b> +1 stamp. Three different routes standing: <b>FULL CIRCUIT</b>, every parcel +2 power. Order is a weapon.</div>
      <div class="rule"><b>👁 Read the intent</b>The Postmaster telegraphs every plan. Block the route he targets, return his biggest parcel to sender, and drop his office from ❤ 26 to zero.</div>
    </div>
    <button class="cta" id="btn-start">▶ START THE DUEL</button>
    <div style="margin-top:10px;font-style:italic;color:#4a5875">Mouse or keys 1–8 · Q/W/E · Space · 18 parcel kinds · Express, Insured, Fragile, Heavy &amp; more</div>
  </div>`;
}
export function endScreenHtml(state) {
  const win = state.over === "win", draw = state.over === "draw";
  return `<div class="panel">
    <div class="big-stamp">${win ? "🏆" : draw ? "🤝" : "📮"}</div><br>
    <div class="verdict ${win ? "win" : "loss"}">${win ? "DELIVERED!" : draw ? "DEAD LETTER" : "RETURNED"}</div>
    <div class="score-line">${win
      ? "The Postmaster General stamps your victory in red ink.<br>Every parcel home, every route yours."
      : draw ? "Both offices fall on the same round. The ledger refuses to choose."
      : "Your office is buried under undelivered mail.<br>The Postmaster General keeps the keys — this time."}
      <br><b>Final score — You ❤ ${Math.max(0, state.player.hp)} · Postmaster ❤ ${Math.max(0, state.rival.hp)} · ${state.round} rounds</b></div>
    <button class="cta" id="btn-again">↻ REMATCH</button>
  </div>`;
}
