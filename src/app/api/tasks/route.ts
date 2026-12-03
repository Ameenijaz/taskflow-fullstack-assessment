import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { rejectCrossOrigin } from "@/lib/security";
import { createTaskSchema } from "@/lib/validation";
import { Task } from "@/models/Task";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to view tasks." }, { status: 401 });

  await connectToDatabase();
  const tasks = await Task.find({ userId: user.id })
    .sort({ completed: 1, updatedAt: -1 })
    .lean();
  return NextResponse.json({
    tasks: tasks.map((task) => ({
      id: task._id.toString(),
      title: task.title,
      description: task.description,
      completed: task.completed,
      createdAt: task.createdAt,
      updatedAt: task.updatedAt,
    })),
  });
}

export async function POST(request: Request) {
  const originError = rejectCrossOrigin(request);
  if (originError) return originError;

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to create a task." }, { status: 401 });

  const parsed = createTaskSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid task details." },
      { status: 400 },
    );
  }

  await connectToDatabase();
  const task = await Task.create({ ...parsed.data, userId: user.id });
  return NextResponse.json(
    {
      task: {
        id: task._id.toString(),
        title: task.title,
        description: task.description,
        completed: task.completed,
        createdAt: task.createdAt,
        updatedAt: task.updatedAt,
      },
    },
    { status: 201 },
  );
}
