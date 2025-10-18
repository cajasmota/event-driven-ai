import { listOpportunities } from "./actions";
import OpportunitiesClient from "./ui/OpportunitiesClient";

export default async function OpportunitiesPage() {
  let data: any[] = [];
  let errorMessage = "";
  try {
    data = await listOpportunities();
  } catch (e: any) {
    errorMessage = e?.message || "Failed to load opportunities";
  }
    console.log({opportunities: data})
  return <OpportunitiesClient initialData={data} errorMessage={errorMessage} />;
}
