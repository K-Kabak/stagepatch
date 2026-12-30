import { randomBytes } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { readLegacy, merge, valid, type Item } from "../model.ts";
export default async function handler(
  req: IncomingMessage & { body: unknown },
  res: ServerResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.writeHead(405).end();
  const auth = req.headers.authorization;
  if (!auth || !/^Bearer i?[a-f0-9]{64}$/.test(auth))
    return res.writeHead(401).end();
  try {
    const input =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const secret = auth.slice(7);
    const guest = secret.startsWith("i");
    const endpoint = "https://emdepyxahnxxfeofupbt.supabase.co/rest/v1/rpc/";
    if (input?.action === "invite" || input?.action === "revoke") {
      if (guest) return res.writeHead(403).end();
      const ticket =
        input.action === "invite"
          ? "i" + randomBytes(32).toString("hex")
          : null;
      const response = await fetch(endpoint + "manage_stage_invite", {
        method: "POST",
        headers: {
          apikey: process.env.DB_PUBLIC_KEY!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ secret, ticket }),
      });
      if (!response.ok || (await response.json()) !== true)
        return res.writeHead(503).end();
      return res
        .writeHead(200, { "Content-Type": "application/json" })
        .end(JSON.stringify({ ticket }));
    }
    if (!Array.isArray(input) || input.length > 256 || !input.every(valid))
      return res.writeHead(400).end();
    const exchange = async (expected: number, payload: Item[]) => {
      const response = await fetch(
        endpoint + (guest ? "guest_exchange" : "exchange"),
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
      const result = await response.json();
      if (!result && guest) throw new Error("expired");
      const { version } = result;
      const items = Array.isArray(result.items)
        ? result.items.map(readLegacy)
        : null;
      if (!Array.isArray(items) || !items.every(valid)) throw Error();
      return { version, items: items.map((item: Item) => merge([item])[0]) };
    };
    let state = await exchange(-1, []);
    for (let attempt = 0; attempt < 4; attempt++) {
      const next = merge(state.items, input);
      if (next.length > 256 || !next.every(valid))
        return res.writeHead(409).end();
      if (JSON.stringify(next) === JSON.stringify(state.items))
        return res
          .writeHead(200, { "Content-Type": "application/json" })
          .end(JSON.stringify(next));
      state = await exchange(state.version, next);
    }
    res.writeHead(503).end();
  } catch (e) {
    res
      .writeHead(
        e instanceof SyntaxError
          ? 400
          : e instanceof Error && e.message === "expired"
            ? 403
            : 503,
      )
      .end();
  }
}
