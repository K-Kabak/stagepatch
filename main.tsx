import { Rider } from "./Rider.tsx";
import "./production.css";
import { commit, versions } from "./versions.ts";
const actor = crypto.randomUUID().replaceAll("-", "");
import { free, bus, label } from "./patch.ts";
import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import {
  AudioLines,
  Mic,
  Guitar,
  Drum,
  KeyboardMusic,
  Plus,
  Printer,
  CloudOff,
  Radio,
  Trash2,
  Share2,
} from "lucide-react";
import {
  readLegacy,
  sample,
  valid,
  merge,
  conflicts,
  type Item,
} from "./model.ts";
import "./style.css";

const hosted = location.hostname === "k-kabak.github.io";
const room = location.hash.slice(1);
if (room && !/^i?[a-f0-9]{64}$/.test(room)) location.replace(location.pathname);
const guest = room.startsWith("i");
const endpoint = ["127.0.0.1", "localhost"].includes(location.hostname)
  ? "./sync"
  : "./api/sync";
const query = new URLSearchParams(location.search).get("project") || "";
const project = !room && /^[a-f0-9-]{36}$/.test(query) ? query : "";
const key = "stage-v1-" + (room || project);
const projects: Record<string, string> = JSON.parse(
  localStorage.getItem("stage-projects") || "{}",
);
function createProject(items: Item[], title: string) {
  const uuid = crypto.randomUUID();
  const stash = "stage-v1-" + uuid;
  localStorage.setItem(stash, JSON.stringify(items));
  localStorage.setItem(stash + "title", title);
  localStorage.setItem(
    "stage-projects",
    JSON.stringify({ ...projects, [uuid]: title }),
  );
  location.assign(location.pathname + "?project=" + uuid);
}
const channel = new BroadcastChannel(key);
const drafts = new Map<string, Item>();
function persistDraft(item: Item, name: string) {
  if (name.trim() && name.trim() !== item.name)
    drafts.set(item.id, { ...item, name: name.trim() });
  else drafts.delete(item.id);
}
let data: Item[] =
  JSON.parse(localStorage.getItem(key) || "null") ?? (guest ? [] : sample);
data = data.map(readLegacy);
let warning = "";
let paused = false;
let redraw = () => {};
function save(next: Item[], broadcast = false) {
  const stored = JSON.parse(localStorage.getItem(key) || "[]");
  const merged = merge(data, next, ...(paused ? [] : [stored.map(readLegacy)]));
  for (const [id, draft] of drafts) {
    const before = data.find((a) => a.id === id);
    const after = merged.find((a) => a.id === id);
    if (before && JSON.stringify(before) !== JSON.stringify(after)) {
      checkpoint(draft);
      drafts.delete(id);
      warning = "Remote change during rename. Your draft is in History.";
    }
  }
  data = merged;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    alert("Storage full. Keep this tab open.");
  }
  if (broadcast && !paused) channel.postMessage(data);
  redraw();
}
channel.onmessage = (e) => {
  if (!paused) save(e.data);
};
function update(a: Item, change: Partial<Item>, resolve = false) {
  const current = data.find((b) => b.id === a.id);
  if (
    current &&
    (JSON.stringify(current) !== JSON.stringify(a) ||
      (current.alternatives && !resolve))
  ) {
    checkpoint({ ...a, ...change });
    warning = "Source changed. Review history.";
    redraw();
    return;
  }
  if (current && change.x === undefined && change.y === undefined)
    checkpoint(current);
  const next = readLegacy(commit(a, change, actor));
  if (!valid(next)) {
    warning = "Invalid change or room version limit";
    redraw();
    return;
  }
  const others = data.filter(
    (b) => b.id !== a.id && !b.deleted && bus(b.kind) === bus(next.kind),
  );
  if (
    !next.deleted &&
    next.ch &&
    others.length >= (bus(next.kind) === "In" ? 32 : 16)
  ) {
    warning = "Patch bank full";
    redraw();
    return;
  }
  save([next], true);
}

import { gear, names, kind } from "./catalog.ts";
import {
  History,
  ChevronRight,
  LayoutGrid,
  ListMusic,
  Undo2,
} from "lucide-react";
const journal = key + "-history";
const history: Item[] = JSON.parse(localStorage.getItem(journal) || "[]");
function checkpoint(a: Item) {
  history.unshift(a);
  history.length = Math.min(80, history.length);
  try {
    localStorage.setItem(journal, JSON.stringify(history));
  } catch {
    warning = "History storage full";
  }
}

function App() {
  const [, refresh] = useState(0);
  redraw = () => refresh((i) => i + 1);
  const [id, select] = useState("mic-0");
  const [status, setStatus] = useState("Local");
  const [title, rename] = useState(
    localStorage.getItem(key + "title") || "Midnight Session",
  );
  const [projectsOpen, toggleProjects] = useState(false);
  const [notes, setNotes] = useState(localStorage.getItem(key + "notes") || "");
  const [scale, zoom] = useState(1);
  const live = data.filter((a) => !a.deleted);
  const bad = conflicts(data);
  const forks = data.filter((a) => a.alternatives);
  const chosen = live.find((a) => a.id === id);
  useEffect(() => {
    let busy = false;
    async function sync() {
      if (paused || busy || hosted || !room) return;
      busy = true;
      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { Authorization: "Bearer " + room },
          body: JSON.stringify(data),
          signal: AbortSignal.timeout(6000),
        });
        if (!response.ok) {
          setStatus(
            response.status === 403
              ? "Access ended"
              : response.status === 409
                ? "Room full"
                : "Sync error " + response.status,
          );
          return;
        }
        const next = await response.json();
        if (!paused) {
          if (!Array.isArray(next) || !next.every(valid)) throw Error();
          save(next);
          setStatus("Connected");
        }
      } catch {
        setStatus("Offline");
      } finally {
        busy = false;
      }
    }
    sync();
    const timer = setInterval(sync, 2000);
    return () => clearInterval(timer);
  }, []);
  const [invite, setInvite] = useState("");
  async function manage(action: string) {
    try {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { Authorization: "Bearer " + room },
        body: JSON.stringify({ action }),
      });
      if (!r.ok) throw Error();
      const { ticket } = await r.json();
      setInvite(
        ticket ? location.origin + location.pathname + "#" + ticket : "",
      );
      warning = ticket
        ? "New link ready. Previous guest link revoked."
        : "Guest access revoked.";
    } catch {
      warning = "Could not change guest access. Check connection.";
    }
    redraw();
  }
  const [library, show] = useState(false);
  const [past, review] = useState(false);
  function add(type = 8) {
    show(false);
    const ch = free(live, type);
    if (ch === null || data.length >= 256) return;
    const id = crypto.randomUUID();
    update(
      {
        id,
        ch,
        kind: type,
        name: type === 8 ? "Input " + ch : names[type],
        x: 12 + ((data.length * 23) % 76),
        y: 33 + ((data.length * 17) % 40),
        deleted: false,
        rev: 0,
      },
      {},
    );
    select(id);
  }
  return (
    <>
      <header>
        <strong>
          <AudioLines />
          StagePatch
        </strong>
        <span>{paused ? "Paused" : status}</span>
        {room && (
          <>
            <button
              onClick={() => {
                paused = !paused;
                if (!paused)
                  save(JSON.parse(localStorage.getItem(key) || "[]"), true);
                redraw();
              }}
            >
              {paused ? <Radio /> : <CloudOff />}
              {paused ? "Resume" : "Pause sync"}
            </button>
          </>
        )}
        {!hosted && !guest && (
          <button
            onClick={() => {
              if (!room) {
                location.hash =
                  crypto.randomUUID().replaceAll("-", "") +
                  crypto.randomUUID().replaceAll("-", "");
                localStorage.setItem(
                  "stage-v1-" + location.hash.slice(1),
                  JSON.stringify(data),
                );
                localStorage.setItem(
                  "stage-v1-" + location.hash.slice(1) + "title",
                  title,
                );
                location.reload();
              } else manage("invite");
            }}
          >
            <Share2 />
            {room ? "New 24h link" : "Create room"}
          </button>
        )}
        <button
          disabled={!!bad.length || !!forks.length}
          onClick={() => window.print()}
        >
          <Printer />
          Print
        </button>
        {room && !guest && (
          <button onClick={() => manage("revoke")}>Revoke link</button>
        )}
      </header>
      <main>
        {invite && (
          <aside>
            Anyone with this link can edit for 24 hours.{" "}
            <input
              aria-label="Guest URL"
              readOnly
              value={invite}
              onFocus={(e) => e.target.select()}
            />
            <button onClick={() => navigator.clipboard.writeText(invite)}>
              Copy
            </button>
          </aside>
        )}
        <div className="bar">
          <input
            aria-label="Local show title"
            value={title}
            maxLength={45}
            onChange={(e) => {
              rename(e.target.value);
              localStorage.setItem(key + "title", e.target.value);
              if (project) {
                projects[project] = e.target.value;
                localStorage.setItem(
                  "stage-projects",
                  JSON.stringify(projects),
                );
              }
            }}
          />
          <button
            className="primary"
            disabled={data.length >= 256 || free(live, 8) === null}
            onClick={() => add()}
          >
            <Plus />
            Add input
          </button>
        </div>

        <nav>
          <button onClick={() => toggleProjects(!projectsOpen)}>
            Projects & rider
          </button>
          <button onClick={() => show(!library)}>
            <LayoutGrid /> Equipment
          </button>
          <button onClick={() => review(!past)}>
            <History />
            History
          </button>
          <span>
            {live.filter((a) => bus(a.kind) === "In").length} / 32 inputs ·{" "}
            {live.filter((a) => bus(a.kind) === "Out").length} / 16 outputs
          </span>
        </nav>
        {projectsOpen && (
          <aside>
            <button onClick={() => createProject([], "New production")}>
              Blank stage
            </button>
            <button onClick={() => createProject(sample, "Six-piece band")}>
              Band template
            </button>
            <button
              onClick={() => createProject(sample.slice(0, 2), "Acoustic duo")}
            >
              Duo template
            </button>
            <button
              onClick={() =>
                createProject(
                  live.map((a) => ({
                    ...a,
                    rev: 0,
                    clock: undefined,
                    alternatives: undefined,
                  })),
                  title + " copy",
                )
              }
              disabled={!!forks.length}
            >
              Duplicate locally
            </button>
            <a href={location.pathname}>Default workspace</a>
            {Object.entries(projects).map(([k, v]) => (
              <a key={k} href={"?project=" + k}>
                {v}
              </a>
            ))}
            <textarea
              aria-label="Local production notes"
              placeholder="Venue, date, crew contacts, power, phantom power, stage dimensions and changeover notes (local)"
              rows={4}
              maxLength={4000}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                localStorage.setItem(key + "notes", e.target.value);
              }}
            />
          </aside>
        )}
        {forks.map((item) => (
          <aside key={item.id} role="alert">
            Concurrent edits · Choose one version before printing
            {versions(item).map((v, i) => (
              <button key={i} onClick={() => update(item, v, true)}>
                {v.deleted ? "Delete" : "Keep"} {v.name} · {names[kind(v)]} ·{" "}
                {label(v)} · {v.x},{v.y}
              </button>
            ))}
          </aside>
        ))}
        {data.length >= 256 && (
          <p role="status">
            Room record limit reached. Duplicate locally in Projects to archive
            deleted records.
          </p>
        )}
        {warning && (
          <p>
            {warning}
            <button
              onClick={() => {
                review(true);
                warning = "";
                redraw();
              }}
            >
              Review
            </button>
          </p>
        )}
        {past && (
          <aside>
            Restore local versions {history.length === 0 && " · No edits yet"}
            {history.map((a, i) => (
              <button
                key={i}
                onClick={() => {
                  update(data.find((b) => b.id === a.id) ?? a, { ...a });
                  select(a.id);
                  review(false);
                }}
              >
                <Undo2 />
                {a.name} · CH {a.ch} · {a.x},{a.y} {a.deleted ? "deleted" : ""}
              </button>
            ))}
          </aside>
        )}
        {library && (
          <aside>
            {gear.map((Icon, i) => (
              <button
                key={i}
                disabled={data.length >= 256 || free(live, i) === null}
                onClick={() => add(i)}
              >
                <Icon />
                {names[i]}
              </button>
            ))}
          </aside>
        )}
        <div className="layout">
          <section>
            <div className="bar">
              Stage layout{" "}
              <div>
                <button onClick={() => zoom(Math.max(0.5, scale - 0.1))}>
                  −
                </button>{" "}
                {Math.round(scale * 100)}%{" "}
                <button onClick={() => zoom(Math.min(1.6, scale + 0.1))}>
                  +
                </button>
              </div>
            </div>
            <div className="stage">
              <small>UPSTAGE</small>
              {live.map((a) => {
                const Icon = gear[kind(a)];
                return (
                  <button
                    key={a.id}
                    className={
                      "pin " +
                      (id === a.id ? "active " : "") +
                      (bad.includes(a) ? "bad" : "")
                    }
                    style={{
                      left: 10 + a.x * 0.8 + "%",
                      top: 13 + a.y * 0.74 + "%",
                      transform: "translate(-50%,-50%) scale(" + scale + ")",
                    }}
                    onPointerDown={(e) => {
                      select(a.id);
                      if (a.alternatives) return;
                      checkpoint(a);
                      e.currentTarget.setPointerCapture(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (!e.currentTarget.hasPointerCapture(e.pointerId))
                        return;
                      const box =
                        e.currentTarget.parentElement!.getBoundingClientRect();
                      const pos = (n: number) =>
                        Math.min(100, Math.max(0, Math.round(n)));
                      update(a, {
                        x: pos(
                          (((e.clientX - box.left) / box.width) * 100 - 10) /
                            0.8,
                        ),
                        y: pos(
                          (((e.clientY - box.top) / box.height) * 100 - 13) /
                            0.74,
                        ),
                      });
                    }}
                    onKeyDown={(e) => {
                      const dx =
                        Number(e.key === "ArrowRight") -
                        Number(e.key === "ArrowLeft");
                      const dy =
                        Number(e.key === "ArrowDown") -
                        Number(e.key === "ArrowUp");
                      if (dx || dy) {
                        e.preventDefault();
                        update(a, {
                          x: Math.min(100, Math.max(0, a.x + dx)),
                          y: Math.min(100, Math.max(0, a.y + dy)),
                        });
                      }
                    }}
                    onClick={() => select(a.id)}
                  >
                    <Icon />
                    <b>{label(a)}</b>
                    <label>{a.name}</label>
                  </button>
                );
              })}
            </div>
            <footer>—　 AUDIENCE 　—</footer>
          </section>
          <section>
            <div className="bar">
              Patch list <small>{live.length} SOURCES</small>
            </div>
            {bad.length > 0 && (
              <p role="alert">
                Channel conflict · Reassign {bad.map((a) => a.name).join(", ")}{" "}
                before printing.
              </p>
            )}
            {live.map((a) => (
              <button
                key={a.id}
                className={
                  "row " +
                  (id === a.id ? "active " : "") +
                  (bad.includes(a) ? "bad" : "")
                }
                onClick={() => select(a.id)}
              >
                <b>{label(a)}</b>
                {(() => {
                  const Icon = gear[kind(a)];
                  return <Icon />;
                })()}
                <span>{a.name}</span>
                <em>{names[kind(a)]}</em>
              </button>
            ))}
            {chosen && !chosen.alternatives && (
              <article key={chosen.id}>
                <label>
                  Equipment
                  <select
                    className="type"
                    value={kind(chosen)}
                    onChange={(e) =>
                      update(chosen, {
                        kind: +e.target.value,
                        ch:
                          bus(chosen.kind) === bus(+e.target.value)
                            ? chosen.ch
                            : free(live, +e.target.value, chosen.id)!,
                      })
                    }
                  >
                    {names.map((n, i) => (
                      <option
                        disabled={free(live, i, chosen.id) === null}
                        value={i}
                        key={i}
                      >
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Source
                  <input
                    maxLength={40}
                    defaultValue={chosen.name}
                    onChange={(e) => persistDraft(chosen, e.target.value)}
                    key={chosen.name}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") e.currentTarget.blur();
                    }}
                    onBlur={(e) => {
                      drafts.delete(chosen.id);
                      const name = e.target.value.trim() || "Untitled";
                      if (name !== chosen.name) update(chosen, { name });
                      e.target.value = name;
                    }}
                  />
                </label>
                <label>
                  Channel
                  <select
                    disabled={!chosen.ch}
                    value={chosen.ch}
                    onChange={(e) => update(chosen, { ch: +e.target.value })}
                  >
                    {!chosen.ch ? (
                      <option value={0}>—</option>
                    ) : (
                      Array.from(
                        { length: bus(chosen.kind) === "Out" ? 16 : 32 },
                        (_, i) => (
                          <option value={i + 1} key={i}>
                            {i + 1}
                          </option>
                        ),
                      )
                    )}
                  </select>
                </label>
                <button
                  aria-label="Remove input"
                  onClick={() => update(chosen, { deleted: true })}
                >
                  <Trash2 />
                </button>
              </article>
            )}
          </section>
        </div>
        <Rider
          title={title}
          notes={notes}
          items={live}
          blocked={!!bad.length || !!forks.length}
        />
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");

import "./desk.css";
