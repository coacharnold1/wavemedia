import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';

export async function GET(request: NextRequest) {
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

    // Get all projects
    const projects = await sql`
      SELECT * FROM client_projects 
      ORDER BY created_at DESC
    `;

    // For each project, get photo count
    const projectsWithPhotos = await Promise.all(
      projects.map(async (project: any) => {
        const photos = await sql`
          SELECT COUNT(*) as count FROM project_photos 
          WHERE project_id = ${project.id}
        `;
        return {
          ...project,
          photo_count: photos[0]?.count || 0,
        };
      })
    );

    return NextResponse.json({
      success: true,
      projects: projectsWithPhotos,
    });
  } catch (error) {
    console.error('List projects error:', error);
    return NextResponse.json(
      { error: 'Failed to list projects' },
      { status: 500 }
    );
  }
}
