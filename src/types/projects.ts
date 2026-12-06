export interface ClientProject {
  id: string;
  slug: string;
  project_name: string;
  client_name?: string;
  event_date?: string;
  description?: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface ProjectPhoto {
  id: string;
  project_id: string;
  photo_url: string;
  storage_path: string;
  title?: string;
  description?: string;
  display_order: number;
  uploaded_at: string;
}

export interface CreateProjectRequest {
  project_name: string;
  client_name?: string;
  event_date?: string;
  description?: string;
  password: string; // Will be hashed server-side
}

export interface UpdateProjectRequest {
  project_name?: string;
  client_name?: string;
  event_date?: string;
  description?: string;
  is_active?: boolean;
}
