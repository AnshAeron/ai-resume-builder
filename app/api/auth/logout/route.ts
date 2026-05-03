import { NextResponse } from "next/server";
import { clearAuthCookie } from "@/lib/auth-jwt";

export async function POST() {
  try {
    await clearAuthCookie();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    console.error("Logout error", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
