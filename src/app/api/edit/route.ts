import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { requireUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { firstName, lastName, faculty, studyYear } = await req.json();

    const displayName = firstName + " " + lastName;

   const auth = await requireUser();
    if (auth.response) return auth.response;
    const userId = auth.userId;


    const { error: editProfileError } = await supabaseAdmin
      .from("users")
      .update({
        display_name: displayName,
        faculty: faculty,
        academic_level: studyYear,
      })
      .eq("id", userId);

    if (editProfileError) throw editProfileError;

    return NextResponse.json(
      {
        message: "Profile updated successfully",
        userId,
        createdAt: new Date().toISOString(),
      },
      { status: 200 },
    );
  } catch (error) {
    console.error("Profile update error:", error);
    return NextResponse.json(
      {
        message: "Something went wrong",
      },
      { status: 500 },
    );
  }
}
