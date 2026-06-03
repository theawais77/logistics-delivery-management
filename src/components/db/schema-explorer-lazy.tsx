"use client";

import dynamic from "next/dynamic";

export const SchemaExplorerLazy = dynamic(
  () => import("./schema-explorer").then((module) => module.SchemaExplorer),
  {
    ssr: false,
    loading: () => <div className="rounded-lg border border-line bg-panel p-5 text-sm text-muted">Loading schema explorer...</div>
  }
);
