import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signJwt, setAuthCookie } from "@/lib/auth-jwt";

const isDemoAuthMode = process.env.AUTH_DEMO_MODE === "true";

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const { email, password } = parsed.data;

    if (isDemoAuthMode) {
      const demoUser = {
        id: "demo-user",
        email,
        firstName: "Demo",
        lastName: "User",
        createdAt: new Date(),
      };

      const token = signJwt({ id: demoUser.id, email: demoUser.email });
      await setAuthCookie(token);
      return NextResponse.json(
        { user: demoUser, demoMode: true },
        { status: 200 },
      );
    }

    const userRecord = await prisma.user.findUnique({ where: { email } });
    if (!userRecord) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }

    const ok = await bcrypt.compare(password, userRecord.passwordHash);
    if (!ok) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 },
      );
    }

    const token = signJwt({ id: userRecord.id, email: userRecord.email });
    await setAuthCookie(token);

    const user = {
      id: userRecord.id,
      email: userRecord.email,
      firstName: userRecord.firstName,
      lastName: userRecord.lastName,
      createdAt: userRecord.createdAt,
    };

    return NextResponse.json({ user }, { status: 200 });
  } catch (err) {
    console.error("Login error", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
