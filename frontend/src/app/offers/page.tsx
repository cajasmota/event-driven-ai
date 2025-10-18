import { listOffers } from "./actions";
import OffersClient from "./ui/OffersClient";

export default async function OffersPage() {
  let data: any[] = [];
  let errorMessage = "";
  try {
    data = await listOffers();
  } catch (e: any) {
    errorMessage = e?.message || "Failed to load offers";
  }
  return <OffersClient initialData={data} errorMessage={errorMessage} />;
}
