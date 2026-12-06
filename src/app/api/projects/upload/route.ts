import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';

export async function POST(request: NextRequest) {
  try {
    // Verify admin password
    const authHeader = request.headers.get('authorization');
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!authHeader?.startsWith('Bearer ') || authHeader.slice(7) !== adminPassword) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const projectId = formData.get('projectId') as string;
    const photoUrl = formData.get('photoUrl') as string;
    const title = formData.get('title') as string;
    const description = formData.get('description') as string;
    const displayOrder = parseInt(formData.get('displayOrder') as string) || 0;

    if (!projectId || !photoUrl) {
      return NextResponse.json(
        { error: 'Missing required fields: projectId, photoUrl' },
        { status: 400 }
      );
    }

    // Verify project exists
    const projects = await sql`
      SELECT id FROM client_projects WHERE id = ${projectId}
    `;

    if (projects.length === 0) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    // Add photo to project
    const result = await sql`
      INSERT INTO project_photos 
        (id, project_id, photo_url, storage_path, title, description, display_order)
      VALUES 
        (${uuidv4()}, ${projectId}, ${photoUrl}, ${photoUrl}, ${title || null}, ${description || null}, ${displayOrder})
      RETURNING *
    `;

    return NextResponse.json({
      success: true,
      photo: result[0],
    });
  } catch (error) {
    console.error('Upload photo error:', error);
    return NextResponse.json(
      { error: 'Failed to upload photo' },
      { status: 500 }
    );
  }
}
