import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { imageData, filename } = await request.json()

    if (!imageData) {
      return NextResponse.json({ 
        error: 'Image data is required' 
      }, { status: 400 })
    }

    // Get Shopify credentials from environment variables
    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json({ 
        error: 'Shopify credentials not configured. Please set SHOPIFY_DOMAIN and SHOPIFY_ACCESS_TOKEN in .env.local' 
      }, { status: 400 })
    }

    // Convert base64 data URL to buffer
    let imageBuffer: Buffer
    if (imageData.startsWith('data:')) {
      const base64Data = imageData.split(',')[1]
      imageBuffer = Buffer.from(base64Data, 'base64')
    } else {
      return NextResponse.json({ 
        error: 'Invalid image data format' 
      }, { status: 400 })
    }

    // Upload image to Shopify using the correct format
    const response = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2023-10/files.json`, {
      method: 'POST',
      headers: {
        'X-Shopify-Access-Token': accessToken,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        file: {
          content: imageData,
          filename: filename || 'product-image.png'
        }
      }),
    })

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Shopify Image Upload Error:', errorData)
      return NextResponse.json(
        { error: 'Failed to upload image to Shopify', details: errorData },
        { status: response.status }
      )
    }

    const result = await response.json()
    
    return NextResponse.json({ 
      success: true, 
      imageUrl: result.file.url,
      message: 'Image uploaded successfully to Shopify'
    })

  } catch (error) {
    console.error('Error uploading image to Shopify:', error)
    return NextResponse.json(
      { error: 'Failed to upload image to Shopify' },
      { status: 500 }
    )
  }
}
