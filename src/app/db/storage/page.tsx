import { StorageLazy } from "@/components/db/storage-lazy";

export default function StoragePage() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-extrabold text-ink">Disk &amp; Storage</h2>
        <p className="text-sm text-muted">
          PostgreSQL stores each table as 8 KB heap pages, with separate index and TOAST relations. Live numbers are
          pulled from <code>pg_class</code>, <code>pg_stat_user_tables</code>, <code>pg_total_relation_size</code>, and
          friends. Bloated tables (high <em>dead tuples</em>) can be cleaned with VACUUM.
        </p>
      </div>
      <StorageLazy />
    </div>
  );
}
