import { TriggersClient } from "@/components/db/triggers-client";

export default function TriggersPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Triggers &amp; Audit</h2>
        <p className="text-sm text-muted">
          Defined triggers + the body of <code>log_shipment_status_change()</code>. Fire a status update — the row
          appears in the live audit feed without any application code writing to <code>audit_logs</code>. That&apos;s
          the trigger doing it inside the same transaction.
        </p>
      </div>
      <TriggersClient />
    </div>
  );
}
