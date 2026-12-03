import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { rejectCrossOrigin } from "@/lib/security";
import { attachSession } from "@/lib/session";
import { registerSchema } from "@/lib/validation";
import { User } from "@/models/User";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const parsed = registerSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid registration details." },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const email = parsed.data.email.toLowerCase();
  if (await User.exists({ email })) {
    return NextResponse.json(
      { error: "An account with this email already exists." },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  let user;
  try {
    user = await User.create({
      name: parsed.data.name,
      email,
      passwordHash,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 },
      );
    }
    throw error;
  }
  const response = NextResponse.json(
    { user: { id: user._id.toString(), name: user.name, email: user.email } },
    { status: 201 },
  );
  await attachSession(response, user._id.toString());
  return response;
}
