import { HomeClient } from "@/components/home/HomeClient";
import { api } from "@/lib/api";
import type { HomePayload } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let data: HomePayload = {
    categories: [],
    most_coveted: [],
    popular_earrings: [],
  };
  try {
    data = await api.getHome(true);
  } catch {
    // Gracefully render empty shell if API isn't up yet during isolated frontend preview.
  }

  return <HomeClient data={data} />;
}
