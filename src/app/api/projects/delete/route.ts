import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export async function DELETE(request: NextRequest) {
  try {
    const { projectId, adminPassword } = await request.json();

    if (!projectId || !adminPassword) {
      return NextResponse.json(
        { error: 'Missing required fields: projectId, adminPassword' },
        { status: 400 }
      );
    }

    // Verify admin password
    if (adminPassword !== process.env.ADMIN_PASSWORD) {
      return NextResponse.json(
        { error: 'Invalid admin password' },
        { status: 401 }
      );
    }

    // Debug: check if env vars are set
    if (!supabaseUrl) {
      console.error('SUPABASE_URL is not set');
      return NextResponse.json(
        { error: 'Server configuration error: SUPABASE_URL not set' },
        { status: 500 }
      );
    }
    if (!supabaseServiceRoleKey) {
      console.error('SUPABASE_SERVICE_ROLE_KEY is not set');
      return NextResponse.json(
        { error: 'Server configuration error: SUPABASE_SERVICE_ROLE_KEY not set' },
        { status: 500 }
      );
    }

    console.log('Using service role key - first 20 chars:', supabaseServiceRoleKey.substring(0, 20));
    console.log('Supabase URL:', supabaseUrl);

    // Use service role key for admin operations (bypasses RLS)
    const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

    // Get all photos for this project first
    const { data: photos, error: photoFetchError } = await supabase
      .from('project_photos')
      .select('storage_path, watermarked_path')
      .eq('project_id', projectId);

    if (photoFetchError) {
      console.error('Error fetching photos:', photoFetchError);
      // Continue anyway - try to delete the project
    }

    // Delete all photos from storage
    if (photos && photos.length > 0) {
      const storagePaths: string[] = [];
      photos.forEach((p) => {
        if (p.storage_path) storagePaths.push(p.storage_path);
        if (p.watermarked_path) storagePaths.push(p.watermarked_path);
      });

      if (storagePaths.length > 0) {
        console.log('Deleting storage paths:', storagePaths);
        const { error: storageError } = await supabase.storage
          .from('wavemedianj')
          .remove(storagePaths);

        if (storageError) {
          console.error('Error deleting photos from storage:', storageError);
          // Continue anyway - try to delete from DB
        }
      }
    }

    // Delete all photo records from database
    const { error: photoDeleteError } = await supabase
      .from('project_photos')
      .delete()
      .eq('project_id', projectId);

    if (photoDeleteError) {
      console.error('Error deleting photos from database:', photoDeleteError);
      // Continue anyway - try to delete the project
    }

    // Delete the project
    const { error: projectDeleteError } = await supabase
      .from('client_projects')
      .delete()
      .eq('id', projectId);

    if (projectDeleteError) {
      console.error('Project deletion error:', projectDeleteError);
      return NextResponse.json(
        { error: `Failed to delete project: ${projectDeleteError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to delete project: ${errorMessage}` },
      { status: 500 }
    );
  }
}
