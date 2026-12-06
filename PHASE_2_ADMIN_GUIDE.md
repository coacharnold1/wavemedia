# WAVE Media Phase 2 Implementation Guide

## ✅ Completed

### Foundation
- [x] Database schema created (client_projects, project_photos tables)
- [x] Password-protected project gallery pages (`/projects/[slug]`)
- [x] Project creation API (`/api/projects/create`)
- [x] Project password verification (`/api/projects/verify`)
- [x] Project listing API (`/api/projects/list` - admin only)
- [x] Photo upload API (`/api/projects/upload`)
- [x] Project-specific purchase pages (`/projects/[slug]/purchase`)
- [x] UX improvements (sticky cart summary, floating add-to-cart buttons)

---

## 🚀 Next Steps: Admin Interface

The admin section needs to be expanded to manage client projects. Currently at `/admin`, we need to add:

### 1. Projects Tab in Admin Panel

**Location**: `src/app/admin/client.tsx`

Add a new tab to switch between:
- **Portfolio** (existing) - manage videos/photos
- **Projects** (new) - manage client projects

### 2. Projects Management Interface

**Features needed:**
- Create new project (form with: name, client name, event date, password, description)
- List all projects with photo counts
- View project details (password, slug, link to share with client)
- Delete project
- Activate/deactivate project
- Get shareable link to send to clients

**Form Fields:**
```
- Project Name (required) → generates slug automatically
- Client Name (optional)
- Event Date (optional, date picker)
- Password (required) → used for gallery access
- Description (optional)
```

### 3. Photo Management for Projects

**Features needed:**
- Browse all photos in a project
- Reorder photos (drag/drop or up/down arrows)
- Upload new photos (URL input or Supabase storage integration)
- Delete photos from project
- Edit photo metadata (title, description)

---

## 📸 Supabase Storage Integration (Optional but Recommended)

If you want to upload photos via the admin panel instead of just URL links:

### Setup:
1. Go to Supabase Dashboard → Storage
2. Create a new bucket called `project-photos`
3. Make it public (or restrict with RLS policies)
4. Add upload endpoint: `src/app/api/projects/upload-file/route.ts`

### Implementation:
```typescript
// Accepts FormData with file + metadata
// Uploads to Supabase storage
// Returns public URL
// Saves to database via /api/projects/upload
```

---

## 🔧 Testing the System

### Test Flow:
1. **Create Project** (via admin):
   ```
   POST /api/projects/create
   Headers: Authorization: Bearer [ADMIN_PASSWORD]
   Body: {
     project_name: "Wedding - John & Jane",
     client_name: "John & Jane",
     event_date: "2025-06-15",
     password: "clientpassword123",
     description: "Your wedding photos"
   }
   ```
   Returns: `{ success: true, project: {...} }`

2. **Add Photos** (via admin):
   ```
   POST /api/projects/upload
   Headers: Authorization: Bearer [ADMIN_PASSWORD]
   Body: FormData with:
     - projectId: [from step 1]
     - photoUrl: "https://example.com/photo.jpg"
     - title: "First Dance"
     - displayOrder: 1
   ```

3. **Access Gallery** (client):
   - Visit: `https://wavemedia.vercel.app/projects/wedding-john-jane`
   - Enter password: `clientpassword123`
   - See all photos in a gallery

4. **Purchase Photos** (client):
   - Click "Download Photos"
   - Select photos and package
   - Add to cart
   - Checkout with Stripe (once keys are set)

---

## 📋 Remaining Admin Tasks

### Priority 1: Create Projects Tab
- [ ] Add "Projects" tab to admin panel UI
- [ ] Create form to add new projects
- [ ] List existing projects with edit/delete options
- [ ] Display shareable link for each project

### Priority 2: Photo Management
- [ ] Add photo gallery view for each project
- [ ] Reorder photos (simple numbering system)
- [ ] Upload photos (URL input)
- [ ] Delete photos
- [ ] Edit photo metadata

### Priority 3: Polish
- [ ] Add project status (active/inactive toggle)
- [ ] Show preview of project gallery
- [ ] Copy link to clipboard button
- [ ] Bulk photo upload
- [ ] Photo drag-and-drop reordering

---

## 🔐 Security Notes

✅ **Already Implemented:**
- Password hashing with salt (PBKDF2)
- Admin auth via ADMIN_PASSWORD environment variable
- RLS policies in Supabase
- Slug generation to avoid collisions

⚠️ **For Production:**
- Consider rate limiting on password verification
- Add audit logging for admin actions
- Implement email notifications when clients access projects
- Add expiration dates for projects
- Set up backup of project data

---

## 📱 User Journeys

### For Business (Admin):
1. Create project after event
2. Upload all photos
3. Set password
4. Send shareable link to client
5. Client enters password and browses gallery
6. Client purchases photos
7. Admin receives payment

### For Client:
1. Receive link: `https://wavemedia.vercel.app/projects/[slug]`
2. Enter password
3. Browse all photos in gallery
4. Click "Download Photos"
5. Select photos and package ($5, $20, $35)
6. Checkout with Stripe
7. Download photos (future implementation)

---

## 🎨 UI Components to Build

1. **Project Form Component**
   - Text inputs for name, client, description
   - Date picker for event date
   - Password input (with show/hide)
   - Submit button

2. **Project List Component**
   - Table with columns: Name, Client, Photos, Status, Actions
   - Edit/Delete buttons
   - Copy link button
   - Create project button

3. **Photo Gallery Component**
   - Grid of photos
   - Drag to reorder (optional)
   - Edit button on hover
   - Delete button
   - Upload new photo button

---

## 💡 Tips

- **Admin Password**: Use `echo $ADMIN_PASSWORD` to verify it's set
- **Testing API**: Use curl or Postman to test endpoints
  ```bash
  curl -X POST http://localhost:3000/api/projects/create \
    -H "Authorization: Bearer YOUR_ADMIN_PASSWORD" \
    -H "Content-Type: application/json" \
    -d '{"project_name":"Test","password":"pass123"}'
  ```
- **Database**: Check Supabase dashboard to verify data is saved
- **Shared Link**: Format is `https://wavemedia.vercel.app/projects/[slug]`

---

## 📝 Notes for Future

- **Phase 3**: Download functionality (email photos as ZIP)
- **Phase 4**: Client portal with multiple projects
- **Phase 5**: Automatic watermarking of preview photos
- **Phase 6**: Analytics (track which photos clients view/purchase)
