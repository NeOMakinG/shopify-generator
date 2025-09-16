import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 500 }
      )
    }

    // GraphQL query to fetch products with pagination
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
              handle
              description
              productType
              vendor
              tags
              createdAt
              updatedAt
              status
              images(first: 10) {
                edges {
                  node {
                    id
                    url
                    altText
                    width
                    height
                  }
                }
              }
              variants(first: 10) {
                edges {
                  node {
                    id
                    title
                    price
                    compareAtPrice
                    sku
                    inventoryQuantity
                    taxable
                  }
                }
              }
            }
          }
        }
      }
    `

    // Fetch all products using pagination
    let allProducts: any[] = []
    let hasNextPage = true
    let endCursor: string | null = null
    const pageSize = 50
    const maxProducts = 1000 // Safety limit to prevent infinite loops
    let pageCount = 0

    while (hasNextPage && allProducts.length < maxProducts) {
      pageCount++
      console.log(`Fetching page ${pageCount}...`)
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

      // Add products from this page to our collection
      const pageProducts = data.data.products.edges
      allProducts = allProducts.concat(pageProducts)

      // Update pagination info
      hasNextPage = data.data.products.pageInfo.hasNextPage
      endCursor = data.data.products.pageInfo.endCursor

      console.log(`Fetched ${pageProducts.length} products. Total so far: ${allProducts.length}. Has next page: ${hasNextPage}`)
    }

    if (allProducts.length >= maxProducts) {
      console.log(`Reached maximum limit of ${maxProducts} products`)
    }

    console.log(`Finished fetching all products. Total: ${allProducts.length}`)

    // Transform GraphQL response to our Product interface
    const products = allProducts.map((edge: any) => {
      const product = edge.node
      return {
        id: product.id.replace('gid://shopify/Product/', ''),
        title: product.title,
        handle: product.handle,
        description: product.description,
        product_type: product.productType,
        vendor: product.vendor,
        tags: product.tags,
        created_at: product.createdAt,
        updated_at: product.updatedAt,
        status: product.status,
        images: product.images.edges.map((imgEdge: any) => ({
          id: imgEdge.node.id.replace('gid://shopify/ProductImage/', ''),
          src: imgEdge.node.url,
          alt: imgEdge.node.altText || '',
          width: imgEdge.node.width,
          height: imgEdge.node.height,
          position: 0 // GraphQL doesn't provide position, we'll use array index
        })),
        variants: product.variants.edges.map((varEdge: any) => ({
          id: varEdge.node.id.replace('gid://shopify/ProductVariant/', ''),
          title: varEdge.node.title,
          price: varEdge.node.price,
          compare_at_price: varEdge.node.compareAtPrice,
          sku: varEdge.node.sku,
          inventory_quantity: varEdge.node.inventoryQuantity,
          weight: varEdge.node.weight,
          weight_unit: varEdge.node.weightUnit,
          requires_shipping: varEdge.node.requiresShipping,
          taxable: varEdge.node.taxable
        }))
      }
    })

    return NextResponse.json({ products })

  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json(
      { error: 'Failed to fetch products' },
      { status: 500 }
    )
  }
}
