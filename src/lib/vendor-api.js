import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

export async function vendorRequest(path, options = {}) {
  try {
    // Tolerate callers that pass a Headers object instead of options
    const requestOptions =
      options instanceof Headers ? { headers: options } : options;

    // 1. Ensure MongoDB connection

    // 2. Verify Better Auth Session
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 },
      );
    }

    // 3. Verify Vendor Role
    if (session.user.accountType !== "vendor") {
      return NextResponse.json(
        {
          success: false,
          message: "Vendor access only",
        },
        { status: 403 },
      );
    }

    // 4. Prepare Headers
    const requestHeaders = new Headers(requestOptions.headers);

    requestHeaders.set("x-user-id", session.user.id);
    requestHeaders.set("x-user-email", session.user.email);
    requestHeaders.set("x-user-account-type", session.user.accountType);
    requestHeaders.set("x-internal-secret", process.env.INTERNAL_API_SECRET);

    // 5. Set Content-Type only for JSON
    const isFormData = requestOptions.body instanceof FormData;

    if (!isFormData && !requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }

    // 6. Send Request to Express Backend
    const apiUrl = (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

    const response = await fetch(`${apiUrl}${path}`, {
      ...requestOptions,
      headers: requestHeaders,
      cache: "no-store",
    });

    const responseText = await response.text();

    let data;

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = {
        success: false,
        message: `Backend returned an invalid response (HTTP ${response.status})`,
      };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Vendor API Error:", error);

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal server error",
      },
      { status: 500 },
    );
  }
}
