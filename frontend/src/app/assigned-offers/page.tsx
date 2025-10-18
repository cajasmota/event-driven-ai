import { listAssignedOffers } from "./actions";
import AssignedOffersClient from "./ui/AssignedOffersClient";

export default async function AssignedOffersPage() {
  let data: any[] = [];
  let errorMessage = "";
  try {
    data = await listAssignedOffers();
  } catch (e: any) {
    errorMessage = e?.message || "Failed to load assigned offers";
  }
  return <AssignedOffersClient initialData={data} errorMessage={errorMessage} />;
}
