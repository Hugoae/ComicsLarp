import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { listCatalogComics } from "@/lib/data/queries";
import { ExploreClient } from "@/components/comics/explore-client";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const currentUser = await getCurrentUser();
  const { comics } = await listCatalogComics(currentUser);

  return (
    <Suspense fallback={null}>
      <ExploreClient initialCatalog={comics} />
    </Suspense>
  );
}
