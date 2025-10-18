"use server";
import { endpoints, apiGet, apiSend } from "@/lib/api";

const base = `${endpoints.feedback}`;

export async function listFeedback() {
  return apiGet<any[]>(base);
}

export async function createFeedback(formData: FormData) {
  const payload = {
    correlationId: formData.get("correlationId") || "",
    customerId: formData.get("customerId") || "",
    product: formData.get("product") || "",
    rating: Number(formData.get("rating")) || null,
    comment: formData.get("comment") || "",
    timestamp: formData.get("timestamp") || new Date().toISOString(),
    isSpam: String(formData.get("isSpam") ?? "false").toLowerCase() === "true",
  };
  await apiSend(base, "POST", payload);
}

export async function updateFeedback(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  const payload = {
    customerId: formData.get("customerId"),
    product: formData.get("product"),
    rating: Number(formData.get("rating")) || null,
    comment: formData.get("comment"),
    isSpam: String(formData.get("isSpam") ?? "false").toLowerCase() === "true",
  };
  await apiSend(`${base}/${id}`, "PUT", payload);
}

export async function deleteFeedback(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  await apiSend(`${base}/${id}`, "DELETE");
}
