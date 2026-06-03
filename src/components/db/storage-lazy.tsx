"use client";

import dynamic from "next/dynamic";

export const StorageLazy = dynamic(
  () => import("./storage-client").then((module) => module.StorageClient),
  {
    ssr: false,
    loading: () => <div className="rounded-lg border border-line bg-panel p-5 text-sm text-muted">Loading storage dashboard...</div>
  }
);
