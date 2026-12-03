import mongoose, { Schema } from "mongoose";

const taskSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 500, default: "" },
    completed: { type: Boolean, default: false, required: true },
  },
  { timestamps: true },
);

taskSchema.index({ userId: 1, completed: 1, updatedAt: -1 });

export const Task =
  mongoose.models.Task ?? mongoose.model("Task", taskSchema);
