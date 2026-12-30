import type { Item } from "./model.ts";
export type Clock = Record<string, number>;
export function versions(a: Item): Item[] {
  const { alternatives, ...head } = a;
  return [head, ...(alternatives ?? [])];
}
function dominates(a: Item, b: Item) {
  if (!a.clock || !b.clock)
    return a.clock ? a.rev > b.rev : !b.clock && a.rev > b.rev;
  const ac = a.clock,
    bc = b.clock;
  return (
    Object.keys(bc).every((k) => (ac[k] ?? 0) >= bc[k]) &&
    Object.keys(ac).some((k) => ac[k] > (bc[k] ?? 0))
  );
}
export function normalize(a: Item): Item {
  const { id, name, x, y, ch, rev, deleted, kind, clock } = a;
  return {
    id,
    name,
    x,
    y,
    ch,
    rev,
    deleted,
    ...(kind === undefined ? {} : { kind }),
    ...(clock
      ? { clock: Object.fromEntries(Object.entries(clock).sort()) }
      : {}),
  };
}
export function heads(list: Item[]) {
  const unique = new Map<string, Item>();
  for (const item of list.flatMap(versions)) {
    const a = normalize(item);
    unique.set(JSON.stringify(a), a);
  }
  const all = [...unique.values()];
  const candidates = all.filter((a) => !all.some((b) => dominates(b, a)));
  candidates.sort(
    (a, b) => b.rev - a.rev || (JSON.stringify(a) > JSON.stringify(b) ? -1 : 1),
  );
  const [head, ...rest] = candidates;
  return rest.length ? { ...head, alternatives: rest } : head;
}
export function commit(a: Item, change: Partial<Item>, actor: string) {
  const clock: Clock = {};
  for (const v of versions(a))
    for (const [k, n] of Object.entries(v.clock ?? {}))
      clock[k] = Math.max(clock[k] ?? 0, n);
  clock[actor] = (clock[actor] ?? 0) + 1;
  return normalize({
    ...a,
    ...change,
    clock,
    rev: Math.max(...versions(a).map((v) => v.rev)) + 1,
  });
}
