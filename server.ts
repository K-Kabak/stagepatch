import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { merge, valid, type Item } from "./model.ts";

export function app(path: string) {
  const db = new DatabaseSync(path);
  db.exec(
    "CREATE TABLE IF NOT EXISTS rooms(key TEXT PRIMARY KEY, data TEXT NOT NULL CHECK(json_valid(data))) STRICT",
  );
  const read = db.prepare("SELECT data FROM rooms WHERE key=?");
  const write = db.prepare("INSERT OR REPLACE INTO rooms VALUES(?,?)");
  const assets = new Map(
    ["/", "/sw.js", ...requireAssets()].map((url) => [
      url,
      readFileSync("dist" + (url === "/" ? "/index.html" : url)),
    ]),
  );
  return createServer(async (req, res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    const url = req.url || "/";
    if (assets.has(url)) {
      res.setHeader(
        "Content-Type",
        url === "/"
          ? "text/html"
          : url.endsWith(".css")
            ? "text/css"
            : "text/javascript",
      );
      return res.end(assets.get(url));
    }
    if (url != "/sync" || req.method != "POST") return res.writeHead(404).end();
    const token = req.headers.authorization;
    if (!token || !/^Bearer [a-f0-9]{64}$/.test(token))
      return res.writeHead(401).end();
    const key = createHash("sha256").update(token).digest("hex");
    res.setHeader("Cache-Control", "no-store");
    try {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 64000) return res.writeHead(413).end();
      }
      const incoming = JSON.parse(body);
      if (!Array.isArray(incoming) || !incoming.every(valid))
        return res.writeHead(400).end();
      const row = read.get(key);
      const items = merge(
        row ? JSON.parse(String(row.data)) : [],
        incoming.map(({ id, name, x, y, ch, rev, deleted, kind }: Item) => ({
          id,
          name,
          x,
          y,
          ch,
          rev,
          deleted,
          ...(kind === undefined ? {} : { kind }),
        })),
      );
      if (items.length > 256) return res.writeHead(409).end();
      const data = JSON.stringify(items);
      if (data !== row?.data) write.run(key, data);
      res.writeHead(200, { "Content-Type": "application/json" }).end(data);
    } catch (error) {
      res.writeHead(error instanceof SyntaxError ? 400 : 500).end();
    }
  });
}
import { readdirSync } from "node:fs";
function requireAssets() {
  return readdirSync("dist/assets").map((file) => "/assets/" + file);
}
if (import.meta.main)
  app("stage.db").listen(Number(process.env.PORT || 3000), "127.0.0.1");
