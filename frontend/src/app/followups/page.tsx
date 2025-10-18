import { listFollowups } from "./actions";
import FollowupsClient from "./ui/FollowupsClient";

export default async function FollowupsPage() {
  let data: any[] = [];
  let errorMessage = "";
  try {
    data = await listFollowups();
  } catch (e: any) {
    errorMessage = e?.message || "Failed to load follow-ups";
  }
  return <FollowupsClient initialData={data} errorMessage={errorMessage} />;
}
