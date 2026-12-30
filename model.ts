import {bus} from './patch.ts'
export type Item = {
  kind?: number;
  id: string;
  name: string;
  x: number;
  y: number;
  ch: number;
  rev: number;
  deleted: boolean;
};
export function valid(a: Item) {
  return (
    !!a &&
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
    (bus(a.kind)==="Stage"?a.ch===0:a.ch>=1&&a.ch<=(bus(a.kind)==="Out"?16:32)) &&
    a.rev >= 0 &&
    a.rev < 1e12 &&
    typeof a.deleted === "boolean"
  );
}
export function merge(...sets: Item[][]) {
  const map = new Map<string, Item>();
  for (const a of sets.flat()) {
    const b = map.get(a.id);
    if (
      !b ||
      a.rev > b.rev ||
      (a.rev === b.rev && JSON.stringify(a) > JSON.stringify(b))
    )
      map.set(a.id, a);
  }
  return [...map.values()].sort(
    (a, b) => a.ch - b.ch || a.id.localeCompare(b.id),
  );
}
export function conflicts(list: Item[]) {
  const live = list.filter((a) => !a.deleted);
  return live.filter((a) => live.some((b) => a.id !== b.id && a.ch!==0 && bus(a.kind)===bus(b.kind)&&a.ch===b.ch));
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
