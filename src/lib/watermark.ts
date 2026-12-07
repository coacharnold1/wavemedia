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
  const { text, opacity, fontSize, quality } = options;

  // Calculate dimensions
  const metadata = await sharp(imageBuffer).metadata();
  let width = metadata.width || 1200;
  let height = metadata.height || 800;

  // Resize if needed
  if (width > 1200) {
    height = Math.round((1200 * height) / width);
    width = 1200;
  }

  // Escape text for XML/SVG
  const escapedText = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  // Create SVG for diagonal watermark text
  const angle = -45;
  // Scale font size based on image dimensions
  const scaledFontSize = Math.max(fontSize, Math.round(Math.min(width, height) / 10));

  try {
    // Resize original image first
    const resizedBuffer = await sharp(imageBuffer)
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .toBuffer({ resolveWithObject: true });

    const resizedImage = resizedBuffer.data;
    const resizedMetadata = resizedBuffer.info;
    const resizedWidth = resizedMetadata.width || width;
    const resizedHeight = resizedMetadata.height || height;

    // Create SVG with watermark text
    // Use higher opacity and larger font for visibility
    const svgText = `<svg width="${resizedWidth}" height="${resizedHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          text { font-family: Arial, sans-serif; font-weight: bold; }
        </style>
      </defs>
      <g transform="translate(${resizedWidth / 2}, ${resizedHeight / 2}) rotate(${angle})">
        <text x="0" y="0" font-size="${scaledFontSize}" fill="white" fill-opacity="${opacity / 100}" text-anchor="middle" dominant-baseline="middle">${escapedText}</text>
      </g>
    </svg>`;

    console.log('Watermark SVG created:', {
      resizedWidth,
      resizedHeight,
      scaledFontSize,
      opacity: opacity / 100,
    });

    const svgBuffer = Buffer.from(svgText);

    // Render SVG to PNG - use libvips rendering without resize to preserve text
    const watermarkPng = await sharp(svgBuffer, {
      density: 300,
      unlimited: true,
    })
      .png()
      .toBuffer();

    console.log('Watermark PNG rendered, size:', watermarkPng.length, 'bytes');

    // Composite watermark onto resized image
    const watermarkedBuffer = await sharp(resizedImage)
      .resize(resizedWidth, resizedHeight)
      .composite([
        {
          input: watermarkPng,
          blend: 'over',
        },
      ])
      .jpeg({ quality })
      .toBuffer();

    console.log('Watermarked image created, size:', watermarkedBuffer.length, 'bytes');
    return watermarkedBuffer;
  } catch (error) {
    console.error('Sharp watermark error:', {
      error: error instanceof Error ? error.message : String(error),
      width,
      height,
      scaledFontSize,
    });
    throw error;
  }
}

export function getWatermarkOptions(): WatermarkOptions {
  return {
    text: process.env.WATERMARK_TEXT || 'WAVE Media - © 2026',
    opacity: parseInt(process.env.WATERMARK_OPACITY || '40'),
    fontSize: parseInt(process.env.WATERMARK_FONT_SIZE || '40'),
    quality: parseInt(process.env.WATERMARKED_QUALITY || '65'),
  };
}
