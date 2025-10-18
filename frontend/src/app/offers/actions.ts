"use server";
import { endpoints, apiGet, apiSend } from "@/lib/api";

const base = `${endpoints.offers}/catalog`;

export async function listOffers() {
  return apiGet<any[]>(base);
}

export async function createOffer(formData: FormData) {
  const payload = {
    correlationId: formData.get("correlationId") || "",
    offerCode: formData.get("offerCode") || "",
    description: formData.get("description") || "",
    value: Number(formData.get("value")) || 0,
  };
  await apiSend(base, "POST", payload);
}

export async function updateOffer(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  const payload = {
    offerCode: formData.get("offerCode"),
    description: formData.get("description"),
    value: Number(formData.get("value")) || 0,
  };
  await apiSend(`${base}/${id}`, "PUT", payload);
}

export async function deleteOffer(formData: FormData) {
  const id = formData.get("id");
  if (!id) throw new Error("id is required");
  await apiSend(`${base}/${id}`, "DELETE");
}
