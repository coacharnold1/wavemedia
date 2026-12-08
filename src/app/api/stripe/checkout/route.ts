import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";

interface LineItem {
  photoSlug: string;
  photoTitle: string;
  quantity: number;
  price: number; // in cents
}

interface CheckoutRequest {
  items: LineItem[];
  customerEmail?: string;
}

export async function POST(request: NextRequest) {
  try {
    // Check if secret key is set
    if (!process.env.STRIPE_SECRET_KEY) {
      console.error("STRIPE_SECRET_KEY is not set in environment variables");
      return NextResponse.json(
        { error: "Stripe configuration error: missing secret key" },
        { status: 500 }
      );
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

    const body: CheckoutRequest = await request.json();

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: "No items in cart" },
        { status: 400 }
      );
    }

    console.log("Processing checkout for items:", body.items);

    // Build Stripe line items
    const stripeLineItems = body.items.map((item) => ({
      price_data: {
        currency: "usd",
        product_data: {
          name: item.photoTitle,
          description: `Photo slug: ${item.photoSlug}`,
        },
        unit_amount: item.price, // in cents
      },
      quantity: item.quantity,
    }));

    console.log("Creating Stripe session with line items:", stripeLineItems);

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create({
      line_items: stripeLineItems,
      mode: "payment",
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/purchase/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/purchase`,
      customer_email: body.customerEmail,
      metadata: {
        photos: JSON.stringify(body.items.map((i) => i.photoSlug)),
      },
    });

    console.log("Stripe session created:", session.id);
    console.log("Stripe checkout URL:", session.url);

    return NextResponse.json({ sessionId: session.id, checkoutUrl: session.url });
  } catch (error) {
    console.error("Checkout error:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { error: `Failed to create checkout session: ${errorMessage}` },
      { status: 500 }
    );
  }
}
