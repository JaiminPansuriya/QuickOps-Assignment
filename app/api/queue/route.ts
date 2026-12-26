import { NextResponse } from "next/server";
import { createRequest, getQueue } from "@/lib/store";

export const runtime = "nodejs";

export async function GET() {
  try {
    return NextResponse.json(await getQueue());
  } catch {
    return NextResponse.json({ error: "Could not load the request queue." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must contain valid JSON." }, { status: 400 });
  }
  try {
    return NextResponse.json({ request: await createRequest(body) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create request." }, { status: 400 });
  }
}
