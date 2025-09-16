import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { products } = await request.json()

    if (!products || !Array.isArray(products)) {
      return NextResponse.json(
        { error: 'Products array is required' },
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

    const results = {
      success: 0,
      failed: 0,
      errors: [] as string[]
    }

    // Update each product
    for (const product of products) {
      try {
        const query = `
          mutation productUpdate($input: ProductInput!) {
            productUpdate(input: $input) {
              product {
                id
                title
              }
              userErrors {
                field
                message
              }
            }
          }
        `

        const variables = {
          input: {
            id: `gid://shopify/Product/${product.id}`,
            title: product.newTitle,
          },
        }

        const response = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2025-01/graphql.json`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Access-Token': accessToken,
          },
          body: JSON.stringify({ query, variables }),
        })

        if (!response.ok) {
          const errorText = await response.text()
          console.error('Shopify API error:', response.status, errorText)
          results.failed++
          results.errors.push(`Product ${product.id}: API error ${response.status}`)
          continue
        }

        const data = await response.json()

        if (data.errors) {
          console.error('GraphQL errors:', data.errors)
          results.failed++
          results.errors.push(`Product ${product.id}: GraphQL errors`)
          continue
        }

        if (data.data.productUpdate.userErrors && data.data.productUpdate.userErrors.length > 0) {
          console.error('Shopify user errors:', data.data.productUpdate.userErrors)
          results.failed++
          results.errors.push(`Product ${product.id}: ${data.data.productUpdate.userErrors.map((e: any) => e.message).join(', ')}`)
          continue
        }

        results.success++
        console.log(`Updated product ${product.id}: "${product.originalTitle}" → "${product.newTitle}"`)

        // Small delay to avoid rate limits
        await new Promise(resolve => setTimeout(resolve, 100))

      } catch (error) {
        console.error(`Error updating product ${product.id}:`, error)
        results.failed++
        results.errors.push(`Product ${product.id}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    return NextResponse.json({
      success: true,
      results,
      totalProcessed: products.length
    })

  } catch (error) {
    console.error('Error in bulk update:', error)
    return NextResponse.json(
      { error: 'Failed to bulk update product names', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
