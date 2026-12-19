import { auth } from "@/lib/auth";
import { connection, NextResponse } from "next/server";

export async function GET(request) {
  // Keep OUTSIDE try...catch so Cache Components prerender bailout works
  await connection();

  try {
    // 1. Get logged-in session
    const session = await auth.api.getSession({
      headers: request.headers,
    });

    const user = session?.user;

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 },
      );
    }

    // 2. Verify vendor accountType
    if (user.accountType !== "vendor") {
      return NextResponse.json(
        {
          success: false,
          message: "Only vendors can access this dashboard",
        },
        { status: 403 },
      );
    }

    // 3. Send request to Express backend
    const apiUrl = (
      process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      ""
    ).replace(/\/$/, "");

    if (!apiUrl) {
      return NextResponse.json(
        { success: false, message: "Backend API URL is missing" },
        { status: 500 },
      );
    }

    const response = await fetch(`${apiUrl}/vendor/dashboard`, {
      method: "GET",
      headers: {
        "x-internal-secret": process.env.INTERNAL_API_SECRET,
        "x-user-id": user.id,
        "x-user-email": user.email,
        "x-user-account-type": user.accountType,
      },
      cache: "no-store",
    });

    const responseText = await response.text();

    let data;

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      return NextResponse.json(
        { success: false, message: "Backend returned an invalid response" },
        { status: 502 },
      );
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Vendor Dashboard Route Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal server error",
      },
      { status: 500 },
    );
  }
}
