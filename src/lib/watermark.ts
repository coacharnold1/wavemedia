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

    // Create a semi-transparent overlay using SVG rectangle
    // This is simpler than text rendering and will help us debug if composite works
    const svg = `
      <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="${width}" height="${height}" fill="black" opacity="0.15"/>
        <text x="${width / 2}" y="${height / 2}" font-size="80" font-weight="bold" fill="white" fill-opacity="0.3" text-anchor="middle" dominant-baseline="middle" font-family="Arial" transform="rotate(-45 ${width / 2} ${height / 2})">WAVE Media - © 2026</text>
      </svg>
    `;

    console.log('SVG watermark created');

    // Convert SVG to PNG
    const overlay = await sharp(Buffer.from(svg), {
      density: 150,
    })
      .png()
      .toBuffer();

    console.log('Overlay PNG size:', overlay.length);

    // Apply overlay
    const result = await sharp(imageBuffer)
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .composite([
        {
          input: overlay,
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
