
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/server";

function getTodayIndia() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

const allowedFields = [
  "wake_up_time",
  "meditation_seconds",
  "sleep_time",
  "water_ml",
  "reading_books",
] as const;

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || getTodayIndia();

    const { data, error } = await supabaseAdmin
      .from("daily_goals")
      .select("*")
      .eq("date", date)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json(data || {
      date,
      wake_up_time: null,
      meditation_seconds: 0,
      sleep_time: null,
      water_ml: 0,
      reading_books: 0,
    });
  } catch (error) {
    console.error("Daily goals GET error:", error);
    return NextResponse.json(
      { error: "Failed to fetch daily goals" },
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

    for (const field of [
      "meditation_seconds",
      "water_ml",
      "reading_books",
    ] as const) {
      const value = updates[field];

      if (
        value !== undefined &&
        (!Number.isInteger(value) || Number(value) < 0)
      ) {
        return NextResponse.json(
          { error: `${field} must be a non-negative integer` },
          { status: 400 }
        );
      }
    }

    for (const field of ["wake_up_time", "sleep_time"] as const) {
      const value = updates[field];

      if (
        value !== undefined &&
        value !== null &&
        (typeof value !== "string" ||
          !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(value))
      ) {
        return NextResponse.json(
          { error: `${field} must be a valid time (HH:mm)` },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabaseAdmin
      .from("daily_goals")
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


export async function PATCH() {
  try {
    const date =  getTodayIndia();

    const updates = {
  date,
  push_ups: -1,
  pull_ups: -1,
  plank_seconds: -1,
  running_meters: -1,
};

const { data, error } = await supabaseAdmin
  .from("exercises")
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
