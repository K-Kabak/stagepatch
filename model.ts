import { heads, type Clock } from "./versions.ts";
import { bus } from "./patch.ts";
export type Item = {
  clock?: Clock;
  alternatives?: Item[];
  kind?: number;
  id: string;
  name: string;
  x: number;
  y: number;
  ch: number;
  rev: number;
  deleted: boolean;
};
export function valid(a: Item): boolean {
  return (
    !!a &&
    (a.clock === undefined ||
      (!!a.clock &&
        typeof a.clock === "object" &&
        !Array.isArray(a.clock) &&
        Object.keys(a.clock).length > 0 &&
        Object.keys(a.clock).length <= 128 &&
        Object.entries(a.clock).every(
          ([k, n]) =>
            /^[a-f0-9]{32}$/.test(k) &&
            Number.isSafeInteger(n) &&
            n > 0 &&
            n <= a.rev,
        ))) &&
    (a.alternatives === undefined ||
      (Array.isArray(a.alternatives) &&
        a.alternatives.length <= 16 &&
        a.alternatives.every(
          (b) => b && b.id === a.id && b.alternatives === undefined && valid(b),
        ))) &&
    (a.kind === undefined ||
      (Number.isInteger(a.kind) && a.kind >= 0 && a.kind <= 10)) &&
    typeof a.id === "string" &&
    /^[a-z0-9-]{1,40}$/.test(a.id) &&
    typeof a.name === "string" &&
    !!a.name.trim() &&
    a.name.length <= 40 &&
    [a.x, a.y, a.ch, a.rev].every(Number.isSafeInteger) &&
    a.x >= 0 &&
    a.x <= 100 &&
    a.y >= 0 &&
    a.y <= 100 &&
    (bus(a.kind) === "Stage"
      ? a.ch === 0
      : a.ch >= 1 && a.ch <= (bus(a.kind) === "Out" ? 16 : 32)) &&
    a.rev >= 0 &&
    a.rev < 1e12 &&
    typeof a.deleted === "boolean"
  );
}
// Pre-bank clients persisted stands and monitors with input numbers.
export function readLegacy(a: Item): Item {
  if (a?.kind === 7 && Number.isInteger(a.ch) && a.ch > 0 && a.ch <= 32)
    return { ...a, ch: 0 };
  if (a?.kind === 6 && Number.isInteger(a.ch) && a.ch > 16 && a.ch <= 32)
    return { ...a, ch: a.ch - 16 };
  return a;
}
export function merge(...sets: Item[][]) {
  const groups = new Map<string, Item[]>();
  for (const item of sets.flat()) {
    const list = groups.get(item.id) ?? [];
    list.push(item);
    groups.set(item.id, list);
  }
  return [...groups.values()]
    .map(heads)
    .sort((a, b) => a.ch - b.ch || a.id.localeCompare(b.id));
}
export function conflicts(list: Item[]) {
  const live = list.filter((a) => !a.deleted);
  return live.filter((a) =>
    live.some(
      (b) =>
        a.id !== b.id &&
        a.ch !== 0 &&
        bus(a.kind) === bus(b.kind) &&
        a.ch === b.ch,
    ),
  );
}
export const sample = [
  "Lead vocal",
  "Guitar",
  "Bass",
  "Drums",
  "Keys",
  "Backing vox",
].map((name, i) => ({
  name,
  id: "mic-" + i,
  ch: i + 1,
  x: [49, 16, 82, 42, 73, 25][i],
  y: [78, 55, 59, 20, 19, 83][i],
  rev: 0,
  deleted: false,
}));
