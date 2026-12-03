import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { rejectCrossOrigin } from "@/lib/security";
import { attachSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";
import { User } from "@/models/User";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid sign-in details." },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const email = parsed.data.email.toLowerCase();
  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    return NextResponse.json(
      { error: "Email or password is incorrect." },
      { status: 401 },
    );
  }

  const response = NextResponse.json({
    user: { id: user._id.toString(), name: user.name, email: user.email },
  });
  await attachSession(response, user._id.toString());
  return response;
}
