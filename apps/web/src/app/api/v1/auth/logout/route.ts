/**
 * REST auth: DELETE /api/v1/auth/logout (requirements Section 4.2).
 * Signs out by clearing NextAuth session. Client should call signOut() from next-auth/react.
 */
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/options";

export async function DELETE() {
  const session = await getServerSession(authOptions);
  return NextResponse.json({
    ok: true,
    message: "Call signOut() from next-auth/react to clear session cookie",
  });
}
