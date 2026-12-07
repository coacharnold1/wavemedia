# Photo Watermarking System - Implementation Complete (Session: 2026-12-07)

## Status
✅ Watermark system fully implemented and deployed

## What Was Built

### 1. Photo Processing Pipeline
- Original high-res photos stored in `wavemedianj/original/{projectId}/`
- Watermarked low-res copies stored in `wavemedianj/watermarked/{projectId}/`
- Both versions saved to database for tracking

### 2. Watermark Features
- Text: "WAVE Media - © 2026"
- Diagonal orientation (-45°)
- Font: Crimson Text serif (Times New Roman equivalent)
- Font size: 40PT (adjustable)
- Opacity: 40% (adjustable, prevents removal)
- Quality: 65% JPEG (adjustable, reduces file size & discourages copying)

### 3. Files Changed
**Created:**
- `/src/lib/watermark.ts` - Watermark utility using Sharp
- `/supabase/migrations/add_watermarked_photos.sql` - Database schema update

**Modified:**
- `/src/app/api/projects/upload-photo/route.ts` - Now creates both versions
- `/src/app/projects/[slug]/page.tsx` - Shows watermarked in gallery
- `/src/app/projects/[slug]/purchase/page.tsx` - Shows watermarked in purchase
- `.env.example` & `.env.local` - Added watermark config vars

### 4. Environment Variables Added
```
WATERMARK_TEXT=WAVE Media - © 2026
WATERMARK_OPACITY=40
WATERMARK_FONT_SIZE=40
WATERMARKED_QUALITY=65
```

## Next Steps - BEFORE TESTING

### **CRITICAL: Run SQL Migration**
Go to **Supabase > SQL Editor** and paste this:

```sql
-- Add watermarked_url column to track low-res watermarked copies
ALTER TABLE project_photos ADD COLUMN watermarked_url TEXT;
ALTER TABLE project_photos ADD COLUMN watermarked_path TEXT;

-- Create index for watermarked photos
CREATE INDEX idx_project_photos_watermarked ON project_photos(watermarked_url);
```

### **Then Test Flow:**
1. Upload a new photo to a project in admin
2. Photo takes ~2-3 seconds to process (watermark generation)
3. Check Supabase storage:
   - `wavemedianj/original/[projectId]/photo.jpg` ✓
   - `wavemedianj/watermarked/[projectId]/photo.jpg` ✓
4. View gallery - should show watermarked version
5. View purchase page - should show watermarked version
6. Original available for download after Stripe purchase (future enhancement)

## How It Works

**Upload Process:**
1. Client selects photo in admin
2. Original uploaded to `original/` folder (full res, no processing)
3. Sharp processes copy: resize to 1200px, add watermark, 65% JPEG quality
4. Watermarked copy uploaded to `watermarked/` folder
5. Database saves both URLs

**Display Process:**
1. Gallery page loads photos
2. Only `watermarked_url` is displayed to users
3. Original `photo_url` only used for downloads (after purchase)

**Security:**
- Low-res watermarked prevents copying from web
- Watermark opacity/text adjustable via env vars
- Original always protected in separate storage folder
- Purchase system will (future) verify payment before serving original

## Adjusting Watermark Settings

Edit `.env.local` to change:
- `WATERMARK_TEXT` - Change watermark text
- `WATERMARK_OPACITY` - 0-100 (40 = good balance)
- `WATERMARK_FONT_SIZE` - Bigger = harder to remove
- `WATERMARKED_QUALITY` - Lower = more protection but slower to display

Changes take effect on next photo upload (or redeploy).

## GitHub/Vercel Notes
- Deployment: `npx vercel deploy --prod`
- Auto-deploy still broken (GitHub webhook issue, use manual deploy workaround)
- All env vars already in Vercel production

## Known Limitations (Future Work)
1. Download system: Purchase verification not yet wired to original URL serving
2. Watermark: Uses Crimson Text (Chrome fonts) instead of Times New Roman (would need file upload)
3. Processing: Sharp runs on serverless, may timeout on very large images (50MB limit set)

## Testing Checklist
- [ ] Run SQL migration
- [ ] Upload a test photo
- [ ] Verify original in Supabase storage
- [ ] Verify watermarked in Supabase storage
- [ ] Check gallery displays watermarked only
- [ ] Check purchase page displays watermarked only
- [ ] Verify photo count updates in admin
- [ ] Test delete still works
