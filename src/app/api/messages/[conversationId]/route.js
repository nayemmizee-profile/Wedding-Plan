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

export async function GET(request, { params }) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }
    const { conversationId } = await params;
    const query = new URL(request.url).search;
    return proxy(user, `/conversations/${conversationId}/messages${query}`);
  } catch (error) {
    console.error("List Messages Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to load messages" },
      { status: 500 },
    );
  }
}

export async function POST(request, { params }) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }
    const { conversationId } = await params;
    const body = await request.json().catch(() => ({}));
    return proxy(user, `/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  } catch (error) {
    console.error("Send Message Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to send message" },
      { status: 500 },
    );
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }
    const { conversationId } = await params;
    return proxy(user, `/conversations/${conversationId}/messages/read`, {
      method: "PATCH",
    });
  } catch (error) {
    console.error("Mark Messages Read Route Error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to mark messages as read" },
      { status: 500 },
    );
  }
}
