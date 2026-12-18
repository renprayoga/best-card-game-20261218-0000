// engine.js — duel rules: turns, stamps, sorting combos, combat, Postmaster AI.
import { buildDeck, LANES, ROUTES } from "./cards.js";

export const MAX_HP = 26;
export const MAX_HAND = 8;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export function shuffle(deck, rng) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
function freshSide(name, title, rng) {
  return { name, title, hp: MAX_HP, stamps: 3, maxStamps: 3, fatigue: 0,
    deck: shuffle(buildDeck(), rng), hand: [], discard: [],
    board: { rail: null, river: null, sky: null } };
}
export function newDuel(seed = Date.now() % 2147483647) {
  const rng = makeRng(seed);
  const state = { seed, rng, round: 1, turn: "player", over: null,
    player: freshSide("You", "Junior Sorter, Night Shift", rng),
    rival: freshSide("Postmaster General", "Keeper of the Undelivered", rng),
    log: [], lastRoute: null, sortedChain: 0, intent: "" };
  state.rival.hp = MAX_HP - 2; // the Postmaster starts two stamps behind on paperwork
  drawCards(state, state.player, 5); drawCards(state, state.rival, 5);
  state.intent = planIntent(state);
  logLine(state, "The sorting office falls silent. First delivery is yours.");
  return state;
}
export function logLine(state, text) { state.log.push(text); if (state.log.length > 5) state.log.shift(); }

export function drawCards(state, side, n) {
  for (let i = 0; i < n; i++) {
    if (!side.deck.length) {
      if (!side.discard.length) { side.fatigue++; side.hp -= side.fatigue;
        logLine(state, `${side.name} rummages an empty sack — fatigue ${side.fatigue}!`); continue; }
      side.deck = shuffle(side.discard.splice(0), state.rng);
      logLine(state, `${side.name} reshuffles the returned mail.`);
    }
    const card = side.deck.pop();
    if (side.hand.length >= MAX_HAND) { side.discard.push(card); logLine(state, `${side.name}'s tray overflows — ${card.name} is discarded.`); }
    else side.hand.push(card);
  }
  checkOver(state);
}

// A lane accepts its own route, or any road card.
export function legalLanes(state, side, card) {
  return LANES.filter((lane) => !side.board[lane] && (card.route === "road" || card.route === lane));
}
export function fullCircuit(side) {
  const routes = LANES.map((l) => side.board[l]?.route).filter(Boolean);
  return routes.length === 3 && new Set(routes).size === 3;
}
export function effectivePower(state, side, lane) {
  const card = side.board[lane]; if (!card) return 0;
  return card.power + (fullCircuit(side) ? 2 : 0);
}

export function playCard(state, sideKey, handIndex, lane) {
  const side = state[sideKey], foe = state[sideKey === "player" ? "rival" : "player"];
  const card = side.hand[handIndex];
  if (!card || state.over || card.cost > side.stamps || !legalLanes(state, side, card).includes(lane)) return null;
  side.hand.splice(handIndex, 1); side.stamps -= card.cost;
  const placed = { ...card, hp: card.guard, shield: card.keyword === "insured",
    ready: card.keyword === "express", justPlayed: true };
  side.board[lane] = placed;
  logLine(state, `${side.name} delivers ${card.name} to the ${ROUTES[lane].label} route.`);
  // Sorting combo: same route twice in a row = a tidy pile, refund a stamp.
  let sorted = false;
  if (state.lastRoute === card.route && sideKey === state.turn) {
    state.sortedChain++; side.stamps = Math.min(side.maxStamps + 2, side.stamps + 1); sorted = true;
    logLine(state, `SORTED! Tidy ${ROUTES[card.route].label} pile — +1 stamp (chain ${state.sortedChain}).`);
  } else state.sortedChain = 0;
  state.lastRoute = card.route;
  if (fullCircuit(side)) logLine(state, `${side.name} completes a FULL CIRCUIT — every parcel +2 power!`);
  // On-delivery keywords.
  if (card.keyword === "priority") drawCards(state, side, 1);
  if (card.keyword === "refund") side.stamps = Math.min(side.maxStamps + 2, side.stamps + 1);
  if (card.keyword === "mend") side.hp = Math.min(MAX_HP, side.hp + 3);
  if (card.keyword === "return" && foe.board[lane]) {
    const bounced = foe.board[lane]; foe.board[lane] = null;
    if (foe.hand.length < MAX_HAND) foe.hand.push({ ...bounced }); else foe.discard.push(bounced);
    logLine(state, `RETURN TO SENDER — ${bounced.name} flies back to ${foe.name}'s tray!`);
  }
  checkOver(state);
  return { placed, sorted };
}

export function attackWith(state, sideKey, lane) {
  const side = state[sideKey], foe = state[sideKey === "player" ? "rival" : "player"];
  const attacker = side.board[lane];
  if (!attacker || !attacker.ready || state.over) return null;
  attacker.ready = false;
  const power = effectivePower(state, side, lane);
  const defender = foe.board[lane];
  let result;
  if (defender) {
    const dealt = damageParcel(state, foe, lane, power);
    const back = effectivePower(state, foe, lane);
    if (state[sideKey].board[lane]) damageParcel(state, side, lane, back);
    result = { lane, power, target: defender.name, dealt, back };
    logLine(state, `${attacker.name} crashes into ${defender.name} for ${dealt}.`);
  } else {
    foe.hp -= power;
    result = { lane, power, target: foe.name, dealt: power, back: 0 };
    logLine(state, `${attacker.name} bursts through — ${power} damage to ${foe.name}!`);
  }
  if (attacker.keyword === "heavy") {
    for (const other of LANES) if (other !== lane && foe.board[other]) damageParcel(state, foe, other, 1);
    logLine(state, "Heavy freight — neighbouring parcels take 1 splash.");
  }
  if (attacker.keyword === "fragile" && side.board[lane] === attacker) {
    side.board[lane] = null; side.discard.push(attacker);
    logLine(state, `${attacker.name} shatters after striking. Fragile!`);
  }
  checkOver(state);
  return result;
}
function damageParcel(state, side, lane, amount) {
  const card = side.board[lane]; if (!card || amount <= 0) return 0;
  if (card.shield) { card.shield = false; logLine(state, `${card.name}'s insurance absorbs the hit!`); return 0; }
  card.hp -= amount;
  if (card.hp <= 0) { side.board[lane] = null; side.discard.push(card); logLine(state, `${card.name} is wrecked and returned.`); }
  return amount;
}

export function startTurn(state, sideKey) {
  const side = state[sideKey];
  state.turn = sideKey; state.lastRoute = null; state.sortedChain = 0;
  // The player's purse grows a round ahead of the Postmaster's.
  side.maxStamps = Math.min(6, (sideKey === "player" ? 2 : 1) + state.round);
  side.stamps = side.maxStamps;
  for (const lane of LANES) if (side.board[lane]) { side.board[lane].ready = true; side.board[lane].justPlayed = false; }
  drawCards(state, side, sideKey === "player" && state.round === 1 ? 0 : 2);
}
export function endPlayerTurn(state) {
  if (state.over) return;
  state.round++;
  startTurn(state, "rival");
}

// The Postmaster telegraphs: the player can read and counter the plan.
export function planIntent(state) {
  const affordable = state.rival.hand.filter((c) => c.cost <= Math.min(6, 3 + state.round));
  const open = LANES.filter((l) => !state.rival.board[l]);
  const threats = LANES.filter((l) => state.player.board[l] && !state.rival.board[l]);
  if (state.rival.hp <= 8) return "Intent: digs in — guards every open route and mends if able.";
  if (threats.length) return `Intent: blocks your ${threats.map((l) => ROUTES[l].label).join(" + ")} route${threats.length > 1 ? "s" : ""}, then strikes your weakest parcel.`;
  if (affordable.some((c) => c.cost >= 5) && open.length) return "Intent: saving stamps for one huge parcel. Race it or return it.";
  return "Intent: delivers cheap parcels in tidy same-route piles, then attacks face where a route is open.";
}

// Greedy-but-readable AI: block threats, sort same routes, trade up, go face.
export function runRivalTurn(state, step) {
  const rival = state.rival, player = state.player;
  const actions = [];
  let guard = 12;
  while (guard-- > 0 && !state.over) {
    const plays = [];
    rival.hand.forEach((card, i) => {
      for (const lane of legalLanes(state, rival, card)) {
        if (card.cost > rival.stamps) continue;
        let score = card.power + card.guard - card.cost * 0.6;
        // Block a threat — but the Postmaster is proud, and sometimes lets one through.
        if (player.board[lane] && state.rng() > 0.3) score += 3 + effectivePower(state, player, lane) * 0.5;
        if (state.lastRoute === card.route) score += 2.5; // chase the SORTED refund
        if (card.keyword === "return" && player.board[lane]) score += 4;
        if (card.keyword === "mend" && rival.hp <= 12) score += 3;
        plays.push({ i, lane, score });
      }
    });
    if (!plays.length) break;
    plays.sort((a, b) => b.score - a.score);
    const best = plays[0];
    if (best.score < 0.5 && rival.hand.some((c) => c.cost >= 5)) break; // save for the big one
    const res = playCard(state, "rival", best.i, best.lane);
    if (!res) break;
    actions.push({ type: "play", lane: best.lane, sorted: res.sorted });
  }
  for (const lane of LANES) {
    const card = rival.board[lane]; if (!card?.ready || state.over) continue;
    const foe = player.board[lane];
    const power = effectivePower(state, rival, lane);
    const worthIt = !foe || foe.hp <= power || power >= 5 || card.keyword === "fragile";
    if (worthIt) { const r = attackWith(state, "rival", lane); if (r) actions.push({ type: "attack", ...r }); }
  }
  if (!state.over) { startTurn(state, "player"); state.intent = planIntent(state); }
  if (step) step(actions);
  return actions;
}

export function checkOver(state) {
  if (state.over) return state.over;
  if (state.rival.hp <= 0 && state.player.hp <= 0) state.over = "draw";
  else if (state.rival.hp <= 0) state.over = "win";
  else if (state.player.hp <= 0) state.over = "loss";
  return state.over;
}
