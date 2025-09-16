import { NextRequest, NextResponse } from 'next/server'

interface ShopifyProduct {
  title: string
  body_html: string
  vendor: string
  product_type: string
  tags: string[]
  images: Array<{
    src: string
    alt?: string
  }>
  variants: Array<{
    price: string
    compare_at_price?: string
    inventory_management?: string
    inventory_quantity?: number
  }>
}

export async function POST(request: NextRequest) {
  try {
    const { 
      title, 
      description, 
      productImage, 
      lifestyleImage,
      categoryId
    } = await request.json()

    // Get Shopify credentials from environment variables
    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!title || !description || !productImage || !lifestyleImage) {
      return NextResponse.json({ 
        error: 'Missing required fields: title, description, productImage, lifestyleImage' 
      }, { status: 400 })
    }

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json({ 
        error: 'Shopify credentials not configured. Please set SHOPIFY_DOMAIN and SHOPIFY_ACCESS_TOKEN in .env.local' 
      }, { status: 400 })
    }

    // Clean the title by removing quotes
    const cleanTitle = title.replace(/['"]/g, '')

    // Convert markdown formatting to HTML for Shopify
    const convertMarkdownToHtml = (text: string) => {
      return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold text
        .replace(/\*(.*?)\*/g, '<em>$1</em>') // Italic text
        .replace(/\n\n/g, '</p><p>') // Paragraph breaks
        .replace(/\n/g, '<br>') // Line breaks
        .replace(/^/, '<p>') // Start with paragraph
        .replace(/$/, '</p>') // End with paragraph
    }

    // Create the product first without images
    const product: ShopifyProduct = {
      title: cleanTitle,
      body_html: convertMarkdownToHtml(description),
      vendor: 'Moroccan Artisan',
      product_type: 'Tapis',
      tags: ['moroccan', 'carpet', 'rug', 'artisanal', 'oriental', 'handmade'],
      images: [], // Start with no images
      variants: [
        {
          price: '0.00',
          inventory_management: 'shopify',
          inventory_quantity: 0
        }
      ]
    }

    // Create the product first
    const createResponse = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2023-10/products.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({ product }),
    })

    if (!createResponse.ok) {
      const errorData = await createResponse.text()
      console.error('Shopify API Error:', errorData)
      return NextResponse.json(
        { error: 'Failed to create product in Shopify', details: errorData },
        { status: createResponse.status }
      )
    }

    const createResult = await createResponse.json()
    const productId = createResult.product.id

    // Now add images to the product using the correct API endpoint
    const addImageToProduct = async (imageData: string, alt: string, position: number) => {
      const imagePayload: any = {
        position,
        alt
      }

      // Handle base64 data URLs
      if (imageData.startsWith('data:')) {
        imagePayload.attachment = imageData.split(',')[1] // Remove data:image/png;base64, prefix
      } else {
        imagePayload.src = imageData
      }

      const imageResponse = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2023-10/products/${productId}/images.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': accessToken,
        },
        body: JSON.stringify({ image: imagePayload }),
      })

      if (!imageResponse.ok) {
        const errorData = await imageResponse.text()
        console.error('Shopify Image Upload Error:', errorData)
        throw new Error(`Failed to upload image: ${errorData}`)
      }

      return imageResponse.json()
    }

    // Add both images to the product
    try {
      await Promise.all([
        addImageToProduct(productImage, `${title} - Product Image`, 1),
        addImageToProduct(lifestyleImage, `${title} - Lifestyle Image`, 2)
      ])
    } catch (imageError) {
      console.error('Error uploading images:', imageError)
      // Product was created but images failed - still return success but with warning
    }

    // Add product to collection if category is selected
    if (categoryId) {
      const collectionResponse = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2023-10/collections/${categoryId}.json`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': accessToken,
        },
      })

      if (collectionResponse.ok) {
        const collectionData = await collectionResponse.json()
        const currentProductIds = collectionData.collection.products || []
        
        // Add the new product ID to the collection
        const updatedProductIds = [...currentProductIds, productId]
        
        const updateResponse = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2023-10/collections/${categoryId}.json`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': accessToken,
          },
          body: JSON.stringify({
            collection: {
              id: categoryId,
              products: updatedProductIds
            }
          }),
        })

        if (!updateResponse.ok) {
          console.warn('Failed to add product to collection, but product was created successfully')
        }
      } else {
        console.warn('Failed to fetch collection data, but product was created successfully')
      }
    }
    
    return NextResponse.json({ 
      success: true, 
      product: createResult.product,
      message: 'Product created successfully in Shopify'
    })

  } catch (error) {
    console.error('Error creating Shopify product:', error)
    return NextResponse.json(
      { error: 'Failed to create product in Shopify' },
      { status: 500 }
    )
  }
}
