// THE GAME'S WIRE PRECISION, applied before any wire so every page sees the same values (the platform's default for a
// new game). Every NON-integer number this game sends is rounded to 3 decimals: millimetres for positions,
// milliradians for angles. Integers, strings and the keys listed in `exact` are never touched: add every seed, hash or
// running total the two sides must agree on bit for bit. The page reads it in src/net/client.ts, the room script (when
// the game has one) exports it as JX_NET_PRECISION. Delete both uses to send every value exactly as it is.
export const NETWORK_PRECISION = Object.freeze({ precision: 3, exact: Object.freeze(['seed']) });
