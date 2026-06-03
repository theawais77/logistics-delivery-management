"use client";

import dynamic from "next/dynamic";

export const IndexesLazy = dynamic(
  () => import("./indexes-client").then((module) => module.IndexesClient),
  {
    ssr: false,
    loading: () => <div className="rounded-lg border border-line bg-panel p-5 text-sm text-muted">Loading index demo...</div>
  }
);
