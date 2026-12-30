import type { Item } from "./model.ts";
export function bus(type = 8) {
  if (type === 7) return "Stage";
  if (type === 6 || type === 9 || type === 10) return "Out";
  return "In";
}
export function free(items: Item[], type: number, except = "") {
  const group = bus(type);
  if (group === "Stage") return 0;
  const used = new Set(
    items
      .filter((a) => !a.deleted && a.id !== except && bus(a.kind) === group)
      .map((a) => a.ch),
  );
  for (let n = 1; n <= (group === "In" ? 32 : 16); n++)
    if (!used.has(n)) return n;
  return null;
}
export function label(a: Item) {
  return bus(a.kind) === "Stage"
    ? "—"
    : (bus(a.kind) === "Out" ? "O" : "") + String(a.ch).padStart(2, "0");
}
