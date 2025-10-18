"use server";
import { endpoints, apiGet, apiSend } from "@/lib/api";

const base = `${endpoints.customers}`;

export async function listCustomers() {
  return apiGet<any[]>(base);
}

export async function createCustomer(formData: FormData) {
  const payload = {
    correlationId: formData.get("correlationId") || "",
    email: formData.get("email") || "",
    name: formData.get("name") || "",
    status: formData.get("status") || "ACTIVE",
    lifetimeValue: Number(formData.get("lifetimeValue")) || 0,
  };
  await apiSend(base, "POST", payload);
}

export async function updateCustomer(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  const payload = {
    email: formData.get("email"),
    name: formData.get("name"),
    status: formData.get("status"),
    lifetimeValue: Number(formData.get("lifetimeValue")) || 0,
  };
  await apiSend(`${base}/${id}`, "PUT", payload);
}

export async function deleteCustomer(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  await apiSend(`${base}/${id}`, "DELETE");
}
