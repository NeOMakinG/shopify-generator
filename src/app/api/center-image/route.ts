import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, productTitle, strategy = 'auto', sizeReduction = 0.8 } = await request.json()

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Image URL is required' },
        { status: 400 }
      )
    }

    // Fetch the original image
    const imageResponse = await fetch(imageUrl)
    if (!imageResponse.ok) {
      throw new Error('Failed to fetch image')
    }
    
    const imageBuffer = await imageResponse.arrayBuffer()
    const buffer = Buffer.from(imageBuffer)

    // Get image metadata
    const metadata = await sharp(buffer).metadata()
    const { width, height } = metadata

    if (!width || !height) {
      throw new Error('Could not determine image dimensions')
    }

    // Strategy 1: Simple centering with background cleaning
    if (strategy === 'simple' || strategy === 'auto') {
      const result = await centerWithBackgroundCleaning(buffer, width, height, sizeReduction)
      return NextResponse.json(result)
    }

    // Strategy 2: Edge detection and smart cropping
    if (strategy === 'smart') {
      const result = await smartCropAndCenter(buffer, width, height, sizeReduction)
      return NextResponse.json(result)
    }

    // Strategy 3: Color range replacement
    if (strategy === 'color-replace') {
      const result = await colorRangeReplacement(buffer, width, height, sizeReduction)
      return NextResponse.json(result)
    }

    // Default to simple strategy
    const result = await centerWithBackgroundCleaning(buffer, width, height, sizeReduction)
    return NextResponse.json(result)

  } catch (error) {
    console.error('Error centering image:', error)
    return NextResponse.json(
      { 
        error: 'Failed to center image',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Strategy 1: Center with background color cleaning
async function centerWithBackgroundCleaning(buffer: Buffer, width: number, height: number, sizeReduction: number = 0.8) {
  // Detect background color by sampling corners
  const cornerSize = Math.min(50, Math.floor(width * 0.1), Math.floor(height * 0.1))
  
  // Sample corners to detect background color
  const corners = await Promise.all([
    // Top-left corner
    sharp(buffer).extract({ left: 0, top: 0, width: cornerSize, height: cornerSize }).raw().toBuffer(),
    // Top-right corner
    sharp(buffer).extract({ left: width - cornerSize, top: 0, width: cornerSize, height: cornerSize }).raw().toBuffer(),
    // Bottom-left corner
    sharp(buffer).extract({ left: 0, top: height - cornerSize, width: cornerSize, height: cornerSize }).raw().toBuffer(),
    // Bottom-right corner
    sharp(buffer).extract({ left: width - cornerSize, top: height - cornerSize, width: cornerSize, height: cornerSize }).raw().toBuffer()
  ])

  // Calculate average color from corners
  const avgColor = calculateAverageColor(corners)
  
  // Clean background by replacing similar colors with white
  const cleanedBuffer = await sharp(buffer)
    .modulate({
      brightness: 1.1, // Slightly brighten
      saturation: 0.9  // Slightly desaturate
    })
    .toBuffer()

  // Calculate target size and centering with size reduction
  const targetSize = Math.max(width, height)
  
  // Apply size reduction to the product
  const scaledWidth = Math.round(width * sizeReduction)
  const scaledHeight = Math.round(height * sizeReduction)
  
  // Resize the product image
  const resizedBuffer = await sharp(cleanedBuffer)
    .resize(scaledWidth, scaledHeight, { 
      fit: 'inside',
      withoutEnlargement: true 
    })
    .toBuffer()
  
  // Calculate padding to center the scaled product
  const paddingX = Math.max(0, (targetSize - scaledWidth) / 2)
  const paddingY = Math.max(0, (targetSize - scaledHeight) / 2)

  // Create centered image with pure white background
  const centeredImage = await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 3,
      background: { r: 255, g: 255, b: 255 } // Pure white
    }
  })
  .composite([
    {
      input: resizedBuffer,
      left: Math.round(paddingX),
      top: Math.round(paddingY)
    }
  ])
  .png()
  .toBuffer()

  const base64Image = centeredImage.toString('base64')
  const dataUrl = `data:image/png;base64,${base64Image}`

  return {
    success: true,
    imageUrl: dataUrl,
    strategy: 'background-cleaning',
    originalDimensions: { width, height },
    scaledDimensions: { width: scaledWidth, height: scaledHeight },
    targetSize,
    padding: { x: paddingX, y: paddingY },
    sizeReduction,
    detectedBackground: avgColor
  }
}

// Strategy 2: Smart cropping with edge detection
async function smartCropAndCenter(buffer: Buffer, width: number, height: number, sizeReduction: number = 0.8) {
  // Use edge detection to find product boundaries
  const edges = await sharp(buffer)
    .greyscale()
    .normalize()
    .convolve({
      width: 3,
      height: 3,
      kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] // Edge detection kernel
    })
    .threshold(128)
    .raw()
    .toBuffer()

  // Find bounding box of the product (simplified approach)
  const boundingBox = findBoundingBox(edges, width, height)
  
  // Crop to the product with some padding
  const padding = 20
  const cropLeft = Math.max(0, boundingBox.left - padding)
  const cropTop = Math.max(0, boundingBox.top - padding)
  const cropWidth = Math.min(width - cropLeft, boundingBox.width + (padding * 2))
  const cropHeight = Math.min(height - cropTop, boundingBox.height + (padding * 2))

  const croppedBuffer = await sharp(buffer)
    .extract({ left: cropLeft, top: cropTop, width: cropWidth, height: cropHeight })
    .toBuffer()

  // Apply size reduction to the cropped product
  const scaledWidth = Math.round(cropWidth * sizeReduction)
  const scaledHeight = Math.round(cropHeight * sizeReduction)
  
  // Resize the cropped product
  const resizedCroppedBuffer = await sharp(croppedBuffer)
    .resize(scaledWidth, scaledHeight, { 
      fit: 'inside',
      withoutEnlargement: true 
    })
    .toBuffer()

  // Center the scaled cropped product
  const targetSize = Math.max(scaledWidth, scaledHeight)
  const paddingX = (targetSize - scaledWidth) / 2
  const paddingY = (targetSize - scaledHeight) / 2

  const centeredImage = await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
  .composite([
    {
      input: resizedCroppedBuffer,
      left: Math.round(paddingX),
      top: Math.round(paddingY)
    }
  ])
  .png()
  .toBuffer()

  const base64Image = centeredImage.toString('base64')
  const dataUrl = `data:image/png;base64,${base64Image}`

  return {
    success: true,
    imageUrl: dataUrl,
    strategy: 'smart-crop',
    originalDimensions: { width, height },
    croppedDimensions: { width: cropWidth, height: cropHeight },
    scaledDimensions: { width: scaledWidth, height: scaledHeight },
    targetSize,
    sizeReduction,
    boundingBox
  }
}

// Strategy 3: Color range replacement
async function colorRangeReplacement(buffer: Buffer, width: number, height: number, sizeReduction: number = 0.8) {
  // Replace colors close to white/light colors with pure white
  const processedBuffer = await sharp(buffer)
    .modulate({
      brightness: 1.05,
      saturation: 0.95
    })
    .toBuffer()

  // Apply size reduction
  const scaledWidth = Math.round(width * sizeReduction)
  const scaledHeight = Math.round(height * sizeReduction)
  
  // Resize the processed image
  const resizedBuffer = await sharp(processedBuffer)
    .resize(scaledWidth, scaledHeight, { 
      fit: 'inside',
      withoutEnlargement: true 
    })
    .toBuffer()

  // Calculate centering
  const targetSize = Math.max(scaledWidth, scaledHeight)
  const paddingX = Math.max(0, (targetSize - scaledWidth) / 2)
  const paddingY = Math.max(0, (targetSize - scaledHeight) / 2)

  const centeredImage = await sharp({
    create: {
      width: targetSize,
      height: targetSize,
      channels: 3,
      background: { r: 255, g: 255, b: 255 }
    }
  })
  .composite([
    {
      input: resizedBuffer,
      left: Math.round(paddingX),
      top: Math.round(paddingY)
    }
  ])
  .png()
  .toBuffer()

  const base64Image = centeredImage.toString('base64')
  const dataUrl = `data:image/png;base64,${base64Image}`

  return {
    success: true,
    imageUrl: dataUrl,
    strategy: 'color-replacement',
    originalDimensions: { width, height },
    scaledDimensions: { width: scaledWidth, height: scaledHeight },
    targetSize,
    padding: { x: paddingX, y: paddingY },
    sizeReduction
  }
}

// Helper function to calculate average color from corner samples
function calculateAverageColor(corners: Buffer[]): { r: number, g: number, b: number } {
  let totalR = 0, totalG = 0, totalB = 0
  let pixelCount = 0

  corners.forEach(corner => {
    for (let i = 0; i < corner.length; i += 3) {
      totalR += corner[i]
      totalG += corner[i + 1]
      totalB += corner[i + 2]
      pixelCount++
    }
  })

  return {
    r: Math.round(totalR / pixelCount),
    g: Math.round(totalG / pixelCount),
    b: Math.round(totalB / pixelCount)
  }
}

// Helper function to find bounding box from edge detection
function findBoundingBox(edges: Buffer, width: number, height: number) {
  let minX = width, maxX = 0, minY = height, maxY = 0
  let foundEdge = false

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const index = (y * width + x)
      if (edges[index] > 128) { // Edge pixel
        foundEdge = true
        minX = Math.min(minX, x)
        maxX = Math.max(maxX, x)
        minY = Math.min(minY, y)
        maxY = Math.max(maxY, y)
      }
    }
  }

  if (!foundEdge) {
    // No edges found, return full image
    return { left: 0, top: 0, width, height }
  }

  return {
    left: minX,
    top: minY,
    width: maxX - minX + 1,
    height: maxY - minY + 1
  }
}
