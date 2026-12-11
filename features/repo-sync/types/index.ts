export type RepoFile = {
    filePath: string;
    content: string;
  };


  export type RepoSyncStatus = "pending" | "syncing" | "synced" | "failed";

export const REPO_SYNC_STALE_AFTER_MS: Partial<Record<RepoSyncStatus, number>> = {
  pending: 2 * 60 * 1000,
  syncing: 30 * 60 * 1000,
};

export const REPO_SYNC_POLL_INTERVAL_MS = 5 * 1000;
