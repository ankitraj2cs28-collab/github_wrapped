import { NextResponse } from "next/server";
import { connection } from "next/server";
import { fetchGitHubWrapped, GitHubUserNotFoundError } from "@/lib/github";
import { PersonaMode } from "@/types/wrapped";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username") || "gaearon";
  const personaParam = searchParams.get("persona");
  const forcedPersona: PersonaMode | undefined =
    personaParam === "girl" || personaParam === "boy"
      ? personaParam
      : undefined;

  try {
    const data = await fetchGitHubWrapped(username, forcedPersona);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof GitHubUserNotFoundError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    return NextResponse.json(
      { error: "Unable to reach GitHub right now. Try again in a moment." },
      { status: 502 }
    );
  }
}
