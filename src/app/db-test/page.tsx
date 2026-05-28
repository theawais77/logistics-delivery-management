import { query } from "@/lib/db";

export default async function DbTestPage() {
  const result = await query<{ version: string }>("SELECT version()");

  return (
    <>
      <section className="page-header">
        <h1>Database Test</h1>
        <p>Raw `SELECT version()` result from Neon PostgreSQL.</p>
      </section>
      <pre>{result.rows[0].version}</pre>
    </>
  );
}
