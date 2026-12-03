import { describe, expect, it } from "vitest";
import { rejectCrossOrigin } from "./security";

describe("cross-origin mutation protection", () => {
  it("allows same-origin requests", () => {
    const request = new Request("https://tasks.example/api/tasks", {
      headers: { origin: "https://tasks.example" },
    });

    expect(rejectCrossOrigin(request)).toBeNull();
  });

  it("allows the public origin when a reverse proxy forwards the host", () => {
    const request = new Request("http://127.0.0.1:3000/api/tasks", {
      headers: {
        origin: "https://tasks.example",
        host: "127.0.0.1:3000",
        "x-forwarded-host": "tasks.example",
        "x-forwarded-proto": "https",
      },
    });

    expect(rejectCrossOrigin(request)).toBeNull();
  });

  it("rejects cross-site and mismatched-origin requests", async () => {
    const crossSite = new Request("https://tasks.example/api/tasks", {
      headers: {
        origin: "https://attacker.example",
        "sec-fetch-site": "cross-site",
      },
    });
    const mismatchedHost = new Request("https://tasks.example/api/tasks", {
      headers: { origin: "https://attacker.example" },
    });

    expect(rejectCrossOrigin(crossSite)?.status).toBe(403);
    expect(rejectCrossOrigin(mismatchedHost)?.status).toBe(403);
  });
});
