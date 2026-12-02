"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

const CLIENT_ID = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;

export function EbookCheckout({ price }: { price: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!sdkReady || !containerRef.current) return;
    const paypal = (window as unknown as { paypal?: PayPalNamespace }).paypal;
    if (!paypal) return;

    containerRef.current.innerHTML = "";

    paypal
      .Buttons({
        style: { layout: "horizontal", color: "gold", shape: "rect", label: "pay", height: 45 },
        createOrder: async () => {
          setError("");
          const res = await fetch("/api/ebook/create-order", { method: "POST" });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Could not start checkout.");
          return data.id;
        },
        onApprove: async (data: { orderID: string }) => {
          const res = await fetch("/api/ebook/capture-order", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ orderId: data.orderID }),
          });
          const result = await res.json();
          if (!res.ok) {
            setError(result.error || "Payment could not be confirmed.");
            return;
          }
          setDownloadUrl(result.downloadUrl);
        },
        onError: () => {
          setError("Something went wrong with PayPal checkout. Please try again.");
        },
      })
      .render(containerRef.current);
  }, [sdkReady]);

  if (downloadUrl) {
    return (
      <div className="rounded-sm border border-orange/30 bg-orange/5 p-5">
        <p className="font-semibold text-ink">Payment confirmed — your eBook is ready.</p>
        <a
          href={downloadUrl}
          className="mt-3 inline-flex items-center justify-center rounded-md bg-orange px-6 py-3 text-sm font-semibold text-cream hover:bg-rust transition-colors"
        >
          Download the PDF
        </a>
        <p className="mt-2 text-xs text-ink/50">
          This link expires in 30 minutes — download it now and keep your own copy.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-semibold text-ink/70">
        eBook (PDF): <span className="text-rust">£{price}</span> — instant download after payment
      </p>
      {CLIENT_ID ? (
        <>
          <Script
            src={`https://www.paypal.com/sdk/js?client-id=${CLIENT_ID}&currency=GBP`}
            onReady={() => setSdkReady(true)}
          />
          <div ref={containerRef} className="max-w-xs" />
        </>
      ) : (
        <p className="text-sm text-ink/50">eBook checkout is not configured.</p>
      )}
      {error ? (
        <p role="alert" className="text-sm text-rust">
          {error}
        </p>
      ) : null}
    </div>
  );
}

type PayPalButtonsConfig = {
  style?: Record<string, string | number>;
  createOrder: () => Promise<string>;
  onApprove: (data: { orderID: string }) => Promise<void>;
  onError?: (err: unknown) => void;
};

type PayPalNamespace = {
  Buttons: (config: PayPalButtonsConfig) => { render: (el: HTMLElement) => void };
};
