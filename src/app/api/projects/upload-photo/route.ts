import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { addWatermarkToImage, getWatermarkOptions } from '@/lib/watermark';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('projectId') as string;
    const adminPassword = formData.get('adminPassword') as string;

    if (!file || !projectId || !adminPassword) {
      return NextResponse.json(
        { error: 'Missing required fields: file, projectId, adminPassword' },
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

    // Initialize Supabase client with service role for upload permissions
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Validate file is an image
    if (!file.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'File must be an image' },
        { status: 400 }
      );
    }

    // Validate file size (max 50MB for original)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size must be less than 50MB' },
        { status: 400 }
      );
    }

    // Generate unique filename
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const fileName = `${timestamp}-${random}.${extension}`;

    // Convert file to buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Upload original to storage
    const originalPath = `original/${projectId}/${fileName}`;
    const { error: uploadError } = await supabase.storage
      .from('wavemedianj')
      .upload(originalPath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error('Supabase original upload error:', uploadError);
      return NextResponse.json(
        { error: `Upload failed: ${uploadError.message}` },
        { status: 500 }
      );
    }

    // Get public URL for original
    const { data: originalPublicData } = supabase.storage
      .from('wavemedianj')
      .getPublicUrl(originalPath);

    // Create watermarked low-res version
    let watermarkedUrl = '';
    let watermarkedPath = '';
    
    try {
      console.log('Starting watermark process...');
      const watermarkOptions = getWatermarkOptions();
      console.log('Watermark options:', watermarkOptions);
      
      const watermarkedBuffer = await addWatermarkToImage(buffer, watermarkOptions);
      console.log('Watermarked buffer created, size:', watermarkedBuffer.length, 'bytes');
      console.log('Original buffer size:', buffer.length, 'bytes');
      
      if (watermarkedBuffer.length === buffer.length) {
        console.warn('WARNING: Watermarked buffer same size as original - watermark may have failed silently');
      }

      watermarkedPath = `watermarked/${projectId}/${fileName}`;
      console.log('Uploading to path:', watermarkedPath);
      
      const { error: watermarkUploadError } = await supabase.storage
        .from('wavemedianj')
        .upload(watermarkedPath, watermarkedBuffer, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (watermarkUploadError) {
        console.error('Watermark upload error:', watermarkUploadError);
        // Don't fail - we can still use original as fallback
      } else {
        console.log('Getting public URL for path:', watermarkedPath);
        const { data: watermarkedPublicData } = supabase.storage
          .from('wavemedianj')
          .getPublicUrl(watermarkedPath);
        console.log('getPublicUrl returned:', watermarkedPublicData);
        watermarkedUrl = watermarkedPublicData?.publicUrl || '';
        console.log('Final watermarkedUrl:', watermarkedUrl);
        if (!watermarkedUrl) {
          console.error('ERROR: watermarkedUrl is empty!');
        }
      }
    } catch (watermarkError) {
      console.error('Watermark processing error:', watermarkError);
      // Don't fail - use original as fallback
    }

    // Insert photo record into database
    console.log('Inserting photo record:', {
      watermarked_url: watermarkedUrl || 'EMPTY - USING FALLBACK',
      watermarked_path: watermarkedPath,
      has_watermark: !!watermarkedUrl,
    });

    const { data: photoData, error: dbError } = await supabase
      .from('project_photos')
      .insert({
        project_id: projectId,
        photo_url: originalPublicData.publicUrl,
        storage_path: originalPath,
        watermarked_url: watermarkedUrl || originalPublicData.publicUrl,
        watermarked_path: watermarkedPath,
        title: file.name.split('.')[0],
        display_order: 0,
      })
      .select()
      .single();

    if (dbError) {
      console.error('Database insert error:', dbError);
      return NextResponse.json(
        { error: `Failed to save photo metadata: ${dbError.message}` },
        { status: 500 }
      );
    }

    console.log('Photo inserted successfully, ID:', photoData.id);

    return NextResponse.json({
      success: true,
      photo: photoData,
      originalUrl: originalPublicData.publicUrl,
      watermarkedUrl: watermarkedUrl || originalPublicData.publicUrl,
    });
  } catch (error) {
    console.error('Photo upload error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { error: `Upload failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}
