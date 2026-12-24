import { NextRequest, NextResponse } from "next/server";
import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import { SessionData, sessionOptions } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import { getMissing, type ImportProfessor } from "@/lib/importProfessor";
import { get } from "http";
import { error } from "console";

const MAX_BATCH = 20;
const DUPLICATE = "23505";

async function getFacultyId(name: string): Promise<number | string> {
  const { data, error } = await supabaseAdmin
    .from("faculties")
    .select("id")
    .eq("name", name)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error(`Faculty not found: ${name}`);
  return data.id;
}

async function getDepartmentId(name: string, facutyId: number | string) {
  const pattern = name.trim().replace(/[\\%_]/g, "\\$&");
  const { data, error } = await supabaseAdmin
    .from("departments")
    .select("id")
    .eq("faculty_id", facutyId)
    .ilike("name", pattern)
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (data) return data.id;

  const { data: created, error: createError } = await supabaseAdmin
    .from("departments")
    .insert({
      name: name.trim(),
      faculty_id: facutyId,
    })
    .select("id")
    .single();

  if (createError) throw createError;
  return created.id;
}

async function importOne(p: ImportProfessor) {
  const missing = getMissing(p);
  if (missing.length > 0) {
    return {
      status: "Error",
      reason: `Missing: ${missing.join(", ")}`,
    };
  }

  const facultyId = await getFacultyId(p.faculty);
  const departmentId = await getDepartmentId(p.department, facultyId);

  const { data: prof, error } = await supabaseAdmin
    .from("professors")
    .insert({
      tsu_id: p.tsuId,
      first_name: p.firstName,
      last_name: p.lastName,
      email: p.email.trim().toLowerCase(),
      title: p.title,
      department_id: departmentId,
    })
    .select("id")
    .single();

  if (error?.code === DUPLICATE) {
    return {
      status: "exists",
      reason: "Email or TSU id already registered",
    };
  }
  if (error) throw error;

  const { error: coursesError } = await supabaseAdmin
    .from("courses")
    .insert(p.courses.map((name) => ({ professor_id: prof?.id, name })));

  if (coursesError) {
    await supabaseAdmin.from("professors").delete().eq("id", prof.id);
    throw coursesError;
  }
  return { status: "added", reason: "" };
}

export async function POST(req: NextRequest) {
  const session = await getIronSession<SessionData>(
    await cookies(),
    sessionOptions,
  );
  if (!session.isAdmin) {
    return NextResponse.json({ message: "Not authorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);

  const profesors = body?.professors;
  if (!Array.isArray(profesors) || profesors.length > MAX_BATCH) {
    return NextResponse.json({ message: "Invalid list" }, { status: 400 });
  }

  const results = [];
  for (const p of profesors as ImportProfessor[]) {
    const info = { tsuId: p.tsuId, name: `${p.firstName} ${p.lastName}` };
    try {
      results.push({ ...info, ...(await importOne(p)) });
    } catch (error) {
      console.log("Bulk import error:", p.tsuId, error);
      const reason = (error as { message?: string })?.message ?? "Unkown error";
      results.push({ ...info, status: "error", reason });
    }
  }
  return NextResponse.json({ results });
}

export async function GET() {
  const session = await getIronSession<SessionData>(
    await cookies(),
    sessionOptions,
  );

  if (!session.isAdmin) {
    return NextResponse.json({ message: "Not authorized" }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin
    .from("professors")
    .select("tsu_id")
    .not("tsu_id", "is", null);

  if (error) {
    console.log("Bulk import list error: ", error);
    return NextResponse.json(
      { message: "Could not load ids" },
      { status: 500 },
    );
  }
  return NextResponse.json({ ids: data.map((p) => p.tsu_id) });
}
