"use server";
import { endpoints, apiGet, apiSend } from "@/lib/api";

const base = `${endpoints.assignedOffers}`;

export async function listAssignedOffers() {
  return apiGet<any[]>(base);
}

export async function createAssignedOffer(formData: FormData) {
  const payload = {
    correlationId: formData.get("correlationId") || "",
    offerCode: formData.get("offerCode") || "",
    customerEmail: formData.get("customerEmail") || "",
    assignmentDate: formData.get("assignmentDate") || new Date().toISOString(),
  };
  await apiSend(base, "POST", payload);
}

export async function updateAssignedOffer(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  const payload = {
    offerCode: formData.get("offerCode"),
    customerEmail: formData.get("customerEmail"),
    assignmentDate: formData.get("assignmentDate"),
  };
  await apiSend(`${base}/${id}`, "PUT", payload);
}

export async function deleteAssignedOffer(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  await apiSend(`${base}/${id}`, "DELETE");
}
