// cards.js — the parcel pool: four delivery routes told apart by colour AND shape.
export const ROUTES = {
  rail:  { label: "Rail",  shape: "▲", color: "#c0392b", lane: "rail" },
  river: { label: "River", shape: "●", color: "#2471a3", lane: "river" },
  sky:   { label: "Sky",   shape: "◆", color: "#7d3c98", lane: "sky" },
  road:  { label: "Road",  shape: "■", color: "#b9770e", lane: null }, // road cards may use any lane
};
export const LANES = ["rail", "river", "sky"];

// keyword: express = attacks the turn it lands · insured = first hit is absorbed
// fragile = breaks after attacking · priority = draw · refund = gain stamps
// return = bounce the opposing parcel · mend = restore office HP · heavy = splash
export const CARD_POOL = [
  { id: "postcard",   name: "Bold Postcard",     route: "road",  cost: 1, power: 2, guard: 1, art: "💌", keyword: "express",  text: "Express — strikes the turn it lands." },
  { id: "letter",     name: "Urgent Letter",     route: "sky",   cost: 1, power: 1, guard: 2, art: "✉️", keyword: "priority", text: "Priority — draw a card when delivered." },
  { id: "stampsheet", name: "Sheet of Stamps",   route: "road",  cost: 1, power: 0, guard: 3, art: "🎟️", keyword: "refund",   text: "Refund — gain 1 stamp when delivered." },
  { id: "kettle",     name: "Copper Kettle",     route: "rail",  cost: 2, power: 3, guard: 2, art: "🫖", keyword: null,       text: "Still warm. Handle with oven gloves." },
  { id: "ferry",      name: "River Ferry Crate", route: "river", cost: 2, power: 2, guard: 4, art: "⛴️", keyword: null,       text: "Slow, steady, almost unsinkable." },
  { id: "pigeon",     name: "Carrier Pigeon",    route: "sky",   cost: 2, power: 3, guard: 1, art: "🕊️", keyword: "express",  text: "Express — strikes the turn it lands." },
  { id: "teacups",    name: "Fragile Teacups",   route: "river", cost: 2, power: 4, guard: 1, art: "🍵", keyword: "fragile",  text: "Fragile — breaks after it strikes." },
  { id: "typewriter", name: "Iron Typewriter",   route: "rail",  cost: 3, power: 3, guard: 5, art: "⌨️", keyword: "insured",  text: "Insured — the first hit is absorbed." },
  { id: "barrel",     name: "Pickle Barrel",     route: "river", cost: 3, power: 4, guard: 4, art: "🛢️", keyword: null,       text: "Brined for the long voyage." },
  { id: "glider",     name: "Paper Glider",      route: "sky",   cost: 3, power: 4, guard: 2, art: "🛩️", keyword: "priority", text: "Priority — draw a card when delivered." },
  { id: "boots",      name: "Seven-League Boots",route: "road",  cost: 3, power: 3, guard: 3, art: "🥾", keyword: "return",   text: "Return to sender — bounce the parcel opposite." },
  { id: "saxophone",  name: "Brass Saxophone",   route: "rail",  cost: 4, power: 5, guard: 3, art: "🎷", keyword: null,       text: "The whole depot hears it coming." },
  { id: "aquarium",   name: "Goldfish Aquarium", route: "river", cost: 4, power: 3, guard: 6, art: "🐠", keyword: "mend",     text: "Mend — restore 3 office HP when delivered." },
  { id: "balloon",    name: "Weather Balloon",   route: "sky",   cost: 4, power: 5, guard: 4, art: "🎈", keyword: "insured",  text: "Insured — the first hit is absorbed." },
  { id: "anvil",      name: "Grand Piano Anvil", route: "road",  cost: 5, power: 6, guard: 5, art: "🎹", keyword: "heavy",    text: "Heavy — strikes splash 1 to neighbours." },
  { id: "locomotive", name: "Locomotive Crate",  route: "rail",  cost: 5, power: 6, guard: 6, art: "🚂", keyword: null,       text: "Freight that freight fears." },
  { id: "whale",      name: "Postage Whale",     route: "river", cost: 6, power: 7, guard: 7, art: "🐋", keyword: "insured",  text: "Insured — the first hit is absorbed." },
  { id: "zeppelin",   name: "Mail Zeppelin",     route: "sky",   cost: 6, power: 8, guard: 5, art: "🛸", keyword: "express",  text: "Express — strikes the turn it lands." },
];

export function cardById(id) { return CARD_POOL.find((c) => c.id === id) || CARD_POOL[0]; }

// A 24-card sorting-office deck: cheap openers, a fat middle, two legends.
export function buildDeck() {
  const recipe = [
    "postcard", "postcard", "letter", "letter", "stampsheet",
    "kettle", "kettle", "ferry", "ferry", "pigeon", "teacups", "teacups",
    "typewriter", "barrel", "glider", "boots",
    "saxophone", "aquarium", "balloon",
    "anvil", "locomotive", "whale", "zeppelin", "letter",
  ];
  return recipe.map((id, i) => ({ uid: `${id}-${i}`, ...cardById(id) }));
}
