import { listFeedback } from "./actions";
import { listCustomers } from "../customers/actions";
import FeedbackClient from "./ui/FeedbackClient";

export default async function FeedbackPage() {
  let data: any[] = [];
  let customers: { label: string; value: string }[] = [];
  let errorMessage = "";
  try {
    data = await listFeedback();
    const cust = await listCustomers();
    customers = (Array.isArray(cust) ? cust : []).map((c: any) => ({
      label: c.name || String(c.id || c._id),
      value: String(c.id || c._id),
    }));
  } catch (e: any) {
    errorMessage = e?.message || "Failed to load feedback";
  }
  return <FeedbackClient initialData={data} initialCustomers={customers} errorMessage={errorMessage} />;
}
