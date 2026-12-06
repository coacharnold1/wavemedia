import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';

// Hash password with salt
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

// Generate URL-friendly slug from project name
function generateSlug(projectName: string): string {
  return projectName
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special chars
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .slice(0, 50); // Limit length
}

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

    const body = await request.json();
    const { project_name, client_name, event_date, description, password } = body;

    if (!project_name || !password) {
      return NextResponse.json(
        { error: 'Missing required fields: project_name, password' },
        { status: 400 }
      );
    }

    // Generate slug
    const baseSlug = generateSlug(project_name);
    let slug = baseSlug;
    let counter = 1;

    // Ensure slug is unique
    while (true) {
      const existing = await sql`
        SELECT id FROM client_projects WHERE slug = ${slug}
      `;
      if (existing.length === 0) break;
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    // Hash password
    const passwordHash = hashPassword(password);

    // Create project
    const result = await sql`
      INSERT INTO client_projects 
        (id, slug, project_name, client_name, event_date, password_hash, description)
      VALUES 
        (${uuidv4()}, ${slug}, ${project_name}, ${client_name || null}, ${event_date || null}, ${passwordHash}, ${description || null})
      RETURNING *
    `;

    const project = result[0];

    return NextResponse.json({
      success: true,
      project: {
        id: project.id,
        slug: project.slug,
        project_name: project.project_name,
        client_name: project.client_name,
        event_date: project.event_date,
        description: project.description,
        created_at: project.created_at,
      },
    });
  } catch (error) {
    console.error('Create project error:', error);
    return NextResponse.json(
      { error: 'Failed to create project' },
      { status: 500 }
    );
  }
}
