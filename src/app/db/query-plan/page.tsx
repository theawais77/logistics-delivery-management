import { QueryPlanClient } from "@/components/db/query-plan-client";

export default function QueryPlanPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Query Optimization</h2>
        <p className="text-sm text-muted">
          Paste any read-only SELECT/WITH query. The server runs <code>EXPLAIN (ANALYZE, BUFFERS, VERBOSE, FORMAT JSON)</code>{" "}
          and renders the plan as a cost-coloured tree — darker nodes contribute more to total cost.
        </p>
      </div>
      <QueryPlanClient />
    </div>
  );
}
