import { describe, expect, it } from "vitest";
import {
  createTaskSchema,
  registerSchema,
  updateTaskSchema,
} from "./validation";

describe("request validation", () => {
  it("accepts a valid registration and rejects passwords over bcrypt's byte limit", () => {
    expect(
      registerSchema.safeParse({
        name: "Ameen Ijaz",
        email: "ameen@example.com",
        password: "correct-horse-123",
      }).success,
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        name: "Ameen Ijaz",
        email: "ameen@example.com",
        password: "é".repeat(37),
      }).success,
    ).toBe(false);
  });

  it("trims task fields and applies the optional description default", () => {
    expect(createTaskSchema.parse({ title: "  Ship the feature  " })).toEqual({
      title: "Ship the feature",
      description: "",
    });
  });

  it("accepts both completion states and rejects an empty patch", () => {
    expect(updateTaskSchema.safeParse({ completed: false }).success).toBe(true);
    expect(updateTaskSchema.safeParse({ completed: true }).success).toBe(true);
    expect(updateTaskSchema.safeParse({}).success).toBe(false);
  });
});
