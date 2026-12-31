import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { sessionOptions, SessionData } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import { recalculateProfessorRating } from "@/lib/professorRating";

export async function DELETE(req: NextRequest) {
  try {
    const session = await getIronSession<SessionData>(
      await cookies(),
      sessionOptions,
    );
    if (!session.userId) {
      return NextResponse.json(
        {
          message: "You must be logged in to perform this action",
        },
        {
          status: 401,
        },
      );
    }

    const userId = session.userId;

    const { data: profIdResult, error: profIdError } = await supabaseAdmin
      .from("reviews")
      .select("professor_id")
      .eq("user_id", Number(userId));

    if (profIdError) throw profIdError;

    const professorIds = [
      ...new Set(profIdResult.map((row) => row.professor_id)),
    ];

    const { error: deleteProfileError } = await supabaseAdmin
      .from("users")
      .delete()
      .eq("id", userId);

    if (deleteProfileError) throw deleteProfileError;

    for (const profId of professorIds) {
      await recalculateProfessorRating(profId);
    }

    session.destroy();

    return NextResponse.json(
      {
        message: "User has been deleted successfully",
      },
      {
        status: 200,
      },
    );
  } catch (error) {
    console.error("Delete account error:", error);
    return NextResponse.json(
      {
        message: "User couldn't be deleted",
      },
      {
        status: 500,
      },
    );
  }
}
