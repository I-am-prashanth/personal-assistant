
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

const allowedFields = [
  "calories",
  "protein_g",
  "carbs_g",
  
] as const;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const completed = searchParams.get("completed");
    const deadLine = searchParams.get("dead_line");

    let query = supabaseAdmin
  .from("targets")
  .select("*");

// Apply filters only when parameters are provided
if (date !== null) {
  query = query.eq("deadline", date);
}

if (completed !== null) {
  query = query.eq("is_completed", completed === "true");
}

if (deadLine !== null) {
  query = query.lte("deadline", deadLine);
}

const { data, error } = await query;

if (error) throw error;

return NextResponse.json(data);
    

    


  } catch (error) {
    console.error("Food GET error:", error);

    return NextResponse.json(
      { error: "Failed to fetch food data" },
      { status: 500 }
    );
  }
}



export async function POST(request: Request) {
  try {
    const body = await request.json();
    // const date = body.date || getTodayIndia();

    console.log("Received target body:", body);

    const { title, description, deadline } = body;

    if (!title || !deadline) {
      return NextResponse.json(
        { error: "Title and deadline are required", received: body },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
  .from("targets")
  .insert({
    title: body.title,
    description: body.description,
    deadline: body.deadline,
    is_completed: false,
  })
  .select()
  .single();

if (error) throw error;

return NextResponse.json(data);
  } catch (error) {
    console.error("Food PUT error:", error);

    return NextResponse.json(
      { error: "Failed to update target data" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, deadline, title, description } = body;

    // ID is mandatory
    if (!id) {
      return NextResponse.json(
        { error: "Target ID is required" },
        { status: 400 }
      );
    }

    // Build updates dynamically
    const updates: Record<string, string> = {};

    if (deadline !== undefined) updates.deadline = deadline;
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "At least one field is required to update" },
        { status: 400 }
      );
    }

    // Check target exists
    const { data: existingTarget, error: checkError } =
      await supabaseAdmin
        .from("targets")
        .select("id")
        .eq("id", id)
        .maybeSingle();

    if (checkError) throw checkError;

    if (!existingTarget) {
      return NextResponse.json(
        { error: "Target not found" },
        { status: 404 }
      );
    }

    // Update only provided fields
    const { data, error } = await supabaseAdmin
      .from("targets")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      message: "Target updated successfully",
      data,
    });

  } catch (error) {
    console.error("Target PUT error:", error);

    return NextResponse.json(
      { error: "Failed to update target" },
      { status: 500 }
    );
  }
}


export async function DELETE(request: Request) {
  try {
        const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

        if (id == null ) {
          return NextResponse.json(
            { error: "Valid id is reuired or target not exist" },
            { status: 400 }
          );
        }

        const { data, error } = await supabaseAdmin
  .from("targets")
  .delete()
  .eq("id", id)
  .select()
  .single();

if (error) {
  console.error("Target DELETE error:", error);

  return NextResponse.json(
    { error: error.message },
    { status: 500 }
  );
}

return NextResponse.json({
  message: "Target deleted successfully",
  data,
});

        return NextResponse.json(data);
  } catch (error) {
    console.error("Target DELETE error:", error);
    return NextResponse.json(
      { error: "Failed to update daily goals" },
      { status: 500 }
    );
  }
}
