import { NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function POST(request: Request) {
  const { user, password } = await request.json();

  if (
    user === process.env.LOGIN_USER &&
    password === process.env.LOGIN_PASSWORD
  ) {
    const cookieStore = await cookies();

    cookieStore.set("auth", "true", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return NextResponse.json({ success: true });
  }

  return NextResponse.json(
    { success: false, message: "Credenciais inválidas" },
    { status: 401 }
  );
}
