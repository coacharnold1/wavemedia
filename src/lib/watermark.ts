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
  const { text, opacity, quality } = options;

  try {
    // Get image metadata
    const metadata = await sharp(imageBuffer).metadata();
    const width = metadata.width || 1200;
    const height = metadata.height || 800;

    console.log('Watermarking image:', { width, height, text });

    // Create SVG watermark with improved rendering
    const svgWidth = Math.max(width, 100);
    const svgHeight = Math.max(height, 100);

    // Escape text for SVG
    const escapedText = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    // Create SVG - use standard fonts without custom sizing
    const fontSize = 60;
    const svg = `
      <svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="2" flood-opacity="0.5"/>
          </filter>
        </defs>
        <g transform="translate(${svgWidth/2}, ${svgHeight/2}) rotate(-45)">
          <text 
            x="0" 
            y="0" 
            font-family="Arial, sans-serif" 
            font-size="${fontSize}" 
            font-weight="bold"
            fill="white" 
            opacity="${Math.min(opacity / 100, 0.8)}"
            text-anchor="middle" 
            dominant-baseline="middle"
            filter="url(#shadow)"
          >${escapedText}</text>
        </g>
      </svg>
    `;

    console.log('Creating watermark overlay from SVG');

    // Render SVG to buffer
    const svgBuffer = Buffer.from(svg);
    
    // Create PNG overlay from SVG
    const watermarkPng = await sharp(svgBuffer, {
      density: 150,
    })
      .png()
      .toBuffer();

    console.log('Watermark PNG created, compositing now');

    // Resize original and composite
    const result = await sharp(imageBuffer)
      .resize(width, height, {
        fit: 'inside',
        withoutEnlargement: true,
      })
      .composite([
        {
          input: watermarkPng,
          blend: 'over',
        },
      ])
      .jpeg({ quality, progressive: true })
      .toBuffer();

    console.log('Watermarked image complete');
    return result;
  } catch (error) {
    console.error('Watermark processing failed:', {
      error: error instanceof Error ? error.message : String(error),
    });
    return imageBuffer;
  }
}

export function getWatermarkOptions(): WatermarkOptions {
  return {
    text: process.env.WATERMARK_TEXT || 'WAVE Media - © 2026',
    opacity: parseInt(process.env.WATERMARK_OPACITY || '50'),
    fontSize: parseInt(process.env.WATERMARK_FONT_SIZE || '60'),
    quality: parseInt(process.env.WATERMARKED_QUALITY || '65'),
  };
}
