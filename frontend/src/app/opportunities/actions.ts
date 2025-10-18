"use server";
import { endpoints, apiGet, apiSend } from "@/lib/api";

const base = `${endpoints.opportunities}`;

export async function listOpportunities() {
  return apiGet<any[]>(base);
}

export async function createOpportunity(formData: FormData) {
  const payload = {
    correlationId: formData.get("correlationId") || "",
    leadScore: Number(formData.get("leadScore")) || 0,
    sourceFeedbackId: formData.get("sourceFeedbackId") || "",
    notes: formData.get("notes") || "",
  };
  await apiSend(base, "POST", payload);
}

export async function updateOpportunity(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  const payload = {
    leadScore: Number(formData.get("leadScore")) || 0,
    sourceFeedbackId: formData.get("sourceFeedbackId"),
    notes: formData.get("notes"),
  };
  await apiSend(`${base}/${id}`, "PUT", payload);
}

export async function deleteOpportunity(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  await apiSend(`${base}/${id}`, "DELETE");
}
