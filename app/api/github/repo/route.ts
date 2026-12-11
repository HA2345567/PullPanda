import { getServerSession } from "@/features/auth/actions";
import { getUserInstallationId } from "@/features/github/server/intallation";
import { getInstallationReposPage } from "@/features/github/server/repo";
import { getRepoSyncStatuses } from "@/features/repo-sync/server/repo-sync";
import { NextResponse } from "next/server";




export async function GET(request: Request){
    const session = await getServerSession();

    if(!session){
        return NextResponse.json({error: "Unauthorized"}, {status: 401});
    }
    const installationId = await getUserInstallationId(session.user.id);

    if(!installationId){
        return NextResponse.json({error: "No GitHub installation found"}, {status: 404});
    }

    const {searchParams} = new URL(request.url);

    const page = Math.max(1, Number(searchParams.get("page")?? "1"));

    const data = await getInstallationReposPage(installationId, page);

    const repoFullName= data.repos.map((repo) => repo.fullName);

    const syncStatus = await getRepoSyncStatuses(repoFullName);


    const repos = data.repos.map((repo) => ({
        ...repo,
        syncStatus: syncStatus[repo.fullName]?.status ?? null,
        syncStatusUpdatedAt: syncStatus[repo.fullName]?.updatedAt ?? null,
    }))

    return NextResponse.json({...data, repos});
}
