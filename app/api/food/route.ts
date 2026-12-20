import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

const allowedFields = ["calories", "protein_g", "carbs_g"] as const;

export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || getTodayIndia();

    const { data, error } = await supabase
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
    const supabase = getSupabaseAdmin();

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

    for (const field of allowedFields) {
      const value = updates[field];
      if (value !== undefined && (!Number.isInteger(value) || Number(value) < 0)) {
        return NextResponse.json(
          { error: `${field} must be a non-negative integer` },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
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