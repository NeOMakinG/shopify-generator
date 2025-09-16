import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { duplicates } = await request.json()

    if (!duplicates || !Array.isArray(duplicates)) {
      return NextResponse.json(
        { error: 'Duplicates array is required' },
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

    const updateResults = []
    let successCount = 0
    let errorCount = 0

    // Process each duplicate group
    for (const group of duplicates) {
      const { products, suggestedNames } = group

      // Update each product in the group
      for (let i = 0; i < products.length; i++) {
        const product = products[i]
        const newName = suggestedNames[i]

        if (!newName) {
          console.error(`No suggested name for product ${product.id}`)
          errorCount++
          continue
        }

        try {
          // Update product using Shopify REST API
          const updateResponse = await fetch(
            `https://${shopifyDomain}.myshopify.com/admin/api/2025-01/products/${product.id}.json`,
            {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'X-Shopify-Access-Token': accessToken,
              },
              body: JSON.stringify({
                product: {
                  id: product.id,
                  title: newName
                }
              }),
            }
          )

          if (!updateResponse.ok) {
            const errorText = await updateResponse.text()
            console.error(`Failed to update product ${product.id}:`, errorText)
            updateResults.push({
              productId: product.id,
              oldName: product.title,
              newName,
              success: false,
              error: `HTTP ${updateResponse.status}: ${errorText}`
            })
            errorCount++
          } else {
            const updateData = await updateResponse.json()
            updateResults.push({
              productId: product.id,
              oldName: product.title,
              newName,
              success: true,
              updatedProduct: updateData.product
            })
            successCount++
          }
        } catch (error) {
          console.error(`Error updating product ${product.id}:`, error)
          updateResults.push({
            productId: product.id,
            oldName: product.title,
            newName,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
          })
          errorCount++
        }

        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100))
      }
    }

    return NextResponse.json({
      success: true,
      updatedCount: successCount,
      errorCount,
      totalProcessed: successCount + errorCount,
      results: updateResults,
      summary: {
        successful: successCount,
        failed: errorCount,
        total: successCount + errorCount
      }
    })

  } catch (error) {
    console.error('Error updating product names:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update product names',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
