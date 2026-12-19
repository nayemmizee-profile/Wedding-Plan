import { vendorRequest } from "@/lib/vendor-api";
import { NextResponse } from "next/server";

export async function PATCH(request, { params }) {
  const { id } = await params;

  const body = await request.json().catch(() => ({}));

  // Map the dashboard status payload to the existing backend actions
  const action =
    body?.status === "accepted" || body?.action === "accept"
      ? "accept"
      : body?.status === "rejected" || body?.action === "reject"
        ? "reject"
        : null;

  if (!action) {
    return NextResponse.json(
      { success: false, message: "Invalid booking action" },
      { status: 400 },
    );
  }

  return vendorRequest(`/bookings/${encodeURIComponent(id)}/${action}`, {
    method: "PATCH",
  });
}
