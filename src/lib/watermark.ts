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

  try {
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    const width = metadata.width || 1200;
    const height = metadata.height || 800;

    console.log('Watermarking image:', { width, height, text, opacity, fontSize });

    // Create a large SVG that we'll render to PNG
    // The key is to create it at a known size and render it properly
    const svgWidth = width;
    const svgHeight = height;
    
    // Scale font size relative to image
    const scaledFontSize = Math.max(
      fontSize,
      Math.round(Math.min(width, height) * 0.1)
    );

    // Escape text for SVG
    const escapedText = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    // Create SVG with watermark - use proper formatting
    const svg = `<svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <style>
          .watermark { 
            font-family: 'Arial', sans-serif; 
            font-weight: bold;
            font-size: ${scaledFontSize}px;
            fill: white;
            opacity: ${opacity / 100};
            text-anchor: middle;
            dominant-baseline: middle;
          }
        </style>
      </defs>
      <g transform="translate(${svgWidth / 2},${svgHeight / 2}) rotate(-45)">
        <text class="watermark" x="0" y="0">${escapedText}</text>
      </g>
    </svg>`;

    console.log('SVG created, length:', svg.length);

    // Render SVG to PNG buffer with proper dimensions
    const watermarkOverlay = await sharp(Buffer.from(svg), {
      density: 72,
      unlimited: true,
    })
      .resize(svgWidth, svgHeight, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer();

    console.log('Watermark PNG created, size:', watermarkOverlay.length);

    // Apply watermark by compositing over the original image
    const watermarked = await sharp(imageBuffer)
      .resize(svgWidth, svgHeight, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .composite([
        {
          input: watermarkOverlay,
          blend: 'over',
        },
      ])
      .jpeg({ quality, progressive: true })
      .toBuffer();

    console.log('Final watermarked image, size:', watermarked.length);
    return watermarked;
  } catch (error) {
    console.error('Watermark error:', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    // Return original on error
    return imageBuffer;
  }
}

export function getWatermarkOptions(): WatermarkOptions {
  return {
    text: process.env.WATERMARK_TEXT || 'WAVE Media - © 2026',
    opacity: parseInt(process.env.WATERMARK_OPACITY || '65'),
    fontSize: parseInt(process.env.WATERMARK_FONT_SIZE || '48'),
    quality: parseInt(process.env.WATERMARKED_QUALITY || '65'),
  };
}
