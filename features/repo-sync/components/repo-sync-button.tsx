"use client";

import { useEffect, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { RefreshCwIcon, CheckIcon, AlertCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RepoSyncStatus } from "@/features/dashboard/lib/type";
import { githubRepoKeys } from "@/features/github/lib/repo-query";
import { REPO_SYNC_STALE_AFTER_MS } from "../types";
import { syncRepotoCodebase } from "../actions/repo-sync";

type SyncRepoButtonProps = {
  repoFullName: string;
  branch: string;
  syncStatus: RepoSyncStatus | null;
  syncStatusUpdatedAt: string | null;
};

export function SyncRepoButton({
  repoFullName,
  branch,
  syncStatus,
  syncStatusUpdatedAt,
}: SyncRepoButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [now, setNow] = useState(0);
  const [actionError, setActionError] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const staleAfterMs = syncStatus
    ? REPO_SYNC_STALE_AFTER_MS[syncStatus] ?? null
    : null;
  const updatedAtMs = syncStatusUpdatedAt ? Date.parse(syncStatusUpdatedAt) : Number.NaN;
  const isStale =
    staleAfterMs !== null &&
    now > 0 &&
    (!Number.isFinite(updatedAtMs) || now - updatedAtMs >= staleAfterMs);
  const isSyncing =
    isPending ||
    ((syncStatus === "pending" || syncStatus === "syncing") && !isStale);

  useEffect(() => {
    setNow(Date.now());
  }, []);

  useEffect(() => {
    if (staleAfterMs === null || !Number.isFinite(updatedAtMs) || now === 0) {
      return;
    }

    const delay = updatedAtMs + staleAfterMs - now;
    if (delay <= 0) {
      return;
    }

    const timeout = window.setTimeout(() => setNow(Date.now()), delay + 1);
    return () => window.clearTimeout(timeout);
  }, [now, staleAfterMs, updatedAtMs]);

  function handleSync() {
    setActionError(null);
    startTransition(async () => {
      try {
        const result = await syncRepotoCodebase(repoFullName, branch);
        if (!result.success) {
          setActionError(result.message);
        }
      } finally {
        await queryClient.invalidateQueries({ queryKey: githubRepoKeys.all });
      }
    });
  }

  let label = "Sync";
  let Icon = RefreshCwIcon;

  if (isSyncing) {
    label = "Syncing...";
  } else if (syncStatus === "synced") {
    label = "Synced";
    Icon = CheckIcon;
  } else if (syncStatus === "failed" || isStale) {
    label = "Retry";
    Icon = AlertCircleIcon;
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        variant={syncStatus === "synced" ? "outline" : "default"}
        disabled={isSyncing}
        onClick={handleSync}
      >
        <Icon className={isSyncing ? "size-3 animate-spin" : "size-3"} />
        {label}
      </Button>
      {actionError ? (
        <span role="alert" className="text-xs text-destructive">
          {actionError}
        </span>
      ) : null}
    </div>
  );
}
