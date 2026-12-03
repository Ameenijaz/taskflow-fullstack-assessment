import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { rejectCrossOrigin } from "@/lib/security";
import { updateTaskSchema } from "@/lib/validation";
import { Task } from "@/models/Task";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to update a task." }, { status: 401 });

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  const parsed = updateTaskSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid task details." },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const task = await Task.findOneAndUpdate(
    { _id: id, userId: user.id },
    { $set: parsed.data },
    { new: true, runValidators: true },
  ).lean();
  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });

  return NextResponse.json({
    task: {
      id: task._id.toString(),
      title: task.title,
      description: task.description,
      completed: task.completed,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    },
  });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const originError = rejectCrossOrigin(_request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to delete a task." }, { status: 401 });

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  await connectToDatabase();
  const task = await Task.findOneAndDelete({ _id: id, userId: user.id });
  if (!task) return NextResponse.json({ error: "Task not found." }, { status: 404 });

  return NextResponse.json({ success: true });
}
