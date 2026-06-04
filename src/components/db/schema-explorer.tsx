"use client";

import { useEffect, useMemo, useState } from "react";
import ReactFlow, {
  Background,
  Controls,
  MarkerType,
  type Edge,
  type Node
} from "reactflow";
import "reactflow/dist/style.css";

type Column = {
  table_name: string;
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
};

type Fk = {
  table_name: string;
  column_name: string;
  foreign_table_name: string;
  foreign_column_name: string;
  constraint_name: string;
};

type Index = {
  table_name: string;
  index_name: string;
  is_unique: boolean;
  is_primary: boolean;
  index_def: string;
};

type Check = {
  table_name: string;
  constraint_name: string;
  check_clause: string;
};

type Table = {
  name: string;
  columns: Column[];
  fks: Fk[];
  indexes: Index[];
  checks: Check[];
  normalization: string | null;
};

const LAYOUT_POSITIONS: Record<string, { x: number; y: number }> = {
  users: { x: 0, y: 0 },
  hubs: { x: 450, y: 0 },
  drivers: { x: 0, y: 260 },
  vehicles: { x: 450, y: 260 },
  shipments: { x: 230, y: 520 },
  shipment_events: { x: 600, y: 780 },
  delivery_assignments: { x: -120, y: 780 },
  payments: { x: 230, y: 800 },
  audit_logs: { x: 900, y: 520 },
  driver_locations: { x: -250, y: 520 }
};

function TableNode({ data }: { data: { table: Table; selected: boolean } }) {
  const pkColumn = data.table.indexes.find((i) => i.is_primary);
  return (
    <div
      className={`min-w-[220px] rounded-lg border-2 bg-white shadow-sm ${
        data.selected ? "border-accent shadow-lg" : "border-line"
      }`}
    >
      <div className="rounded-t-md bg-accent-strong px-3 py-2 text-xs font-extrabold uppercase tracking-wide text-white">
        {data.table.name}
      </div>
      <ul className="m-0 list-none p-0">
        {data.table.columns.slice(0, 6).map((c) => {
          const isFk = data.table.fks.some((f) => f.column_name === c.column_name);
          const isPk = pkColumn?.index_def.includes(`(${c.column_name})`);
          return (
            <li
              key={c.column_name}
              className="flex items-center justify-between gap-2 border-b border-line px-3 py-1 text-[11px] last:border-b-0"
            >
              <span className="font-bold text-ink">
                {isPk && <span className="mr-1 text-accent-strong">PK</span>}
                {isFk && <span className="mr-1 text-warn">FK</span>}
                {c.column_name}
              </span>
              <span className="text-muted">{c.data_type}</span>
            </li>
          );
        })}
        {data.table.columns.length > 6 && (
          <li className="px-3 py-1 text-[10px] italic text-muted">
            +{data.table.columns.length - 6} more
          </li>
        )}
      </ul>
    </div>
  );
}

const nodeTypes = { tableNode: TableNode };

export function SchemaExplorer() {
  const [tables, setTables] = useState<Table[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    fetch("/api/db/schema")
      .then((r) => r.json())
      .then((b) => setTables(b.tables ?? []))
      .catch(() => setError("Failed to load schema."));
  }, []);

  const nodes = useMemo<Node[]>(
    () =>
      tables.map((t, idx) => ({
        id: t.name,
        type: "tableNode",
        position:
          LAYOUT_POSITIONS[t.name] ?? { x: (idx % 4) * 300, y: Math.floor(idx / 4) * 300 },
        data: { table: t, selected: selected === t.name }
      })),
    [tables, selected]
  );

  const edges = useMemo<Edge[]>(
    () =>
      tables.flatMap((t) =>
        t.fks.map((f) => ({
          id: `${t.name}-${f.constraint_name}`,
          source: t.name,
          target: f.foreign_table_name,
          label: `${f.column_name} -> ${f.foreign_column_name}`,
          markerEnd: { type: MarkerType.ArrowClosed, color: "#0f7a6f" },
          style: { stroke: "#0f7a6f", strokeWidth: 1.5 },
          labelStyle: { fontSize: 10, fill: "#5f6b74" }
        }))
      ),
    [tables]
  );

  const selectedTable = tables.find((t) => t.name === selected);

  if (error) return <p className="rounded-md bg-red-50 p-3 text-danger">{error}</p>;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
      <div className="h-[700px] rounded-lg border border-line bg-white">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => setSelected(node.id)}
          fitView
          minZoom={0.2}
        >
          <Background gap={20} color="#e2e8ea" />
          <Controls />
        </ReactFlow>
      </div>
      <aside className="rounded-lg border border-line bg-panel p-4">
        {!selectedTable ? (
          <p className="text-sm text-muted">Click a table to see its full schema and normalization notes.</p>
        ) : (
          <div className="flex flex-col gap-4">
            <header>
              <h3 className="text-base font-extrabold text-accent-strong">{selectedTable.name}</h3>
              {selectedTable.normalization && (
                <p className="mt-1 text-xs leading-relaxed text-muted">{selectedTable.normalization}</p>
              )}
            </header>
            <section>
              <h4 className="text-xs font-extrabold uppercase text-muted">Columns</h4>
              <ul className="mt-2 flex flex-col gap-1 text-xs">
                {selectedTable.columns.map((c) => (
                  <li key={c.column_name} className="flex justify-between gap-2 border-b border-line/60 py-1">
                    <span className="font-bold text-ink">{c.column_name}</span>
                    <span className="text-muted">
                      {c.data_type}
                      {c.is_nullable === "NO" && " - NOT NULL"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
            {selectedTable.indexes.length > 0 && (
              <section>
                <h4 className="text-xs font-extrabold uppercase text-muted">Indexes</h4>
                <ul className="mt-2 flex flex-col gap-2 text-[11px]">
                  {selectedTable.indexes.map((i) => (
                    <li key={i.index_name} className="rounded bg-slate-50 p-2">
                      <div className="font-bold text-ink">
                        {i.index_name}
                        {i.is_primary && <span className="ml-2 text-accent-strong">PK</span>}
                        {!i.is_primary && i.is_unique && <span className="ml-2 text-warn">UNIQUE</span>}
                      </div>
                      <code className="block whitespace-pre-wrap text-[10px] text-muted">{i.index_def}</code>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {selectedTable.checks.length > 0 && (
              <section>
                <h4 className="text-xs font-extrabold uppercase text-muted">CHECK constraints</h4>
                <ul className="mt-2 flex flex-col gap-2 text-[11px]">
                  {selectedTable.checks.map((c) => (
                    <li key={c.constraint_name} className="rounded bg-slate-50 p-2">
                      <div className="font-bold text-ink">{c.constraint_name}</div>
                      <code className="block text-[10px] text-muted">{c.check_clause}</code>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
