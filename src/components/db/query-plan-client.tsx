"use client";

import { useMemo, useState } from "react";
import ReactFlow, { Background, Controls, type Edge, type Node } from "reactflow";
import "reactflow/dist/style.css";

type PlanNode = {
  "Node Type": string;
  "Total Cost": number;
  "Startup Cost": number;
  "Actual Total Time": number;
  "Actual Rows": number;
  "Plan Rows": number;
  "Relation Name"?: string;
  "Index Name"?: string;
  "Join Type"?: string;
  Plans?: PlanNode[];
  [k: string]: unknown;
};

type PlanRoot = {
  Plan: PlanNode;
  "Planning Time": number;
  "Execution Time": number;
};

const SAMPLE_QUERIES = [
  {
    label: "Active shipments by hub (join + group)",
    sql: `SELECT h.name, h.city, COUNT(*) AS active
FROM shipments s
JOIN hubs h ON h.id = s.destination_hub_id
WHERE s.status NOT IN ('delivered','cancelled')
GROUP BY h.id, h.name, h.city
ORDER BY active DESC`
  },
  {
    label: "Delayed shipments (predicate + sort)",
    sql: `SELECT tracking_number, receiver_name, status, expected_delivery_date
FROM shipments
WHERE status NOT IN ('delivered','cancelled')
  AND expected_delivery_date < CURRENT_DATE
ORDER BY expected_delivery_date`
  },
  {
    label: "Driver leaderboard (window function)",
    sql: `SELECT u.full_name AS driver,
       COUNT(*) AS assignments,
       RANK() OVER (ORDER BY COUNT(*) DESC) AS rk
FROM delivery_assignments da
JOIN drivers d ON d.id = da.driver_id
JOIN users u ON u.id = d.user_id
GROUP BY u.full_name`
  }
];

function flatten(node: PlanNode, parentId: string | null, list: { id: string; node: PlanNode; parent: string | null }[]) {
  const id = `${list.length}`;
  list.push({ id, node, parent: parentId });
  (node.Plans ?? []).forEach((child) => flatten(child, id, list));
  return list;
}

function costColour(cost: number, max: number) {
  const ratio = max > 0 ? cost / max : 0;
  if (ratio > 0.75) return "#b42318";
  if (ratio > 0.4) return "#b45309";
  if (ratio > 0.15) return "#0f7a6f";
  return "#075f57";
}

export function QueryPlanClient() {
  const [sql, setSql] = useState(SAMPLE_QUERIES[0].sql);
  const [plan, setPlan] = useState<PlanRoot | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const explain = async () => {
    setBusy(true);
    setErr("");
    setPlan(null);
    try {
      const r = await fetch("/api/db/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sql })
      });
      const body = await r.json();
      if (!r.ok) {
        setErr(body.error ?? "EXPLAIN failed");
      } else {
        setPlan(body.plan as PlanRoot);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "EXPLAIN failed");
    } finally {
      setBusy(false);
    }
  };

  const { nodes, edges } = useMemo<{ nodes: Node[]; edges: Edge[] }>(() => {
    if (!plan) return { nodes: [], edges: [] };
    const flat = flatten(plan.Plan, null, []);
    const maxCost = Math.max(...flat.map((f) => f.node["Total Cost"]));

    const byParent: Record<string, string[]> = {};
    flat.forEach((f) => {
      const key = f.parent ?? "root";
      (byParent[key] ??= []).push(f.id);
    });

    const positions: Record<string, { x: number; y: number }> = {};
    const layout = (id: string, depth: number, leftSibling: number): number => {
      const children = byParent[id] ?? [];
      if (children.length === 0) {
        positions[id] = { x: leftSibling * 260, y: depth * 140 };
        return leftSibling + 1;
      }
      let next = leftSibling;
      const first = next;
      children.forEach((c) => {
        next = layout(c, depth + 1, next);
      });
      const center = ((first + next - 1) / 2) * 260;
      positions[id] = { x: center, y: depth * 140 };
      return next;
    };
    const rootIds = byParent.root ?? [];
    let cursor = 0;
    rootIds.forEach((id) => {
      cursor = layout(id, 0, cursor);
    });

    const nodes: Node[] = flat.map((f) => {
      const color = costColour(f.node["Total Cost"], maxCost);
      const subtitle = f.node["Relation Name"]
        ? `on ${f.node["Relation Name"]}${f.node["Index Name"] ? ` (idx: ${f.node["Index Name"]})` : ""}`
        : f.node["Join Type"]
          ? `${f.node["Join Type"]} join`
          : "";
      return {
        id: f.id,
        position: positions[f.id] ?? { x: 0, y: 0 },
        data: {
          label: (
            <div style={{ color: "white" }}>
              <div style={{ fontWeight: 800, fontSize: 12 }}>{f.node["Node Type"]}</div>
              {subtitle && <div style={{ fontSize: 10, opacity: 0.85 }}>{subtitle}</div>}
              <div style={{ fontSize: 10, marginTop: 4 }}>
                cost {f.node["Total Cost"].toFixed(1)} - {f.node["Actual Total Time"].toFixed(2)} ms -{" "}
                {f.node["Actual Rows"]} rows
              </div>
            </div>
          )
        },
        style: {
          background: color,
          color: "white",
          border: "none",
          borderRadius: 8,
          padding: 8,
          width: 220
        }
      };
    });

    const edges: Edge[] = flat
      .filter((f) => f.parent)
      .map((f) => ({
        id: `${f.parent}-${f.id}`,
        source: f.parent as string,
        target: f.id,
        type: "smoothstep",
        animated: false,
        style: { stroke: "#5f6b74" }
      }));

    return { nodes, edges };
  }, [plan]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_240px]">
        <textarea
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          className="min-h-[160px] rounded-lg border border-line bg-slate-900 p-3 font-mono text-xs text-emerald-100"
        />
        <div className="flex flex-col gap-2">
          {SAMPLE_QUERIES.map((s) => (
            <button
              key={s.label}
              onClick={() => setSql(s.sql)}
              className="rounded border border-line bg-panel p-2 text-left text-xs font-bold text-ink hover:border-accent"
            >
              {s.label}
            </button>
          ))}
          <button
            onClick={explain}
            disabled={busy}
            className="mt-2 rounded bg-accent px-3 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            {busy ? "Running..." : "EXPLAIN ANALYZE"}
          </button>
        </div>
      </div>

      {err && <p className="rounded bg-red-50 p-2 text-sm text-danger">{err}</p>}

      {plan && (
        <div className="grid gap-3">
          <div className="flex flex-wrap gap-4 rounded-lg border border-line bg-panel p-3 text-xs">
            <span>
              <strong>Execution Time:</strong> {plan["Execution Time"].toFixed(3)} ms
            </span>
            <span>
              <strong>Planning Time:</strong> {plan["Planning Time"].toFixed(3)} ms
            </span>
            <span>
              <strong>Top node:</strong> {plan.Plan["Node Type"]} - cost {plan.Plan["Total Cost"].toFixed(2)}
            </span>
          </div>
          <div className="h-[520px] rounded-lg border border-line bg-white">
            <ReactFlow nodes={nodes} edges={edges} fitView minZoom={0.2}>
              <Background gap={20} color="#e2e8ea" />
              <Controls />
            </ReactFlow>
          </div>
        </div>
      )}
    </div>
  );
}
