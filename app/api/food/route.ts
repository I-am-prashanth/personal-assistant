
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
    const date = searchParams.get("date") || getTodayIndia();

    const { data, error } = await supabaseAdmin
      .from("food_logs")
      .select("*")
      .eq("date", date)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json(
      data || {
        date,
        calories: 0,
        protein_g: 0,
        carbs_g: 0,
      }
    );
  } catch (error) {
    console.error("Food GET error:", error);

    return NextResponse.json(
      { error: "Failed to fetch food data" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const date = body.date || getTodayIndia();

    const updates: Record<string, unknown> = { date };

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 1) {
      return NextResponse.json(
        { error: "No fields provided to update" },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("food_logs")
      .upsert(updates, { onConflict: "date" })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Food PUT error:", error);

    return NextResponse.json(
      { error: "Failed to update food data" },
      { status: 500 }
    );
  }
}


export async function PATCH(request: Request) {
  try {

    const { searchParams } = new URL(request.url);
    const fasting = searchParams.get("fasting") || false;
    const date =  getTodayIndia();

     if (fasting !== "true" && fasting !== "false") {
      return NextResponse.json(
        { error: "fasting must be true or false" },
        { status: 400 }
      );
    }


    const updates = {
  date,
  fasting: fasting,
  
  // running_meters: -1,
};

const { data, error } = await supabaseAdmin
  .from("food_logs")
  .upsert(updates, { onConflict: "date" })
  .select()
  .single();

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error) {
    console.error("Daily goals PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update daily goals" },
      { status: 500 }
    );
  }
}
