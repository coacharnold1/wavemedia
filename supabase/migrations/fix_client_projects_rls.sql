-- Disable RLS on client_projects and project_photos since we're handling auth at API level
ALTER TABLE client_projects DISABLE ROW LEVEL SECURITY;
ALTER TABLE project_photos DISABLE ROW LEVEL SECURITY;
