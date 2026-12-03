import { NextResponse } from "next/server";
import { rejectCrossOrigin } from "@/lib/security";
import { clearSession } from "@/lib/session";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const response = NextResponse.json({ success: true });
  clearSession(response);
  return response;
}
