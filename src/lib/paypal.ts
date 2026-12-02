// Server-side PayPal REST (Orders v2) integration for the eBook checkout.
// PAYPAL_CLIENT_SECRET must never reach the browser — only
// NEXT_PUBLIC_PAYPAL_CLIENT_ID (not secret) is used client-side, to load the
// PayPal JS SDK and render the Buttons widget.

const API_BASE = process.env.PAYPAL_API_BASE || "https://api-m.sandbox.paypal.com";

function getCredentials() {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("PayPal is not configured (missing client ID/secret).");
  }
  return { clientId, clientSecret };
}

async function getAccessToken(): Promise<string> {
  const { clientId, clientSecret } = getCredentials();
  const res = await fetch(`${API_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not authenticate with PayPal.");
  const data = (await res.json()) as { access_token: string };
  return data.access_token;
}

export async function createPayPalOrder(amount: string, currency = "GBP"): Promise<string> {
  const token = await getAccessToken();
  const res = await fetch(`${API_BASE}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [
        {
          description: "Pooja and Phil — eBook (PDF)",
          amount: { currency_code: currency, value: amount },
        },
      ],
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Could not create PayPal order.");
  const data = (await res.json()) as { id: string };
  return data.id;
}

export async function capturePayPalOrder(
  orderId: string,
): Promise<{ status: string; amount: string | null }> {
  const token = await getAccessToken();
  const res = await fetch(`${API_BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    status?: string;
    purchase_units?: { payments?: { captures?: { amount?: { value?: string } }[] } }[];
  };
  if (!res.ok) throw new Error("Could not capture PayPal order.");
  const amount = data.purchase_units?.[0]?.payments?.captures?.[0]?.amount?.value ?? null;
  return { status: data.status ?? "UNKNOWN", amount };
}
