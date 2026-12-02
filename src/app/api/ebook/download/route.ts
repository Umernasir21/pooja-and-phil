import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { verifyDownloadToken } from "@/lib/ebookToken";

// The PDF lives outside public/ — only reachable through this route, and
// only with a token signed right after a completed PayPal capture.
const PDF_PATH = path.join(process.cwd(), "private", "ebook", "pooja-and-phil.pdf");

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!verifyDownloadToken(token)) {
    return NextResponse.json({ error: "This download link is invalid or has expired." }, { status: 403 });
  }

  let file: Buffer;
  try {
    file = await fs.readFile(PDF_PATH);
  } catch {
    return NextResponse.json({ error: "eBook file is missing. Contact support." }, { status: 500 });
  }

  return new NextResponse(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="Pooja-and-Phil.pdf"',
      "Cache-Control": "no-store",
    },
  });
}
