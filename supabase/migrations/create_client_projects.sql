-- Create client_projects table for Phase 2 (password-protected galleries)
CREATE TABLE client_projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  project_name TEXT NOT NULL,
  client_name TEXT,
  event_date DATE,
  password_hash TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT now(),
  updated_at TIMESTAMP DEFAULT now(),
  is_active BOOLEAN DEFAULT true
);

-- Create project_photos table to store photos for each project
CREATE TABLE project_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES client_projects(id) ON DELETE CASCADE,
  photo_url TEXT NOT NULL,
  storage_path TEXT,
  title TEXT,
  description TEXT,
  display_order INTEGER DEFAULT 0,
  uploaded_at TIMESTAMP DEFAULT now(),
  CONSTRAINT unique_photo_per_project UNIQUE(project_id, storage_path)
);

-- Create indexes for better query performance
CREATE INDEX idx_client_projects_slug ON client_projects(slug);
CREATE INDEX idx_client_projects_active ON client_projects(is_active);
CREATE INDEX idx_project_photos_project_id ON project_photos(project_id);
CREATE INDEX idx_project_photos_order ON project_photos(project_id, display_order);

-- Enable RLS (Row Level Security) for security
ALTER TABLE client_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_photos ENABLE ROW LEVEL SECURITY;

-- Policy: Allow public read access to active projects (for gallery display)
CREATE POLICY "Allow public read of active projects" ON client_projects
  FOR SELECT USING (is_active = true);

-- Policy: Allow admin to manage projects (via admin password)
CREATE POLICY "Allow admin to manage projects" ON client_projects
  FOR ALL USING (true); -- We'll handle auth at the API level

-- Policy: Allow public to read photos from active projects
CREATE POLICY "Allow public read of active project photos" ON project_photos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM client_projects 
      WHERE client_projects.id = project_photos.project_id 
      AND client_projects.is_active = true
    )
  );

-- Policy: Allow admin to manage photos
CREATE POLICY "Allow admin to manage photos" ON project_photos
  FOR ALL USING (true); -- We'll handle auth at the API level
