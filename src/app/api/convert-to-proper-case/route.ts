import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 500 }
      )
    }

    // Fetch all products from Shopify
    const query = `
      query getProducts($first: Int!, $after: String) {
        products(first: $first, after: $after) {
          pageInfo {
            hasNextPage
            endCursor
          }
          edges {
            node {
              id
              title
            }
          }
        }
      }
    `

    let allProducts: any[] = []
    let hasNextPage = true
    let endCursor: string | null = null
    const pageSize = 50

    // Fetch all products
    while (hasNextPage) {
      const response = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2025-01/graphql.json`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Access-Token': accessToken,
        },
        body: JSON.stringify({
          query,
          variables: { 
            first: pageSize,
            after: endCursor
          }
        }),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error('Shopify API error:', response.status, errorText)
        return NextResponse.json(
          { error: `Shopify API error: ${response.status}` },
          { status: response.status }
        )
      }

      const data = await response.json()
      if (data.errors) {
        console.error('GraphQL errors:', data.errors)
        return NextResponse.json(
          { error: 'GraphQL errors', details: data.errors },
          { status: 400 }
        )
      }

      allProducts = allProducts.concat(data.data.products.edges)
      hasNextPage = data.data.products.pageInfo.hasNextPage
      endCursor = data.data.products.pageInfo.endCursor
    }

    console.log(`Found ${allProducts.length} products to process`)

    // First, collect all existing product names to check for uniqueness
    const existingNames = new Set<string>()
    allProducts.forEach(edge => {
      existingNames.add(edge.node.title.trim())
    })

    // Convert names to proper case and identify which ones need updating
    const productsToUpdate = []
    const usedNames = new Set<string>(existingNames) // Track all names that will be used
    
    for (const edge of allProducts) {
      const product = edge.node
      const originalTitle = product.title
      const properCaseTitle = convertToProperCase(originalTitle)
      
      if (originalTitle !== properCaseTitle) {
        // Check if the new name would create a duplicate
        if (usedNames.has(properCaseTitle)) {
          // Generate a unique name by adding a number
          let uniqueTitle = properCaseTitle
          let counter = 1
          
          while (usedNames.has(uniqueTitle)) {
            uniqueTitle = `${properCaseTitle} ${counter}`
            counter++
          }
          
          productsToUpdate.push({
            id: product.id.replace('gid://shopify/Product/', ''),
            originalTitle,
            newTitle: uniqueTitle
          })
          
          // Add the unique name to our tracking set
          usedNames.add(uniqueTitle)
        } else {
          productsToUpdate.push({
            id: product.id.replace('gid://shopify/Product/', ''),
            originalTitle,
            newTitle: properCaseTitle
          })
          
          // Add the new name to our tracking set
          usedNames.add(properCaseTitle)
        }
      }
    }

    console.log(`Found ${productsToUpdate.length} products that need case conversion`)

    return NextResponse.json({
      success: true,
      totalProducts: allProducts.length,
      productsToUpdate: productsToUpdate.length,
      products: productsToUpdate
    })

  } catch (error) {
    console.error('Error converting to proper case:', error)
    return NextResponse.json(
      { error: 'Failed to convert to proper case', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

// Function to convert text to proper case (first word and first word after '-' uppercase, rest lowercase)
function convertToProperCase(text: string): string {
  if (!text || typeof text !== 'string') {
    return text
  }

  // Split by dash to handle both parts
  const parts = text.split(' - ')
  
  return parts.map((part, index) => {
    // Convert to lowercase first
    const lowerPart = part.toLowerCase()
    
    // Capitalize first letter of each part
    return lowerPart.charAt(0).toUpperCase() + lowerPart.slice(1)
  }).join(' - ')
}
