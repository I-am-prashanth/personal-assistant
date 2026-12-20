
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    // const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || getTodayIndia();

const { data, error } = await supabaseAdmin
  .from("learning_entries")
  .select("*")
  .eq("date", date);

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

    const {  type, title,description ,hours} = body;
    let {date}=body;

    if(!date){
        date=getTodayIndia()
    }

    if (!title || !type || !description) {
      return NextResponse.json(
        { error: "Title and descrtion type required are required", received: body },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
  .from("learning_entries")
  .insert({
    title: title,
    description: description,
    date: date,
    type: type,
    hours:hours
  })
  .select()
  .single();

    if (error) throw error;

    return NextResponse.json(data);
    } catch (error) {
        console.error("Food PUT error:", error);
        // console.log("Received learning body:", body);
console.error("Learning POST error:", error);

        return NextResponse.json(
        { error: "Failed to update target data" },
        { status: 500 }
        );
    }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { id, hours, title, description } = body;


    // ID is mandatory
    if (!id) {
      return NextResponse.json(
        { error: "learning ID is required" },
        { status: 400 }
      );
    }

    // Build updates dynamicallyid
    const updates: Record<string, string> = {};
    console.log(id,hours,title,description)

    if (hours !== undefined) updates.hours = hours;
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
        .from("learning_entries")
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
      .from("learning_entries")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      message: "learning updated successfully",
      data,
    });

  } catch (error) {
    console.error("learning PUT error:", error);

    return NextResponse.json(
      { error: "Failed to update learning" },
      { status: 500 }
    );
  }
}


export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Learning ID is required" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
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

    return NextResponse.json({
      message: "Learning entry deleted successfully",
      data,
    });
  } catch (error) {
    console.error("Learning DELETE error:", error);

    return NextResponse.json(
      { error: "Failed to delete learning entry" },
      { status: 500 }
    );
  }
}
