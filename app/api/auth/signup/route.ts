import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { signJwt, setAuthCookie } from "@/lib/auth-jwt";

const isDemoAuthMode = process.env.AUTH_DEMO_MODE === "true";

const SignUpSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = SignUpSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const { firstName, lastName, email, password } = parsed.data;

    if (isDemoAuthMode) {
      const demoUser = {
        id: `demo-${Date.now()}`,
        email,
        firstName,
        lastName,
        createdAt: new Date(),
      };

      const token = signJwt({ id: demoUser.id, email: demoUser.email });
      await setAuthCookie(token);
      return NextResponse.json(
        { user: demoUser, demoMode: true },
        { status: 201 },
      );
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { firstName, lastName, email, passwordHash },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        createdAt: true,
      },
    });

    const token = signJwt({ id: user.id, email: user.email });
    await setAuthCookie(token);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Signup error", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
