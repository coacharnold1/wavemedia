import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ photoId: string }> }
) {
  try {
    const { photoId } = await params;
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!photoId || !sessionId) {
      return NextResponse.json(
        { error: "Missing photoId or sessionId" },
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

    // 1. Verify the purchase exists
    const { data: purchase, error: purchaseError } = await supabase
      .from("purchases")
      .select("id")
      .eq("stripe_session_id", sessionId)
      .single();

    if (purchaseError || !purchase) {
      console.error("Purchase not found:", purchaseError);
      return NextResponse.json(
        { error: "Purchase not found" },
        { status: 404 }
      );
    }

    // 2. Verify the photo was purchased in this order
    const { data: purchaseItem, error: itemError } = await supabase
      .from("purchase_items")
      .select("*, project_photos(id, storage_path, photo_url, title)")
      .eq("purchase_id", purchase.id)
      .eq("photo_id", photoId)
      .single();

    if (itemError || !purchaseItem) {
      console.error("Photo not found in purchase:", itemError);
      return NextResponse.json(
        { error: "Photo not in this purchase" },
        { status: 403 }
      );
    }

    const photo = (purchaseItem as any).project_photos;

    if (!photo || !photo.storage_path) {
      console.error("Photo storage path missing");
      return NextResponse.json(
        { error: "Photo data incomplete" },
        { status: 404 }
      );
    }

    console.log(`Download requested for photo ${photoId} from purchase ${sessionId}`);
    console.log(`Storage path: ${photo.storage_path}`);

    // 3. Generate a signed download URL (expires in 1 hour, enough time to download)
    const { data: signedUrl, error: signError } = await supabase.storage
      .from("wavemedianj")
      .createSignedUrl(photo.storage_path, 3600); // 1 hour expiry for download session

    if (signError || !signedUrl) {
      console.error("Error generating signed URL:", signError);
      return NextResponse.json(
        { error: "Failed to generate download link" },
        { status: 500 }
      );
    }

    console.log("Signed URL generated successfully");

    // 4. Redirect to the signed URL for download
    // The browser will download the file automatically
    return NextResponse.redirect(signedUrl.signedUrl);
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
