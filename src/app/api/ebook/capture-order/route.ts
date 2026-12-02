import { NextResponse } from "next/server";
import { capturePayPalOrder } from "@/lib/paypal";
import { createDownloadToken } from "@/lib/ebookToken";

export async function POST(request: Request) {
  let body: { orderId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!orderId) {
    return NextResponse.json({ error: "Missing order ID." }, { status: 400 });
  }

  try {
    const { status } = await capturePayPalOrder(orderId);
    if (status !== "COMPLETED") {
      return NextResponse.json({ error: "Payment was not completed." }, { status: 402 });
    }
    const token = createDownloadToken(orderId);
    return NextResponse.json({ downloadUrl: `/api/ebook/download?token=${token}` });
  } catch {
    return NextResponse.json({ error: "Could not confirm payment. Try again." }, { status: 502 });
  }
}
