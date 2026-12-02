import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";
import { createPayPalOrder } from "@/lib/paypal";

export async function POST() {
  const { ebookPrice } = await getSettings();
  if (!ebookPrice) {
    return NextResponse.json({ error: "The eBook is not available for purchase right now." }, { status: 400 });
  }

  try {
    const orderId = await createPayPalOrder(ebookPrice, "GBP");
    return NextResponse.json({ id: orderId });
  } catch {
    return NextResponse.json({ error: "Could not start checkout. Try again." }, { status: 502 });
  }
}
