import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminPassword = process.env.ADMIN_PASSWORD;

export async function GET(request: NextRequest) {
  try {
    // Verify admin authentication
    const authHeader = request.headers.get("authorization");
    const providedPassword = authHeader?.replace("Bearer ", "");

    if (!providedPassword || providedPassword !== adminPassword) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch all purchases with photo count
    const { data: purchases, error: purchasesError } = await supabase
      .from("purchases")
      .select(
        `
        id,
        stripe_session_id,
        customer_email,
        total_amount_cents,
        status,
        purchased_at,
        purchase_items (
          id
        )
      `
      )
      .order("purchased_at", { ascending: false });

    if (purchasesError) {
      console.error("Error fetching purchases:", purchasesError);
      return NextResponse.json(
        { error: "Failed to fetch purchases" },
        { status: 500 }
      );
    }

    // Transform data to include photo count
    const purchasesWithCounts = (purchases || []).map((p: any) => ({
      id: p.id,
      stripe_session_id: p.stripe_session_id,
      customer_email: p.customer_email,
      total_amount_cents: p.total_amount_cents,
      status: p.status,
      purchased_at: p.purchased_at,
      photo_count: p.purchase_items?.length || 0,
    }));

    return NextResponse.json({
      success: true,
      purchases: purchasesWithCounts,
      total: purchasesWithCounts.length,
    });
  } catch (error) {
    console.error("Error retrieving purchases:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
