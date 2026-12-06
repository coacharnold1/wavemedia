# Stripe Photo Payment System - Implementation Guide

**Status:** ✅ **COMPLETE & TESTED**  
**Branch:** `feature/stripe-photo-payment`  
**Last Updated:** December 6, 2026

---

## Overview

This implementation adds a photo purchase system to WAVE Media using Stripe for payment processing. Customers can browse the portfolio, select photos, and purchase them in three pricing tiers:

- **Single Photo** - $5.00
- **5 Photo Package** - $20.00
- **10 Photo Package** - $35.00

---

## What Was Built

### 1. **Frontend: Purchase Page** (`/purchase`)
- **File:** `src/app/purchase/page.tsx`
- **Features:**
  - Photo browser with filterable grid of portfolio photos (type: "photo")
  - Package selection (single, 5-pack, 10-pack)
  - Dynamic photo selection with visual feedback (checkmarks)
  - Shopping cart with item management
  - Real-time cart total calculation
  - Responsive design (mobile, tablet, desktop)
  - Brand colors: wave-black background, wave-gold accents

### 2. **Backend: Stripe Checkout API** (`/api/stripe/checkout`)
- **File:** `src/app/api/stripe/checkout/route.ts`
- **Features:**
  - Accepts POST requests with cart items
  - Creates Stripe checkout sessions
  - Includes photo metadata for order tracking
  - Secure payment processing
  - Redirect URLs for success/cancel flows

### 3. **Success Page** (`/purchase/success`)
- **File:** `src/app/purchase/success/page.tsx`
- **Features:**
  - Confirmation message after payment
  - Session ID display for reference
  - Link back to purchase page
  - Wrapped in Suspense boundary for Next.js 16 compatibility

---

## Environment Variables Required

**Local (.env.local):**
```
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
STRIPE_SECRET_KEY="sk_live_..."
NEXT_PUBLIC_SITE_URL="https://wavemedianj.com"
```

**Vercel Dashboard:**
```
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
STRIPE_SECRET_KEY=sk_live_...
```

> ⚠️ **NEVER commit secrets to git.** Only add to .env.local (local dev) and Vercel dashboard (production).

---

## How It Works

### Purchase Flow:

1. **User browses** → Visits `/purchase`
2. **Selects package** → Chooses single, 5-pack, or 10-pack
3. **Picks photos** → Selects up to 1, 5, or 10 photos from portfolio
4. **Adds to cart** → Photos appear in cart summary (right panel)
5. **Proceeds to checkout** → Clicks "Proceed to Checkout"
6. **Payment** → Redirected to Stripe hosted checkout
7. **Success** → Redirected to `/purchase/success?session_id={ID}`

### Technical Flow:

```
Frontend (purchase/page.tsx)
  ↓
  POST /api/stripe/checkout
  ↓
Stripe API
  ↓
Create Checkout Session
  ↓
Redirect to Stripe Checkout
  ↓
Customer Payment (Stripe Hosted)
  ↓
Success Page (/purchase/success)
```

---

## API Endpoint Details

### POST `/api/stripe/checkout`

**Request Body:**
```json
{
  "items": [
    {
      "photoSlug": "photo-slug",
      "photoTitle": "Photo Title",
      "quantity": 1,
      "price": 500
    }
  ],
  "customerEmail": "customer@example.com"
}
```

**Response:**
```json
{
  "sessionId": "cs_live_..."
}
```

**Uses:**
- `NEXT_PUBLIC_SITE_URL` - for redirect URLs
- `STRIPE_SECRET_KEY` - for server-side API calls

---

## Pricing Structure

| Package | Photos | Price | Price (cents) |
|---------|--------|-------|---------------|
| Single  | 1      | $5.00 | 500           |
| 5-Pack  | 5      | $20.00| 2000          |
| 10-Pack | 10     | $35.00| 3500          |

**To modify pricing:**
Edit the `PRICING` object in `src/app/purchase/page.tsx`:

```typescript
const PRICING = {
  single: 500,    // $5 in cents
  package5: 2000,  // $20 in cents
  package10: 3500, // $35 in cents
};
```

---

## Photo Selection & Display

The purchase page automatically:
- **Filters** portfolio items where `type === "photo"`
- **Shows** title, category, and image (from `image` field)
- **Displays** in responsive grid (2 cols on mobile, 2 cols on tablet)

**To add more photos:**
Edit `src/lib/portfolio.ts` and ensure photo items have:
```typescript
{
  slug: "unique-slug",
  title: "Photo Title",
  type: "photo",  // ← Critical
  category: "Sports", // or other category
  year: 2026,
  image: "/portfolio/photo.jpg",
  description: "...",
}
```

---

## Next Steps: Payment Fulfillment

This implementation handles **payment processing** only. For **order fulfillment** (sending downloads), you'll need:

### Option A: Manual Fulfillment
1. Monitor Stripe dashboard for payments
2. Email download links to customers manually
3. Store order metadata in Stripe

### Option B: Automated with Webhook
1. Add Stripe webhook endpoint (`/api/stripe/webhook`)
2. Listen for `checkout.session.completed` events
3. Generate download tokens in Supabase
4. Send confirmation email with download links via Resend

### Option C: Supabase Orders Table
1. Create `orders` table in Supabase:
```sql
CREATE TABLE orders (
  id BIGINT PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
  stripe_session_id TEXT UNIQUE,
  customer_email TEXT,
  photos JSONB,
  total_price INTEGER,
  status TEXT DEFAULT 'pending', -- pending, completed, failed
  created_at TIMESTAMP DEFAULT NOW()
);
```

2. Store order on successful payment
3. Query for download links via API

---

## Testing Locally

### Start Dev Server:
```bash
npm run dev
```

### Test Purchase Flow:
1. Go to: `http://localhost:3000/purchase`
2. Select package (single, 5-pack, 10-pack)
3. Click photos to select (up to limit)
4. Click "Add to Cart"
5. Click "Proceed to Checkout"
6. **Stripe will redirect** (uses test/live keys from .env.local)

### Test with Stripe Test Mode:
If you want to test without real payments:
1. Use `pk_test_...` and `sk_test_...` keys
2. Use Stripe test card: `4242 4242 4242 4242`
3. Any future date, any CVC
4. See: https://stripe.com/docs/testing

---

## Deployment to Vercel

### 1. Push Feature Branch:
```bash
git push origin feature/stripe-photo-payment
```

### 2. Create Pull Request:
- Go to GitHub repo
- Create PR from `feature/stripe-photo-payment` → `main`
- Review changes
- Merge when ready

### 3. Add Environment Variables to Vercel:
```
Vercel Dashboard → wavemedia project → Settings → Environment Variables
```

Add:
```
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_51OLapzIsRHqnDswXL4r7NW9h5Mc4jyvncz6rVDrgHcTonAGbYyhJ9xFR2voVrItrQpps0CoR3cwLG26glqfhCR5c00DbHmVwk7
STRIPE_SECRET_KEY=sk_live_[your_new_rotated_key]
```

### 4. Redeploy:
Vercel automatically redeploys on push to `main`

### 5. Test Production:
```
https://wavemedia-six.vercel.app/purchase
```

---

## Installed Dependencies

```json
{
  "stripe": "^latest",
  "@stripe/stripe-js": "^latest"
}
```

Install with:
```bash
npm install stripe @stripe/stripe-js
```

---

## Files Changed

| File | Status | Purpose |
|------|--------|---------|
| `src/app/purchase/page.tsx` | ✅ Created | Main purchase page |
| `src/app/purchase/success/page.tsx` | ✅ Created | Payment success confirmation |
| `src/app/api/stripe/checkout/route.ts` | ✅ Created | Stripe checkout API endpoint |
| `package.json` | ✅ Modified | Added dependencies |
| `.env.local` | ✅ Modified | Added Stripe keys (local only) |

---

## Security Checklist

- ✅ Secret key (`sk_live_`) stored in `.env.local` (not committed)
- ✅ Secret key added to Vercel dashboard (encrypted)
- ✅ Publishable key safe to expose (`pk_live_`)
- ✅ Stripe handles PCI compliance (hosted checkout)
- ✅ No credit card data stored in app
- ✅ HTTPS required for Stripe checkout

---

## Troubleshooting

### "Stripe publishable key not configured"
- Check `.env.local` has `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
- Check Vercel dashboard has the key
- Redeploy Vercel after adding env vars

### "Failed to create checkout session"
- Check `STRIPE_SECRET_KEY` in Vercel is correct
- Verify Stripe account has live mode enabled
- Check Stripe dashboard for API errors

### Photos not showing on `/purchase`
- Ensure portfolio items in `portfolio.ts` have `type: "photo"`
- Ensure photo items have `image` field pointing to file in `/public/`
- Check browser console for image 404 errors

### "useSearchParams() should be wrapped in Suspense"
- Already fixed in success page (wrapped in Suspense component)
- For other pages, follow same pattern

---

## Next Phase: Order Management

After confirming payments work, consider:
1. **Webhook handler** to auto-send downloads
2. **Admin dashboard** to view orders
3. **Supabase orders table** for persistent storage
4. **Email confirmation** with download links
5. **Download token system** for security

---

## Support

For questions on:
- **Stripe docs:** https://stripe.com/docs
- **Next.js:** https://nextjs.org/docs
- **This feature:** Check STRIPE_PAYMENT_GUIDE.md (this file)

---

**Next branch to create:** `feature/stripe-webhook-fulfillment` (for order automation)
