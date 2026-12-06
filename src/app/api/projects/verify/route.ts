import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import crypto from 'crypto';

function verifyPassword(password: string, hash: string): boolean {
  const parts = hash.split(':');
  if (parts.length !== 2) return false;
  
  const salt = parts[0];
  const storedHash = parts[1];
  if (!salt || !storedHash) return false;
  
  const computedHash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha256').toString('hex');
  return computedHash === storedHash;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { slug, password } = body;

    if (!slug || !password) {
      return NextResponse.json(
        { error: 'Missing slug or password' },
        { status: 400 }
      );
    }

    // Get project
    const projects = await sql`
      SELECT * FROM client_projects 
      WHERE slug = ${slug} AND is_active = true
    `;

    if (projects.length === 0) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    const project = projects[0];

    // Verify password
    if (!verifyPassword(password, project.password_hash)) {
      return NextResponse.json(
        { error: 'Invalid password' },
        { status: 401 }
      );
    }

    // Get photos for this project
    const photos = await sql`
      SELECT * FROM project_photos 
      WHERE project_id = ${project.id}
      ORDER BY display_order ASC, uploaded_at DESC
    `;

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        slug: project.slug,
        project_name: project.project_name,
        client_name: project.client_name,
        event_date: project.event_date,
        description: project.description,
      },
      photos,
    });
  } catch (error) {
    console.error('Verify password error:', error);
    return NextResponse.json(
      { error: 'Failed to verify password' },
      { status: 500 }
    );
  }
}
