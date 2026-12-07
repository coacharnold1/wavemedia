# WAVE Media Project - Current Status & Implementation Guide

**Last Updated:** 2026-12-07 15:16 UTC  
**Repository:** https://github.com/coacharnold1/wavemedia  
**Live Site:** https://www.wavemedianj.com  
**Admin Panel:** https://www.wavemedianj.com/admin

---

## 🎯 Project Overview

**WAVE Media** is a cinematography/photography business website with:
- Client project galleries (password-protected)
- Photo download/purchase system (Stripe)
- Admin dashboard for managing projects & photos
- Photo protection via watermarking system

**Tech Stack:** Next.js 16.4.6, TypeScript, Tailwind CSS, Supabase, Stripe, Sharp (image processing)

---

## ✅ Completed Features (This Session)

### 1. Photo Upload/Delete System ✅
- Admin can upload photos to projects
- Admin can delete photos individually
- Admin can delete entire projects
- Database tracks photo metadata (title, description, order)
- Supabase storage organized by project

**Status:** Working  
**Deployment:** Live  

### 2. Admin Photo Count Auto-Refresh ✅
- After uploading a photo, project list updates immediately with new count
- After deleting a photo, project list updates immediately with new count
- No page reload needed

**Status:** Working  
**Deployment:** Live  

### 3. User Gallery & Purchase Flow ✅
- Client enters password to unlock gallery
- Sees all project photos in grid with lightbox modal
- Click "Download Photos" → redirected to purchase page
- Purchase page auto-loads photos (via session storage)
- Can select photos, choose package (single/5/10), add to cart
- Checkout via Stripe

**Status:** Working  
**Deployment:** Live  

### 4. Photo Watermarking System ✅
**What It Does:**
- When photo uploaded → creates 2 versions
  - **Original:** High-res, no watermark (stored in `wavemedianj/original/`)
  - **Watermarked:** Low-res (1200px), watermarked copy (stored in `wavemedianj/watermarked/`)

**Watermark Specs:**
- Text: "WAVE Media - © 2026"
- Font: Crimson Text serif (40PT)
- Opacity: 40% (prevents easy removal)
- Quality: 65% JPEG (reduces file size, discourages copying)
- Orientation: Diagonal (-45°)

**Where Displayed:**
- Gallery page: Shows watermarked version only
- Purchase page: Shows watermarked version only
- Downloads (future): Will serve original after Stripe payment verified

**Status:** Code complete, need SQL migration  
**Deployment:** Uploaded (pending migration)  

---

## 🚨 CRITICAL: Pending Action Items

### **MUST DO NOW** - Run SQL Migration
Go to **Supabase Console > SQL Editor** and run:

```sql
-- Add watermarked_url column to track low-res watermarked copies
ALTER TABLE project_photos ADD COLUMN watermarked_url TEXT;
ALTER TABLE project_photos ADD COLUMN watermarked_path TEXT;

-- Create index for watermarked photos
CREATE INDEX idx_project_photos_watermarked ON project_photos(watermarked_url);
```

**Why:** New photos won't have watermarked versions saved without this.

**Once Done:** Test by uploading a new photo to a project in admin.

---

## 📋 Known Issues & Workarounds

### 1. GitHub Auto-Deploy Broken ⚠️
**Problem:** Vercel webhook not firing when you push to GitHub (team transfer issue)  
**Workaround:** Manual deploy command
```bash
npx vercel deploy --prod
```
**Status:** Needs Vercel/GitHub reconfiguration (low priority)

---

## 🔧 Configuration & Environment Variables

### Current `.env.local` Settings

**Watermark Settings (adjustable):**
```
WATERMARK_TEXT=WAVE Media - © 2026
WATERMARK_OPACITY=40           # 0-100 (40 = good balance)
WATERMARK_FONT_SIZE=40         # Points (30-50 recommended)
WATERMARKED_QUALITY=65         # 1-100 (65 = good balance)
```

**Other Settings:**
```
ADMIN_PASSWORD=[SENSITIVE]
SUPABASE_URL=https://pfdflzjycnzkelrqalus.supabase.co
SUPABASE_ANON_KEY=[SENSITIVE]
SUPABASE_SERVICE_ROLE_KEY=[SENSITIVE]
NEXT_PUBLIC_SUPABASE_URL=https://pfdflzjycnzkelrqalus.supabase.co
STRIPE_SECRET_KEY=[SENSITIVE]
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_live_...
```

### How to Adjust Watermark
1. Edit `.env.local` (locally)
2. Change watermark values
3. Test locally: `npm run dev`
4. Deploy: `npx vercel deploy --prod`
5. New photos will use new watermark settings

---

## 📁 Key File Structure

```
/src/
  /app/
    /admin/
      /page.tsx                    → Admin dashboard
      /projects-tab.tsx            → Manage projects & photos
    /projects/
      /[slug]/
        /page.tsx                  → Client gallery (view photos)
        /purchase/page.tsx         → Purchase page (select & buy photos)
    /api/
      /projects/
        /create/route.ts           → Create new project
        /delete/route.ts           → Delete project + all photos
        /list/route.ts             → List all projects
        /photos/[projectId]/route.ts → Get/delete photos
        /upload-photo/route.ts     → Upload photo (creates both versions)
        /verify/route.ts           → Verify password before showing photos
      /stripe/
        /checkout/route.ts         → Stripe checkout session
  /lib/
    /watermark.ts                  → Watermark utility (Sharp)
    /constants.ts                  → Site config
    /portfolio.ts                  → Portfolio items
    /knowledge.ts                  → AI/chatbot facts
    /email.ts                      → Email delivery (Resend)

/supabase/
  /migrations/
    /create_client_projects.sql    → Tables: client_projects, project_photos
    /fix_client_projects_rls.sql   → RLS policies
    /add_watermarked_photos.sql    → NEW: Add watermark columns

/public/
  /portfolio/                      → Portfolio images
  /brand/                          → Brand assets

.env.example                       → Template (commit this)
.env.local                         → Secrets (never commit)
```

---

## 🔐 Database Schema

### `client_projects` Table
```
id (UUID)                     → Project ID
slug (TEXT, UNIQUE)          → URL-friendly name
project_name (TEXT)          → Display name
client_name (TEXT)           → Client name
event_date (DATE)            → Event date
description (TEXT)           → Project description
password (TEXT)              → Gallery password (hashed)
is_active (BOOLEAN)          → Show in gallery?
photo_count (computed)       → COUNT(photos)
created_at (TIMESTAMP)
```

### `project_photos` Table
```
id (UUID)                     → Photo ID
project_id (UUID FK)         → Reference to project
photo_url (TEXT)             → Original high-res URL
storage_path (TEXT)          → Original storage path
watermarked_url (TEXT)       → LOW-RES WATERMARKED URL ⭐
watermarked_path (TEXT)      → Watermarked storage path
title (TEXT)                 → Photo title
description (TEXT)           → Photo description
display_order (INTEGER)      → Sort order in gallery
uploaded_at (TIMESTAMP)
```

---

## 🧪 Testing Checklist

### After SQL Migration:
- [ ] Admin: Upload a new photo
- [ ] Check Supabase storage for `/original/` folder
- [ ] Check Supabase storage for `/watermarked/` folder
- [ ] Gallery: View project, see watermarked photos
- [ ] Gallery: Lightbox modal shows watermarked version
- [ ] Purchase: Navigate to purchase page, see watermarked photos
- [ ] Admin: Delete photo, project count decreases
- [ ] Admin: Delete project, all photos gone

---

## 🚀 Deployment Workflow

### Local Development
```bash
npm run dev                    # Start dev server (http://localhost:3000)
npm run build                  # Build for production
npm run lint                   # Check code style
npx tsc --noEmit              # Check TypeScript
```

### Deploy to Vercel
```bash
npx vercel deploy --prod      # Deploy to production
# Output shows URL: https://www.wavemedianj.com
```

### Environment Variables in Vercel
1. Go to Vercel dashboard
2. Project Settings > Environment Variables
3. All keys from `.env.local` should be there
4. For watermark changes: edit in Vercel env vars, redeploy

---

## 📊 Current Deployment Status

**Production URL:** https://www.wavemedianj.com  
**Latest Deployment:** dpl_DsRJL5WViHXPaNuBq27bwhXbYNSX (2026-12-07 15:11)  
**Status:** ✅ All code deployed, awaiting SQL migration  

**What's Live:**
- ✅ Upload/delete photos
- ✅ Admin dashboard
- ✅ Gallery & purchase pages
- ✅ Photo count updates
- ⏳ Watermarking (code live, need DB migration)

---

## 🎓 How to Use Each Feature

### For Admin (Managing Projects)

**Create Project:**
1. Go to https://www.wavemedianj.com/admin
2. Click "Create New Project"
3. Enter: project name, client name, event date, description
4. Set admin password
5. Click "Create"

**Upload Photos:**
1. Find project in list
2. Click "Manage Photos"
3. Click "Choose File" or drag photo
4. Photo processes (~2-3 seconds)
5. Photo count updates automatically
6. Original + watermarked copies saved

**Delete Photos:**
1. Find project, click "Manage Photos"
2. Hover over photo
3. Click delete icon
4. Confirm
5. Photo count updates automatically

**Delete Project:**
1. Find project
2. Click delete button
3. Confirm (all photos deleted too)

### For Clients (Viewing/Buying)

**View Gallery:**
1. Navigate to project gallery URL (e.g., `/projects/wedding-2026`)
2. Enter password
3. See all photos (watermarked versions)
4. Click photo to open lightbox

**Purchase Photos:**
1. Click "Download Photos" button
2. Choose package (single/5/10)
3. Click photos to select
4. Click "Add to Cart"
5. Review cart
6. Click "Proceed to Checkout"
7. Pay via Stripe
8. Access download links after payment ⭐ (future)

---

## 🔄 Watermark Processing Flow

```
1. Admin uploads photo.jpg
                ↓
2. Original uploaded to storage/original/{projectId}/photo.jpg
   - Full resolution, no changes
                ↓
3. Sharp processes copy:
   - Resize to 1200px max width
   - Add watermark (diagonal text, 40% opacity)
   - Compress to 65% JPEG quality
                ↓
4. Watermarked uploaded to storage/watermarked/{projectId}/photo.jpg
                ↓
5. Database records:
   - photo_url → original storage URL
   - watermarked_url → low-res watermarked URL
                ↓
6. Gallery displays watermarked_url (users see protected version)
   
7. After purchase (future): serve photo_url (original)
```

---

## 📝 Recent Changes Summary

### Today (2026-12-07)

**Fixed:**
- Photo upload permissions (changed from anon to service_role key)
- Admin photo count not updating after upload/delete

**Added:**
- Photo watermarking system (Sharp)
- Watermark settings via environment variables
- Watermarked_url & watermarked_path columns (migration pending)
- Gallery & purchase pages show watermarked versions

**Files Changed:**
- `src/app/api/projects/upload-photo/route.ts`
- `src/app/projects/[slug]/page.tsx`
- `src/app/projects/[slug]/purchase/page.tsx`
- `src/app/admin/projects-tab.tsx`
- `src/lib/watermark.ts` (new)
- `.env.local` (added watermark vars)
- `.env.example` (documented watermark vars)

---

## 🎯 Next Steps (Future Sessions)

### Phase 2 (In Progress)
- [x] Photo upload system
- [x] Photo delete system
- [x] Admin dashboard
- [x] Gallery & purchase pages
- [x] Watermarking system
- [ ] **SQL migration** (blocked, waiting)
- [ ] Download links after Stripe payment
- [ ] Email delivery of download links

### Phase 3
- Portfolio content (cinematography/photography pages)
- SEO optimization
- Performance optimization

### Phase 4
- HoneyBook integration (bookings)
- Advanced analytics
- Admin reports

---

## 🆘 Troubleshooting

**Q: Photos uploading but no watermark showing?**  
A: Run the SQL migration first! Watermarked_url column doesn't exist yet.

**Q: Can't upload photos, permission error?**  
A: Make sure SUPABASE_SERVICE_ROLE_KEY is in Vercel environment variables.

**Q: Admin photo count not updating?**  
A: Refresh the page. Auto-refresh is on the roadmap.

**Q: Deploy not working?**  
A: Use `npx vercel deploy --prod` (GitHub auto-deploy is broken, known issue).

---

## 📞 Contact & References

**Admin Password:** Stored in .env.local (ADMIN_PASSWORD)  
**Stripe Keys:** Live keys set in Vercel environment  
**Supabase Project:** pfdflzjycnzkelrqalus  
**Domain:** wavemedianj.com (via Vercel)

---

## 📋 Session Notes

**Session 2026-12-07:**
- Fixed photo upload permissions
- Fixed admin photo count auto-refresh  
- Implemented watermarking system
- Ready for SQL migration
- Deployed to production (pending migration)

**Previous sessions:** See SESSION_SUMMARY.md

---

**Next action:** Run SQL migration in Supabase, then test watermarking! 🎬
