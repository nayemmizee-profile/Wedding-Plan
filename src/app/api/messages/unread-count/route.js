import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { connection, NextResponse } from "next/server";

const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  ""
).replace(/\/$/, "");

export async function GET() {
  // Keep OUTSIDE try...catch so Cache Components prerender bailout works
  await connection();

  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    const user = session?.user;
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const response = await fetch(`${API_URL}/messages/unread-count`, {
      headers: {
        "x-internal-secret": process.env.INTERNAL_API_SECRET,
        "x-user-id": user.id,
        "x-user-account-type": user.accountType || user.role,
      },
      cache: "no-store",
    });
    const data = await response
      .json()
      .catch(() => ({ success: false, message: "Invalid backend response" }));
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error("Unread Count Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load unread count" },
      { status: 500 },
    );
  }
}
