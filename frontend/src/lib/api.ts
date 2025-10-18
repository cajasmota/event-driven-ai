export const endpoints = {
  customers:
    process.env.NEXT_PUBLIC_CUSTOMERS_API_BASE ||
    process.env.CUSTOMERS_API_BASE ||
    "/api/customers",
  offers:
    process.env.NEXT_PUBLIC_OFFERS_API_BASE ||
    process.env.OFFERS_API_BASE ||
    "/api/offers",
  feedback:
    process.env.NEXT_PUBLIC_FEEDBACK_API_BASE ||
    process.env.FEEDBACK_API_BASE ||
    "/api/feedback",
  assignedOffers:
    process.env.NEXT_PUBLIC_ASSIGNED_OFFERS_API_BASE ||
    process.env.ASSIGNED_OFFERS_API_BASE ||
    "/api/assigned-offers",
  followups:
    process.env.NEXT_PUBLIC_FOLLOWUPS_API_BASE ||
    process.env.FOLLOWUPS_API_BASE ||
    "/api/followups",
  opportunities:
    process.env.NEXT_PUBLIC_OPPORTUNITIES_API_BASE ||
    process.env.OPPORTUNITIES_API_BASE ||
    "/api/opportunities",
};

function resolveUrl(url: string): string {
  // Absolute URL already
  if (/^https?:\/\//i.test(url)) return url;
  // If running on the server (server actions), prefix with API_ORIGIN or event.local
  if (typeof window === "undefined") {
    const origin = process.env.API_ORIGIN || "http://event.local";
    return origin.replace(/\/$/, "") + url; // url already starts with '/'
  }
  // In the browser, keep relative to benefit from Next.js rewrites
  return url;
}

export async function apiGet<T>(url: string, opts?: RequestInit): Promise<T> {
  try {
    const target = resolveUrl(url);
    const res = await fetch(target, { cache: "no-store", ...opts });
    if (!res.ok) {
      const body = await res.text().catch(() => "<unreadable>");
      // Log rich error for troubleshooting
      // eslint-disable-next-line no-console
      console.error("apiGet error", { method: "GET", url: target, status: res.status, body });
      throw new Error(`GET ${target} -> ${res.status}`);
    }
    return res.json();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("apiGet fetch failure", { url, error: err });
    throw err;
  }
}

export async function apiSend<T>(url: string, method: string, body?: any): Promise<T> {
  try {
    const target = resolveUrl(url);
    const res = await fetch(target, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "<unreadable>");
      // eslint-disable-next-line no-console
      console.error("apiSend error", { method, url: target, status: res.status, body, response: text });
      throw new Error(`${method} ${target} -> ${res.status}`);
    }
    return res.json().catch(() => ({} as T));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("apiSend fetch failure", { method, url, body, error: err });
    throw err;
  }
}
