import { NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";

const querySchema = z.string().trim().min(2).max(80);

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q") ?? "";
  const parsed = querySchema.safeParse(query);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Search for at least 2 characters (maximum 80)." },
      { status: 400 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(parsed.data)}&sort=stars&per_page=5`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Taskflow-assessment-demo",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
  } catch (error) {
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.name === "TimeoutError")
    ) {
      return NextResponse.json(
        { error: "GitHub search timed out. Please try again." },
        { status: 503 },
      );
    }
    throw error;
  }

  if (!upstream.ok) {
    return NextResponse.json(
      { error: "GitHub search is temporarily unavailable. Please try again." },
      { status: upstream.status === 403 ? 503 : 502 },
    );
  }

  const result = (await upstream.json()) as {
    items?: Array<{
      id: number;
      name: string;
      full_name: string;
      html_url: string;
      description: string | null;
      stargazers_count: number;
      language: string | null;
    }>;
  };

  return NextResponse.json({
    repositories: (result.items ?? []).map((repository) => ({
      id: repository.id,
      name: repository.name,
      fullName: repository.full_name,
      url: repository.html_url,
      description: repository.description,
      stars: repository.stargazers_count,
      language: repository.language,
    })),
  });
}
