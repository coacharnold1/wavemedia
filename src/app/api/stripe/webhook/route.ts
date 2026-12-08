import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || "";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature") || "";

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("Webhook signature verification failed:", error);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (!supabaseUrl || !supabaseServiceKey) {
    console.error("Supabase credentials not configured");
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    try {
      console.log("Processing completed checkout session:", session.id);

      // Get session details to retrieve line items
      const fullSession = await stripe.checkout.sessions.retrieve(session.id, {
        expand: ["line_items"],
      });

      const lineItems = fullSession.line_items?.data || [];
      const customerEmail = session.customer_email;
      const metadata = session.metadata || {};

      console.log("Session metadata:", metadata);
      console.log("Customer email:", customerEmail);

      // Extract project info from metadata (photos field contains photo slugs)
      const photoSlugs = metadata.photos
        ? JSON.parse(metadata.photos)
        : [];

      // Calculate total from line items
      const totalAmount = fullSession.amount_total || 0;

      // Start a transaction-like operation
      // 1. Create purchase record
      const { data: purchase, error: purchaseError } = await supabase
        .from("purchases")
        .insert({
          stripe_session_id: session.id,
          customer_email: customerEmail,
          total_amount_cents: totalAmount,
          status: "completed",
        })
        .select()
        .single();

      if (purchaseError) {
        console.error("Error creating purchase record:", purchaseError);
        return NextResponse.json(
          { error: "Failed to record purchase" },
          { status: 500 }
        );
      }

      console.log("Purchase record created:", purchase.id);

      // 2. For each line item, create a purchase_item record
      for (let i = 0; i < lineItems.length; i++) {
        const item = lineItems[i];

        if (!item) continue;

        // Extract photo ID from product name or description
        // Format: photoSlug-timestamp from cart
        const description = item.description || "";
        const photoSlug = photoSlugs[i] || description;

        console.log(`Processing item ${i + 1}:`, {
          name: item.description,
          quantity: item.quantity,
          photoSlug,
        });

        const { error: itemError } = await supabase
          .from("purchase_items")
          .insert({
            purchase_id: purchase.id,
            photo_id: null, // We'll update this after looking up the photo
            package_type: "single", // Simplified for now; extract from name if needed
            quantity: item.quantity || 1,
            price_cents: item.price?.unit_amount || 0,
          });

        if (itemError) {
          console.error(
            "Error creating purchase item:",
            itemError
          );
        }
      }

      console.log("Purchase and items recorded successfully");
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error("Error processing webhook:", error);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  }

  // Acknowledge other event types
  return NextResponse.json({ received: true });
}
