import { TransactionsClient } from "@/components/db/transactions-client";

export default function TransactionsPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Transactions & ACID</h2>
        <p className="text-sm text-muted">
          Runs a real shipment-creation transaction on a dedicated PostgreSQL connection. Use the buttons to commit or
          intentionally violate a CHECK / enum so PostgreSQL forces a <code>ROLLBACK</code> — atomicity in action.
        </p>
      </div>
      <TransactionsClient />
    </div>
  );
}
