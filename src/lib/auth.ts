import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { sessionOptions, SessionData } from "@/lib/session";

export async function requireUser() {
  const session = await getIronSession<SessionData>(
    await cookies(),
    sessionOptions,
  );

  if (!session.userId) {
    return {
      response: NextResponse.json(
        { message: "You must be logged in to perform this action!" },
        { status: 401 },
      ),
    };
  }

  return { userId: session.userId, isAdmin: session.isAdmin };
}

export async function requireAdmin() {
  const auth = await requireUser();
  if (auth.response) return auth;

  if (!auth.isAdmin) {
    return {
      response: NextResponse.json(
        {
          message: "You are not authorized to perform this action!",
        },
        { status: 403 },
      ),
    };
  }
  return auth;
}
