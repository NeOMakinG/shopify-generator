import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { productId, imageUrl, productTitle } = await request.json()

    if (!productId || !imageUrl) {
      return NextResponse.json(
        { error: 'Product ID and image URL are required' },
        { status: 400 }
      )
    }

    // Convert image URL to base64
    const imageResponse = await fetch(imageUrl)
    if (!imageResponse.ok) {
      throw new Error('Failed to fetch product image')
    }
    
    const imageBuffer = await imageResponse.arrayBuffer()
    const base64Image = Buffer.from(imageBuffer).toString('base64')
    const imageData = `data:image/jpeg;base64,${base64Image}`

    // Create a File object for the image edit API
    const imageFile = new File([imageBuffer], 'product.jpg', { type: 'image/jpeg' })

    // Generate centered product image using OpenAI's image edit API
    const editResponse = await openai.images.edit({
      model: 'gpt-image-1',
      image: imageFile,
      prompt: `Center this product on a clean white square background. Keep the product exactly as it is but make it smaller so there's safe space around it. The product should be perfectly centered with equal white space on all sides. Maintain all product details, colors, and quality. The final image should be a perfect square with the product centered and properly sized with white background padding.`,
      n: 1,
      size: '1024x1024',
    })

    if (!editResponse.data || editResponse.data.length === 0) {
      throw new Error('No image generated')
    }

    const generatedImage = editResponse.data[0]

    // Handle different response formats
    let convertedImageUrl: string
    if ('b64_json' in generatedImage && generatedImage.b64_json) {
      // gpt-image-1 returns base64 data
      convertedImageUrl = `data:image/png;base64,${generatedImage.b64_json}`
    } else if ('url' in generatedImage && generatedImage.url) {
      // Other models return URLs
      convertedImageUrl = generatedImage.url
    } else {
      throw new Error('Invalid response format from OpenAI')
    }

    return NextResponse.json({
      success: true,
      imageUrl: convertedImageUrl,
      productId,
      productTitle
    })

  } catch (error) {
    console.error('Error generating centered image:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate centered image',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
