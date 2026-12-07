import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params;

    if (!projectId) {
      return NextResponse.json(
        { error: 'Project ID is required' },
        { status: 400 }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    // Fetch photos for the project
    const { data, error } = await supabase
      .from('project_photos')
      .select('*')
      .eq('project_id', projectId)
      .order('display_order', { ascending: true });

    if (error) {
      console.error('Database error:', error);
      return NextResponse.json(
        { error: `Failed to fetch photos: ${error.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ photos: data || [] });
  } catch (error) {
    console.error('Error fetching photos:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to fetch photos: ${errorMessage}` },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params;
    const { photoId, adminPassword, storagePath, watermarkedPath } = await request.json();

    if (!photoId || !adminPassword || !storagePath) {
      return NextResponse.json(
        { error: 'Missing required fields' },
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

    const supabase = createClient(
      process.env.SUPABASE_URL || '',
      process.env.SUPABASE_SERVICE_ROLE_KEY || ''
    );

    // Delete both original and watermarked files from storage
    const pathsToDelete = [storagePath];
    if (watermarkedPath) {
      pathsToDelete.push(watermarkedPath);
    }

    console.log('Deleting storage files:', pathsToDelete);

    const { error: storageError } = await supabase.storage
      .from('wavemedianj')
      .remove(pathsToDelete);

    if (storageError) {
      console.error('Storage deletion error:', storageError);
      // Continue anyway - try to delete from DB
    }

    // Delete from database
    const { error: dbError } = await supabase
      .from('project_photos')
      .delete()
      .eq('id', photoId)
      .eq('project_id', projectId);

    if (dbError) {
      console.error('Database deletion error:', dbError);
      return NextResponse.json(
        { error: `Failed to delete photo: ${dbError.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting photo:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Failed to delete photo: ${errorMessage}` },
      { status: 500 }
    );
  }
}
