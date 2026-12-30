import type { Item } from "./model.ts";
import { bus, label } from "./patch.ts";
import { kind, names } from "./catalog.ts";
export function Rider({
  items,
  title,
  blocked,
  notes,
}: {
  items: Item[];
  title: string;
  blocked: boolean;
  notes: string;
}) {
  return (
    <div className="rider">
      <h1>{title}</h1>
      {blocked && <h2>UNRESOLVED PATCH · DO NOT USE</h2>}
      <p>
        StagePatch / Technical sheet · Positions measured in percent from
        upstage left on the drawing
      </p>
      {(["In", "Out", "Stage"] as const).map((group, i) => {
        const list = items.filter((a) => bus(a.kind) === group);
        return (
          <div key={group}>
            <h2>
              {["Input patch", "Outputs & monitor sends", "Stage hardware"][i]}{" "}
              · {list.length}
            </h2>
            {list.length ? (
              <table>
                <thead>
                  <tr>
                    <th>Patch</th>
                    <th>Source</th>
                    <th>Equipment</th>
                    <th>X / Y (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.id}>
                      <td>{label(a)}</td>
                      <td>{a.name}</td>
                      <td>{names[kind(a)]}</td>
                      <td>
                        {a.x} / {a.y}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>None specified</p>
            )}
          </div>
        );
      })}
      <h2>Production notes</h2>
      <div style={{ whiteSpace: "pre-wrap" }}>
        {notes || "No additional requirements supplied."}
      </div>
    </div>
  );
}
