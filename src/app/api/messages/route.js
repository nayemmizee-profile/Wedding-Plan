import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

const API_URL = (
  process.env.API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  ""
).replace(/\/$/, "");

async function getUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session?.user || null;
}

function backendHeaders(user) {
  return {
    "Content-Type": "application/json",
    "x-internal-secret": process.env.INTERNAL_API_SECRET,
    "x-user-id": user.id,
    "x-user-email": user.email,
    "x-user-account-type": user.accountType || user.role,
  };
}

async function proxy(user, path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: backendHeaders(user),
    cache: "no-store",
  });
  const data = await response
    .json()
    .catch(() => ({ success: false, message: "Invalid backend response" }));
  return NextResponse.json(data, { status: response.status });
}

export async function GET() {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }
    return proxy(user, "/conversations");
  } catch (error) {
    console.error("List Conversations Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load conversations" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const accountType = user.accountType || user.role;
    if (accountType !== "user" && accountType !== "vendor") {
      return NextResponse.json(
        { success: false, message: "Only customers and vendors can message" },
        { status: 403 },
      );
    }

    const body = await request.json().catch(() => ({}));
    if (!body.receiverId) {
      return NextResponse.json(
        { success: false, message: "Receiver is required" },
        { status: 400 },
      );
    }

    return proxy(user, "/conversations", {
      method: "POST",
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error("Open Conversation Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to open conversation" },
      { status: 500 },
    );
  }
}
