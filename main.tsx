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
import { sample, merge, conflicts, type Item } from "./model.ts";
import "./style.css";

const hosted = location.hostname === "k-kabak.github.io";
const room = location.hash.slice(1);
const key = "stage-v1-" + room;
const channel = new BroadcastChannel(key);
let data: Item[] = JSON.parse(localStorage.getItem(key) || "null") ?? sample;
let paused = false;
let redraw = () => {};
function save(next: Item[], broadcast = false) {
  data = merge(data, next);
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
function update(a: Item, change: Partial<Item>) {
  save(
    [{ ...a, ...change, rev: Math.max(...data.map((b) => b.rev)) + 1 }],
    true,
  );
}
const icons = [Mic, Guitar, Guitar, Drum, KeyboardMusic, Mic];
function App() {
  const [, refresh] = useState(0);
  redraw = () => refresh((i) => i + 1);
  const [id, select] = useState("mic-0");
  const [status, setStatus] = useState("Local");
  const [title, rename] = useState(
    localStorage.getItem(key + "title") || "Midnight Session",
  );
  const [scale, zoom] = useState(1);
  const live = data.filter((a) => !a.deleted);
  const bad = conflicts(data);
  const chosen = live.find((a) => a.id === id);
  useEffect(() => {
    let busy = false;
    async function sync() {
      if (paused || busy || hosted || !room) return;
      busy = true;
      try {
        const response = await fetch(
          location.hostname === "127.0.0.1" || location.hostname === "localhost"
            ? "./sync"
            : "./api/sync",
          {
            method: "POST",
            headers: { Authorization: "Bearer " + room },
            body: JSON.stringify(data),
            signal: AbortSignal.timeout(6000),
          },
        );
        if (!response.ok) throw Error();
        const next = await response.json();
        if (!paused) {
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
  function add() {
    const ch =
      Array.from({ length: 32 }, (_, i) => i + 1).find(
        (n) => !live.some((a) => a.ch === n),
      ) || 1;
    const id = crypto.randomUUID();
    update(
      { id, ch, name: "Input " + ch, x: 50, y: 45, deleted: false, rev: 0 },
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
        {!hosted && (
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
                location.reload();
              } else prompt("Anyone with this link can edit", location.href);
            }}
          >
            <Share2 />
            {room ? "Invite" : "Create room"}
          </button>
        )}
        <button disabled={!!bad.length} onClick={() => window.print()}>
          <Printer />
          Print
        </button>
      </header>
      <main>
        <small>STAGE PLOT / 01</small>
        <div className="bar">
          <input
            aria-label="Local show title"
            value={title}
            maxLength={45}
            onChange={(e) => {
              rename(e.target.value);
              localStorage.setItem(key + "title", e.target.value);
            }}
          />
          <button
            className="primary"
            disabled={data.length >= 256}
            onClick={add}
          >
            <Plus />
            Add input
          </button>
        </div>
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
              {live.map((a) => {
                const Icon =
                  icons[sample.findIndex((b) => b.id === a.id)] || Mic;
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
                    <b>{a.ch}</b>
                    <label>{a.name}</label>
                  </button>
                );
              })}
            </div>
            <footer>—　 A U D I E N C E 　—</footer>
          </section>
          <section>
            <div className="bar">
              Input list <small>{live.length} SOURCES</small>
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
                <b>{String(a.ch).padStart(2, "0")}</b>
                {a.name}
              </button>
            ))}
            {chosen && (
              <article>
                <label>
                  Source
                  <input
                    maxLength={40}
                    value={chosen.name}
                    onChange={(e) => update(chosen, { name: e.target.value })}
                    onBlur={() => {
                      if (!chosen.name.trim())
                        update(chosen, { name: "Untitled" });
                    }}
                  />
                </label>
                <label>
                  Channel
                  <select
                    value={chosen.ch}
                    onChange={(e) => update(chosen, { ch: +e.target.value })}
                  >
                    {Array.from({ length: 32 }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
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
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js");
