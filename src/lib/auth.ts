import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { getSessionUserId } from "@/lib/session";
import { User } from "@/models/User";

export type PublicUser = {
  id: string;
  name: string;
  email: string;
};

export async function getCurrentUser(): Promise<PublicUser | null> {
  const userId = await getSessionUserId();
  if (!userId || !mongoose.isValidObjectId(userId)) return null;

  await connectToDatabase();
  const user = await User.findById(userId).select("name email").lean();
  if (!user) return null;

  return { id: user._id.toString(), name: user.name, email: user.email };
}
