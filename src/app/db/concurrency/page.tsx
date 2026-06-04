import { ConcurrencyClient } from "@/components/db/concurrency-client";

export default function ConcurrencyPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Concurrency Control</h2>
        <p className="text-sm text-muted">
          Two dedicated PostgreSQL sessions (A and B) are kept alive on the server. Drive them independently - pick a
          shipment, lock it from session A with <code>SELECT ... FOR UPDATE</code>, then watch session B&apos;s lock
          attempt sit in the wait queue until A commits or rolls back. Locks and wait edges are read live from{" "}
          <code>pg_locks</code> + <code>pg_blocking_pids</code>.
        </p>
      </div>
      <ConcurrencyClient />
    </div>
  );
}
