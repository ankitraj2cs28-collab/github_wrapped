import { NextResponse } from "next/server";
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");

  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  // Allowlist GitHub avatar CDN hosts only
  const allowedHosts = [
    "avatars.githubusercontent.com",
    "github.com",
  ];
  if (
    parsed.protocol !== "https:" ||
    !allowedHosts.some(
      (host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`)
    )
  ) {
    return NextResponse.json({ error: "Host not allowed" }, { status: 403 });
  }

  try {
    const upstream = await fetch(parsed.toString(), {
      headers: { "User-Agent": "github-wrapped-editorial/1.0" },
    });
    if (!upstream.ok) {
      return NextResponse.json(
        { error: "Upstream avatar fetch failed" },
        { status: upstream.status }
      );
    }

    const contentType = upstream.headers.get("content-type") || "image/png";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to proxy avatar" },
      { status: 502 }
    );
  }
}
