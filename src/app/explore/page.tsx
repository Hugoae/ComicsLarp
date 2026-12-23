import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { listCatalogComics } from "@/lib/data/queries";
import { getProvidersStatus } from "@/lib/comics/providers";
import { ExploreClient } from "@/components/comics/explore-client";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const currentUser = await getCurrentUser();
  const { comics, isLiveDb } = await listCatalogComics(currentUser);
  const providersStatus = getProvidersStatus();

  return (
    <Suspense fallback={null}>
      <ExploreClient
        initialCatalog={comics}
        isLiveDb={isLiveDb}
        providersStatus={providersStatus}
      />
    </Suspense>
  );
}
