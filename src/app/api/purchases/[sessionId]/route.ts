import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID required" },
        { status: 400 }
      );
    }

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Fetch purchase by stripe_session_id
    const { data: purchase, error: purchaseError } = await supabase
      .from("purchases")
      .select("*")
      .eq("stripe_session_id", sessionId)
      .single();

    if (purchaseError || !purchase) {
      console.error("Error fetching purchase:", purchaseError);
      return NextResponse.json(
        { error: "Purchase not found" },
        { status: 404 }
      );
    }

    // Fetch purchase items
    const { data: purchaseItems, error: itemsError } = await supabase
      .from("purchase_items")
      .select("*, project_photos(id, title, storage_path, photo_url)")
      .eq("purchase_id", purchase.id);

    if (itemsError) {
      console.error("Error fetching purchase items:", itemsError);
    }

    // Extract photos from purchase items
    const photos = purchaseItems
      ?.map((item: any) => item.project_photos)
      .filter(Boolean) || [];

    return NextResponse.json({
      success: true,
      purchase: {
        ...purchase,
        photos,
      },
    });
  } catch (error) {
    console.error("Error retrieving purchase:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
