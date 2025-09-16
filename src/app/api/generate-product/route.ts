import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { imageData, type } = await request.json()

    if (!imageData) {
      return NextResponse.json({ error: 'Image data is required' }, { status: 400 })
    }

    // Handle both base64 data URLs and regular URLs
    let imageUrl = imageData
    if (imageData.startsWith('data:')) {
      // Extract base64 data from data URL
      imageUrl = imageData
    } else if (imageData.startsWith('blob:')) {
      return NextResponse.json({ error: 'Blob URLs are not supported. Please use base64 data.' }, { status: 400 })
    }

    let prompt = ''
    let response_format = { type: 'url' as const }

    switch (type) {
      case 'product':
        prompt = `Create a high-quality product image with the item from the reference image centered on a clean white background. The image should be square (1:1 aspect ratio) and showcase the product with all its details clearly visible. Make sure the product is the main focus and the background is pure white.`
        break
      case 'lifestyle':
        prompt = `Create a beautiful European modern living room scene featuring the product from the reference image. The room should have contemporary European design elements, good lighting, and the product should be naturally integrated into the space. The image should be square (1:1 aspect ratio) and have a warm, inviting atmosphere.`
        break
      case 'description':
        prompt = `Analyze this image and create a French SEO-optimized product description for this Moroccan carpet. Follow this exact structure:

1. Start with a compelling title line (like "Tazra-Tapis marocain oriental artisanal : une œuvre d'art unique et chaleureuse")
2. Write 2-3 paragraphs describing the carpet's beauty, craftsmanship, and how it enhances spaces
3. Include a "Caractéristiques" section with technical details like:
   - Dimensions
   - Matériaux (wool, cotton, etc.)
   - Lieu de fabrication (Marrakech, Maroc)
   - Entretien
   - Usage (intérieur uniquement)
   - Note about handcrafted variations

Use bold formatting (**text**) for SEO keywords like "tapis marocain", "artisanal", "oriental", "traditionnel", "berbère", etc. Maximum 200 words total.`
        break
      case 'title':
        prompt = `Based on this image, create a French product title in the format "Moroccan Name - Product Type + Keywords". For example: "Mazaya - Tapis marocain oriental artisanal". The title should include a beautiful Moroccan name and relevant keywords for SEO.`
        break
      default:
        return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
    }

    if (type === 'description' || type === 'title') {
      // For text generation
      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              {
                type: "image_url",
                image_url: {
                  url: imageUrl,
                },
              },
            ],
          },
        ],
        max_tokens: type === 'title' ? 50 : 300,
      })

      return NextResponse.json({ 
        result: completion.choices[0]?.message?.content || '',
        type 
      })
    } else {
      // For image editing using DALL-E 2 createEdit endpoint
      let editPrompt = ''
      
      if (type === 'product') {
        editPrompt = 'Place this Moroccan carpet on a clean white background, centered and well-lit, maintaining all carpet details, patterns, and characteristics. Ensure the carpet is the main focus with no distractions.'
      } else if (type === 'lifestyle') {
        editPrompt = 'Place this Moroccan carpet on the floor of a beautiful European modern living room with contemporary design, light colors, good lighting, and warm atmosphere. The carpet should be properly positioned on the ground/floor, not on furniture or tables. The room should have modern European furniture and decor.'
      }

      // Convert base64 data URL to File object for the edit API
      let imageFile: File
      if (imageUrl.startsWith('data:')) {
        const base64Data = imageUrl.split(',')[1]
        const mimeType = imageUrl.split(',')[0].split(':')[1].split(';')[0]
        const byteCharacters = atob(base64Data)
        const byteNumbers = new Array(byteCharacters.length)
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i)
        }
        const byteArray = new Uint8Array(byteNumbers)
        const blob = new Blob([byteArray], { type: mimeType })
        imageFile = new File([blob], 'image.png', { type: mimeType })
      } else {
        // For regular URLs, fetch the image and create File
        const response = await fetch(imageUrl)
        const blob = await response.blob()
        imageFile = new File([blob], 'image.png', { type: blob.type })
      }

      console.log('Sending image edit request:', {
        model: "gpt-image-1",
        prompt: editPrompt,
        size: "1024x1024",
        imageSize: imageFile.size,
        imageType: imageFile.type
      })

      const response = await openai.images.edit({
        model: "gpt-image-1",
        image: imageFile,
        prompt: editPrompt,
        size: "1024x1024",
        n: 1,
      })

      console.log('Image edit response:', response)
      console.log('Response data:', response.data)

      // Handle both URL and base64 responses
      const firstResult = response.data?.[0]
      let resultUrl = ''
      
      if (firstResult?.url) {
        // Standard URL response
        resultUrl = firstResult.url
      } else if (firstResult?.b64_json) {
        // Base64 response - convert to data URL
        resultUrl = `data:image/png;base64,${firstResult.b64_json}`
      }

      console.log('Final result URL:', resultUrl)

      return NextResponse.json({ 
        result: resultUrl,
        type 
      })
    }
  } catch (error) {
    console.error('Error generating content:', error)
    return NextResponse.json(
      { error: 'Failed to generate content' },
      { status: 500 }
    )
  }
}
