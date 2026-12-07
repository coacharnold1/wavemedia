import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

interface WatermarkOptions {
  text: string;
  opacity: number;
  fontSize: number;
  quality: number;
}

export async function addWatermarkToImage(
  imageBuffer: Buffer,
  options: WatermarkOptions
): Promise<Buffer> {
  const { quality } = options;

  try {
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    const width = metadata.width || 1200;
    const height = metadata.height || 800;

    console.log('Processing image for watermark:', { width, height });

    // Load the watermark text PNG from disk
    const watermarkPath = path.join(process.cwd(), 'public/watermark-text.png');
    console.log('Loading watermark from:', watermarkPath);
    
    if (!fs.existsSync(watermarkPath)) {
      console.warn('Watermark PNG not found at:', watermarkPath);
      return imageBuffer;
    }

    const watermarkBuffer = fs.readFileSync(watermarkPath);

    // Create a semi-transparent black overlay background
    const overlayBg = await sharp({
      create: {
        width: width,
        height: height,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0.3 },
      },
    })
      .png()
      .toBuffer();

    console.log('Overlay background created');

    // Composite watermark text in the center
    const textX = Math.max(0, (width - 1400) / 2);
    const textY = Math.max(0, (height - 400) / 2);
    
    const overlayWithText = await sharp(overlayBg)
      .composite([
        {
          input: watermarkBuffer,
          top: textY,
          left: textX,
          blend: 'over',
        },
      ])
      .png()
      .toBuffer();

    console.log('Watermark text composited at center:', { textX, textY });

    // Apply the complete overlay to the original image
    const result = await sharp(imageBuffer)
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .composite([
        {
          input: overlayWithText,
          blend: 'over',
        },
      ])
      .jpeg({ quality, progressive: true })
      .toBuffer();

    console.log('Final result size:', result.length);
    return result;
  } catch (error) {
    console.error('Watermark error:', error instanceof Error ? error.message : String(error));
    return imageBuffer;
  }
}

export function getWatermarkOptions(): WatermarkOptions {
  return {
    text: process.env.WATERMARK_TEXT || 'WAVE Media - © 2026',
    opacity: parseInt(process.env.WATERMARK_OPACITY || '50'),
    fontSize: parseInt(process.env.WATERMARK_FONT_SIZE || '80'),
    quality: parseInt(process.env.WATERMARKED_QUALITY || '65'),
  };
}
