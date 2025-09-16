import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
  try {
    // Get Shopify credentials from environment variables
    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json({ 
        error: 'Shopify credentials not configured. Please set SHOPIFY_DOMAIN and SHOPIFY_ACCESS_TOKEN in .env.local' 
      }, { status: 400 })
    }

    // Use GraphQL API to fetch collections
    console.log(`Fetching collections via GraphQL from: https://${shopifyDomain}.myshopify.com`)
    
    const graphqlQuery = `
      query {
        collections(first: 250) {
          edges {
            node {
              id
              title
              handle
              productsCount
            }
          }
        }
      }
    `

    const response = await fetch(`https://${shopifyDomain}.myshopify.com/admin/api/2025-07/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Shopify-Access-Token': accessToken,
      },
      body: JSON.stringify({
        query: graphqlQuery
      }),
    })
    
    console.log(`GraphQL Response status: ${response.status}`)

    if (!response || !response.ok) {
      const errorData = response ? await response.text() : 'No response received'
      console.error('Shopify API Error:', errorData)
      return NextResponse.json(
        { 
          error: 'Failed to fetch categories from Shopify', 
          details: errorData,
          status: response?.status || 'No response',
          url: `https://${shopifyDomain}.myshopify.com/admin/api/collections.json`
        },
        { status: response?.status || 500 }
      )
    }

    const result = await response.json()
    
    // Handle GraphQL response format
    if (result.errors) {
      console.error('GraphQL Errors:', result.errors)
      return NextResponse.json(
        { 
          error: 'GraphQL errors occurred', 
          details: result.errors 
        },
        { status: 400 }
      )
    }
    
    // Transform GraphQL collections to a simpler format
    const categories = result.data.collections.edges.map((edge: any) => {
      const collection = edge.node
      // Extract numeric ID from GraphQL ID (gid://shopify/Collection/123456)
      const numericId = collection.id.split('/').pop()
      
      return {
        id: numericId,
        title: collection.title,
        handle: collection.handle,
        product_count: collection.productsCount
      }
    })
    
    return NextResponse.json({ 
      success: true, 
      categories,
      message: 'Categories fetched successfully'
    })

  } catch (error) {
    console.error('Error fetching Shopify categories:', error)
    return NextResponse.json(
      { error: 'Failed to fetch categories from Shopify' },
      { status: 500 }
    )
  }
}
