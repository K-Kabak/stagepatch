import type { IncomingMessage, ServerResponse } from "node:http";
import { merge, valid, type Item } from "../model.ts";
export default async function handler(
  req: IncomingMessage & { body: unknown },
  res: ServerResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.writeHead(405).end();
  const auth = req.headers.authorization;
  if (!auth || !/^Bearer [a-f0-9]{64}$/.test(auth))
    return res.writeHead(401).end();
  try {
    const input =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    if (!Array.isArray(input) || input.length > 256 || !input.every(valid))
      return res.writeHead(400).end();
    const clean = (items: Item[]) =>
      items.map(({ id, name, x, y, ch, rev, deleted, kind }) => ({
        id,
        name,
        x,
        y,
        ch,
        rev,
        deleted,
        ...(kind === undefined ? {} : { kind }),
      }));
    const exchange = async (expected: number, payload: Item[]) => {
      const response = await fetch(
        "https://emdepyxahnxxfeofupbt.supabase.co/rest/v1/rpc/exchange",
        {
          method: "POST",
          headers: {
            apikey: process.env.DB_PUBLIC_KEY!,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ secret: auth.slice(7), expected, payload }),
          signal: AbortSignal.timeout(4500),
        },
      );
      if (!response.ok) throw Error();
      const { version, items } = await response.json();
      if (!Array.isArray(items) || !items.every(valid)) throw Error();
      return { version, items: clean(items) };
    };
    let state = await exchange(-1, []);
    for (let attempt = 0; attempt < 4; attempt++) {
      const next = merge(state.items, clean(input));
      if (next.length > 256) return res.writeHead(409).end();
      if (JSON.stringify(next) === JSON.stringify(state.items))
        return res
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify(next));
      state = await exchange(state.version, next);
    }
    res.writeHead(503).end();
  } catch (e) {
    res.writeHead(e instanceof SyntaxError ? 400 : 503).end();
  }
}
