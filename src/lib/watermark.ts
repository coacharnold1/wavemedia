import sharp from 'sharp';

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

    // Create a solid semi-transparent overlay using raw pixel data
    // Create a black PNG with transparency
    const overlayPng = await sharp({
      create: {
        width: width,
        height: height,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0.4 },
      },
    })
      .png()
      .toBuffer();

    console.log('Overlay created, size:', overlayPng.length);

    // Apply overlay
    const result = await sharp(imageBuffer)
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .composite([
        {
          input: overlayPng,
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
