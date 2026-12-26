import { NextResponse } from "next/server";
import { runAssignment } from "@/lib/store";

export const runtime = "nodejs";

export async function POST() {
  try {
    return NextResponse.json(await runAssignment());
  } catch {
    return NextResponse.json({ error: "Could not run assignment." }, { status: 500 });
  }
}
