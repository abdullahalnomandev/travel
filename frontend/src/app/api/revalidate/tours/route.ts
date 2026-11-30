import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { PUBLIC_TOURS_CACHE_TAG } from "@/lib/tours/public-tours";

export async function POST(request: Request) {
  const expected = process.env.REVALIDATE_SECRET;

  if (expected) {
    const provided =
      request.headers.get("x-revalidate-secret") ??
      new URL(request.url).searchParams.get("secret");

    if (provided !== expected) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
  }

  revalidateTag(PUBLIC_TOURS_CACHE_TAG);

  return NextResponse.json({
    revalidated: true,
    tag: PUBLIC_TOURS_CACHE_TAG,
    now: Date.now(),
  });
}
