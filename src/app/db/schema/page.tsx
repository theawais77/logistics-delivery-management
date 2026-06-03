import { SchemaExplorerLazy } from "@/components/db/schema-explorer-lazy";

export default function SchemaPage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Schema & Normalization</h2>
        <p className="text-sm text-muted">
          The diagram is generated live from <code>information_schema</code>. Drag nodes to rearrange; click a table to inspect columns, constraints, indexes and normalization notes.
        </p>
      </div>
      <SchemaExplorerLazy />
    </div>
  );
}
