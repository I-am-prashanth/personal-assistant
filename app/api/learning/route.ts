import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

// GET /api/learning?date=YYYY-MM-DD (defaults to today) -> array of entries
export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || getTodayIndia();

    const { data, error } = await supabase
      .from("learning_entries")
      .select("*")
      .eq("date", date)
      .order("created_at", { ascending: true });

    if (error) throw error;

    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("Learning GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch learning entries" },
      { status: 500 }
    );
  }
}

// POST /api/learning  body: { type, title, hours, description, date? }
export async function POST(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const body = await request.json();
    const { type, title, hours, description } = body;
    const date = body.date || getTodayIndia();

    if (!type?.trim() || !title?.trim()) {
      return NextResponse.json(
        { error: "type and title are required" },
        { status: 400 }
      );
    }

    if (typeof hours !== "string" || !TIME_RE.test(hours)) {
      return NextResponse.json(
        { error: "hours must be a time in HH:mm format" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("learning_entries")
      .insert({
        date,
        type: type.trim(),
        title: title.trim(),
        hours,
        description: (description ?? "").trim(),
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Learning POST error:", error);
    return NextResponse.json(
      { error: "Failed to add learning entry" },
      { status: 500 }
    );
  }
}

// PUT /api/learning?id=...  body: any of { type, title, hours, description }
export async function PUT(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Learning ID is required" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updates: Record<string, string> = {};

    if (body.type !== undefined) updates.type = String(body.type).trim();
    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.hours !== undefined) {
      if (typeof body.hours !== "string" || !TIME_RE.test(body.hours)) {
        return NextResponse.json(
          { error: "hours must be a time in HH:mm format" },
          { status: 400 }
        );
      }
      updates.hours = body.hours;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "At least one field is required to update" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("learning_entries")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Learning entry not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Learning PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update learning entry" },
      { status: 500 }
    );
  }
}

// DELETE /api/learning?id=...
export async function DELETE(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Learning ID is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("learning_entries")
      .delete()
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Learning entry not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Learning entry deleted", data });
  } catch (error) {
    console.error("Learning DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete learning entry" },
      { status: 500 }
    );
  }
}