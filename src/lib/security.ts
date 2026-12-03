import { NextResponse } from "next/server";

export function rejectCrossOrigin(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const requestUrl = new URL(request.url);
      const allowedOrigins = new Set([requestUrl.origin]);
      const forwardedHost = request.headers
        .get("x-forwarded-host")
        ?.split(",")[0]
        ?.trim();
      const host = forwardedHost ?? request.headers.get("host");
      const forwardedProtocol = request.headers
        .get("x-forwarded-proto")
        ?.split(",")[0]
        ?.trim();
      if (host) {
        allowedOrigins.add(
          `${forwardedProtocol ?? requestUrl.protocol.slice(0, -1)}://${host}`,
        );
      }

      if (!allowedOrigins.has(new URL(origin).origin)) {
        return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
    }
  }

  return null;
}
