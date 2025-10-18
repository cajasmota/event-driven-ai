"use server";
import { endpoints, apiGet, apiSend } from "@/lib/api";

const base = `${endpoints.followups}`;

export async function listFollowups() {
  return apiGet<any[]>(base);
}

export async function createFollowup(formData: FormData) {
  const payload = {
    correlationId: formData.get("correlationId") || "",
    assignedTo: formData.get("assignedTo") || "",
    priority: formData.get("priority") || "P3",
    notes: formData.get("notes") || "",
    creationTimestamp: formData.get("creationTimestamp") || new Date().toISOString(),
  };
  await apiSend(base, "POST", payload);
}

export async function updateFollowup(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  const payload = {
    assignedTo: formData.get("assignedTo"),
    priority: formData.get("priority"),
    notes: formData.get("notes"),
  };
  await apiSend(`${base}/${id}`, "PUT", payload);
}

export async function deleteFollowup(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  await apiSend(`${base}/${id}`, "DELETE");
}
