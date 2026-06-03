"use client";

import dynamic from "next/dynamic";

export const QueryPlanLazy = dynamic(
  () => import("./query-plan-client").then((module) => module.QueryPlanClient),
  {
    ssr: false,
    loading: () => <div className="rounded-lg border border-line bg-panel p-5 text-sm text-muted">Loading query plan visualizer...</div>
  }
);
