import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, productTitle, sizeReduction = 0.8 } = await request.json()

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Image URL is required' },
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

    // Enhanced prompt for AI-powered product extraction and centering
    const prompt = `Extract the product from this image and create a perfectly centered version on a pure white square background. 

Requirements:
1. Keep ALL details, colors, textures, and quality of the original product exactly as they are
2. Remove any background, shadows, or unwanted elements around the product
3. Center the product perfectly in the frame with equal white space on all sides
4. Make the product ${Math.round(sizeReduction * 100)}% of its original size to add proper padding
5. Ensure the final image is a perfect square with pure white background (#FFFFFF)
6. Preserve all product details, patterns, materials, and visual characteristics
7. The product should look exactly the same as the original, just properly centered and sized

This is a ${productTitle || 'product'} - maintain all its visual characteristics while creating a clean, professional presentation.`

    // Generate centered product image using OpenAI's image edit API
    const editResponse = await openai.images.edit({
      model: 'gpt-image-1',
      image: imageFile,
      prompt: prompt,
      n: 1,
      size: '1024x1024',
    })

    if (!editResponse.data || editResponse.data.length === 0) {
      throw new Error('No image generated')
    }

    const generatedImage = editResponse.data[0]

    // Handle different response formats
    let generatedImageUrl: string
    if ('b64_json' in generatedImage && generatedImage.b64_json) {
      // gpt-image-1 returns base64 data
      generatedImageUrl = `data:image/png;base64,${generatedImage.b64_json}`
    } else if ('url' in generatedImage && generatedImage.url) {
      // Other models return URLs
      generatedImageUrl = generatedImage.url
    } else {
      throw new Error('Invalid response format from OpenAI')
    }

    return NextResponse.json({
      success: true,
      imageUrl: generatedImageUrl,
      productTitle,
      sizeReduction,
      method: 'ai-powered'
    })

  } catch (error) {
    console.error('Error generating AI-centered image:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate AI-centered image',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
