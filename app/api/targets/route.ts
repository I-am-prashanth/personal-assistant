import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// GET /api/targets?date=YYYY-MM-DD&completed=true|false&dead_line=YYYY-MM-DD
export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const completed = searchParams.get("completed");
    const deadLine = searchParams.get("dead_line");

    let query = supabase.from("targets").select("*");

    // Apply filters only when the parameter is provided
    if (date !== null) query = query.eq("deadline", date);
    if (completed !== null) query = query.eq("is_completed", completed === "true");
    if (deadLine !== null) query = query.lte("deadline", deadLine);

    const { data, error } = await query.order("deadline", { ascending: true });

    if (error) throw error;

    return NextResponse.json(data ?? []);
  } catch (error) {
    console.error("Targets GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch targets" },
      { status: 500 }
    );
  }
}

// POST /api/targets  body: { title, description?, deadline }
export async function POST(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const body = await request.json();
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const description = typeof body.description === "string" ? body.description.trim() : "";
    const deadline = body.deadline;

    if (!title || !deadline) {
      return NextResponse.json(
        { error: "title and deadline are required" },
        { status: 400 }
      );
    }

    if (typeof deadline !== "string" || !DATE_RE.test(deadline)) {
      return NextResponse.json(
        { error: "deadline must be a date in YYYY-MM-DD format" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("targets")
      .insert({
        title,
        description,
        deadline,
        is_completed: false,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error("Targets POST error:", error);
    return NextResponse.json(
      { error: "Failed to add target" },
      { status: 500 }
    );
  }
}

// PUT /api/targets?id=...  body: any of { title, description, deadline, is_completed }
export async function PUT(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Target ID is required" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updates: Record<string, string | boolean> = {};

    if (body.title !== undefined) updates.title = String(body.title).trim();
    if (body.description !== undefined) updates.description = String(body.description).trim();
    if (body.is_completed !== undefined) updates.is_completed = Boolean(body.is_completed);

    if (body.deadline !== undefined) {
      if (typeof body.deadline !== "string" || !DATE_RE.test(body.deadline)) {
        return NextResponse.json(
          { error: "deadline must be a date in YYYY-MM-DD format" },
          { status: 400 }
        );
      }
      updates.deadline = body.deadline;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "At least one field is required to update" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("targets")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Target not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Targets PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update target" },
      { status: 500 }
    );
  }
}

// DELETE /api/targets?id=...
export async function DELETE(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Target ID is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("targets")
      .delete()
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json(
        { error: "Target not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Target deleted successfully", data });
  } catch (error) {
    console.error("Targets DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to delete target" },
      { status: 500 }
    );
  }
}




// PATCH /api/targets  body: { id, completed }
export async function PATCH(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const body = await request.json();
    const { id, completed } = body;

    if (!id || typeof completed !== "boolean") {
      return NextResponse.json(
        { error: "id and completed (true or false) are required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("targets")
      .update({ is_completed: completed })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return NextResponse.json({ error: "Target not found" }, { status: 404 });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Targets PATCH error:", error);
    return NextResponse.json({ error: "Failed to update target" }, { status: 500 });
  }
}