import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { productId, imageUrl, imageId } = await request.json()

    if (!productId || !imageUrl) {
      return NextResponse.json(
        { error: 'Product ID and image URL are required' },
        { status: 400 }
      )
    }

    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 500 }
      )
    }

    // Convert base64 image to buffer if it's a data URL
    let imageBuffer: Buffer
    let contentType = 'image/jpeg'

    if (imageUrl.startsWith('data:')) {
      const [header, base64Data] = imageUrl.split(',')
      const mimeMatch = header.match(/data:([^;]+)/)
      if (mimeMatch) {
        contentType = mimeMatch[1]
      }
      imageBuffer = Buffer.from(base64Data, 'base64')
    } else {
      // If it's a regular URL, fetch the image
      const imageResponse = await fetch(imageUrl)
      if (!imageResponse.ok) {
        throw new Error('Failed to fetch image')
      }
      imageBuffer = Buffer.from(await imageResponse.arrayBuffer())
    }

    // Create the image data for Shopify
    const imageData = imageBuffer.toString('base64')

    // First, get the current product to find the first image ID
    const getProductQuery = `
      query getProduct($id: ID!) {
        product(id: $id) {
          id
          images(first: 1) {
            edges {
              node {
                id
              }
            }
          }
        }
      }
    `

    const getProductResponse = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2025-01/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({
        query: getProductQuery,
        variables: { id: `gid://shopify/Product/${productId}` }
      }),
    })

    if (!getProductResponse.ok) {
      throw new Error('Failed to fetch product details')
    }

    const productData = await getProductResponse.json()
    
    if (productData.errors) {
      throw new Error('GraphQL error: ' + JSON.stringify(productData.errors))
    }

    const product = productData.data.product
    if (!product) {
      throw new Error('Product not found')
    }

    let targetImageId: string | null = null

    if (imageId) {
      // Use the specific image ID provided
      targetImageId = imageId
    } else if (product.images.edges.length > 0) {
      // Update existing first image if no specific ID provided
      targetImageId = product.images.edges[0].node.id
    }

    if (targetImageId) {
      // Update existing image using REST API
      const updateResponse = await fetch(
        `https://${shopifyDomain}.myshopify.com/admin/api/2025-01/products/${productId}/images/${targetImageId.replace('gid://shopify/ProductImage/', '')}.json`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': accessToken,
          },
          body: JSON.stringify({
            image: {
              id: targetImageId.replace('gid://shopify/ProductImage/', ''),
              attachment: imageData
            }
          }),
        }
      )

      if (!updateResponse.ok) {
        const errorText = await updateResponse.text()
        console.error('Update image error:', errorText)
        throw new Error(`Failed to update image: ${updateResponse.status}`)
      }

      const updateResult = await updateResponse.json()
      return NextResponse.json({
        success: true,
        message: 'Product image updated successfully',
        image: updateResult.image
      })

    } else {
      // Create new image using REST API
      const createResponse = await fetch(
        `https://${shopifyDomain}.myshopify.com/admin/api/2025-01/products/${productId}/images.json`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': accessToken,
          },
          body: JSON.stringify({
            image: {
              attachment: imageData
            }
          }),
        }
      )

      if (!createResponse.ok) {
        const errorText = await createResponse.text()
        console.error('Create image error:', errorText)
        throw new Error(`Failed to create image: ${createResponse.status}`)
      }

      const createResult = await createResponse.json()
      return NextResponse.json({
        success: true,
        message: 'Product image created successfully',
        image: createResult.image
      })
    }

  } catch (error) {
    console.error('Error updating product image:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update product image',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
