import { IndexesClient } from "@/components/db/indexes-client";

export default function IndexesPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Indexing Strategy</h2>
        <p className="text-sm text-muted">
          Pick a query, drop its supporting index, run <code>EXPLAIN (ANALYZE, BUFFERS)</code>, then create it and run
          again. The execution time chart and plan diffs show why the index matters. Generate ~10k bulk shipments first
          to make the speed difference visible.
        </p>
      </div>
      <IndexesClient />
    </div>
  );
}
