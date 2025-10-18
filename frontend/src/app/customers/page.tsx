import { listCustomers } from "./actions";
import CustomersClient from "./ui/CustomersClient";

export default async function CustomersPage() {
  let data: any[] = [];
  let errorMessage = "";
  try {
    data = await listCustomers();
  } catch (e: any) {
    errorMessage = e?.message || "Failed to load customers";
  }
  return <CustomersClient initialData={data} errorMessage={errorMessage} />;
}
