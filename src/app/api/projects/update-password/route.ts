import { NextRequest, NextResponse } from 'next/server';
import sql from '@/lib/db';
import crypto from 'crypto';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(32).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { projectId, newPassword, adminPassword } = body;

    if (!projectId || !newPassword || !adminPassword) {
      return NextResponse.json(
        { error: 'Missing required fields: projectId, newPassword, adminPassword' },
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

    // Hash new password
    const passwordHash = hashPassword(newPassword);

    // Update project password
    const result = await sql`
      UPDATE client_projects 
      SET password_hash = ${passwordHash}
      WHERE id = ${projectId}
      RETURNING id, slug, project_name, password_hash
    `;

    if (result.length === 0) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Password updated for ${result[0].project_name}`,
      project: result[0],
    });
  } catch (error) {
    console.error('Update password error:', error);
    return NextResponse.json(
      { error: 'Failed to update password' },
      { status: 500 }
    );
  }
}
