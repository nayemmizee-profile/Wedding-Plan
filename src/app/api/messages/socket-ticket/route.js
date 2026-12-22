import { createHmac } from "crypto";

import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { connection, NextResponse } from "next/server";

// Issue a short-lived ticket the browser presents to the Socket.IO
// server (the session cookie belongs to this origin, not the backend).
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

    if (!process.env.INTERNAL_API_SECRET) {
      return NextResponse.json(
        { success: false, message: "Chat is not configured" },
        { status: 500 },
      );
    }

    const payload = {
      userId: user.id,
      accountType: user.accountType || user.role || "user",
      exp: Date.now() + 60000,
    };
    const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
    const signature = createHmac("sha256", process.env.INTERNAL_API_SECRET)
      .update(data)
      .digest("base64url");

    return NextResponse.json({
      success: true,
      ticket: data + "." + signature,
      url: (
        process.env.NEXT_PUBLIC_API_URL ||
        process.env.API_URL ||
        "http://localhost:8000"
      ).replace(/\/$/, ""),
    });
  } catch (error) {
    console.error("Socket Ticket Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to connect to chat" },
      { status: 500 },
    );
  }
}
