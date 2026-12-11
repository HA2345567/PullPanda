import { DashboardRepo } from "@/features/dashboard/lib/type";
import {
    REPO_SYNC_POLL_INTERVAL_MS,
    REPO_SYNC_STALE_AFTER_MS,
} from "@/features/repo-sync/types";
import { infiniteQueryOptions } from "@tanstack/react-query";

type GithubReposPage = {
    repos: DashboardRepo[];
    totalCount: number;
    page: number;
    hasMore: boolean;
}

export const githubRepoKeys={
    all: ["github", "repos"] as const,
};

const REPOS_STALE_TIME = 10 * 60 * 1000;


export const githubReposInfiniteQuery = infiniteQueryOptions({
    queryKey: [...githubRepoKeys.all, "list"],
    queryFn: async ({ pageParam }): Promise<GithubReposPage> => {
        const response = await fetch(`/api/github/repo?page=${pageParam}`);

        if (!response.ok) {
            throw new Error("Failed to load repositories");
        }

        return response.json();
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
        if (lastPage.hasMore) {
            return lastPage.page + 1
        }
    },
    refetchInterval: (query) => {
        const hasFreshSync = query.state.data?.pages.some((page) =>
            page.repos.some((repo) => {
                const staleAfterMs = repo.syncStatus
                    ? REPO_SYNC_STALE_AFTER_MS[repo.syncStatus]
                    : undefined;
                const updatedAtMs = repo.syncStatusUpdatedAt
                    ? Date.parse(repo.syncStatusUpdatedAt)
                    : Number.NaN;

                return (
                    staleAfterMs !== undefined &&
                    Number.isFinite(updatedAtMs) &&
                    Date.now() - updatedAtMs < staleAfterMs
                );
            })
        );

        return hasFreshSync ? REPO_SYNC_POLL_INTERVAL_MS : false;
    },
    staleTime: REPOS_STALE_TIME
})
