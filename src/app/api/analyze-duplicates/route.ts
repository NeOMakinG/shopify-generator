import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { products } = await request.json()

    if (!products || !Array.isArray(products)) {
      return NextResponse.json(
        { error: 'Products array is required' },
        { status: 400 }
      )
    }

    // Group products by their base names (first part before '-')
    const nameGroups: { [key: string]: any[] } = {}
    
    products.forEach((product: any) => {
      const fullName = product.title?.trim()
      if (fullName) {
        // Extract the base name (first part before '-')
        const baseName = fullName.split(' - ')[0]?.trim()
        if (baseName) {
          if (!nameGroups[baseName]) {
            nameGroups[baseName] = []
          }
          nameGroups[baseName].push(product)
        }
      }
    })

    // Find duplicates (groups with more than 1 product)
    const duplicates = Object.entries(nameGroups)
      .filter(([baseName, products]) => products.length > 1)
      .map(([baseName, products]) => ({
        name: baseName, // Use the base name for the group
        products,
        suggestedNames: [] // Will be filled by the generate-unique-names endpoint
      }))

    // Use AI to analyze and refine duplicate detection
    if (duplicates.length > 0) {
      const analysisPrompt = `Analyze these product name groups and identify if they are truly duplicates or just similar names that should remain separate.

Product Groups (grouped by base name before '-'):
${duplicates.map(group => 
  `Group: "${group.name}" (${group.products.length} products)
Products: ${group.products.map(p => `- ${p.title} (ID: ${p.id}, Type: ${p.product_type})`).join('\n')}`
).join('\n\n')}

Please respond with a JSON array where each object has:
- "name": the original group base name
- "isDuplicate": boolean indicating if these are truly duplicates
- "reason": explanation of why they are/aren't duplicates
- "products": array of product IDs that should be grouped together

Only group products that are truly duplicates (same product, different variants, or identical items). Products with the same base name but different descriptions should be considered duplicates if they represent the same product.`

      try {
        const analysisResponse = await openai.chat.completions.create({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are an expert at analyzing product catalogs and identifying true duplicates vs similar but distinct products. Respond only with valid JSON.'
            },
            {
              role: 'user',
              content: analysisPrompt
            }
          ],
          temperature: 0.1,
        })

        const analysisText = analysisResponse.choices[0]?.message?.content
        if (analysisText) {
          try {
            const analysis = JSON.parse(analysisText)
            
            // Filter to only include true duplicates based on AI analysis
            const trueDuplicates = duplicates.filter(group => {
              const aiGroup = analysis.find((a: any) => a.name === group.name)
              return aiGroup?.isDuplicate === true
            })

            return NextResponse.json({
              success: true,
              duplicates: trueDuplicates,
              analysis: analysis,
              totalAnalyzed: duplicates.length,
              trueDuplicates: trueDuplicates.length
            })
          } catch (parseError) {
            console.error('Error parsing AI analysis:', parseError)
            // Fall back to original duplicates if AI analysis fails
          }
        }
      } catch (aiError) {
        console.error('AI analysis failed:', aiError)
        // Fall back to original duplicates if AI analysis fails
      }
    }

    return NextResponse.json({
      success: true,
      duplicates,
      totalAnalyzed: duplicates.length,
      trueDuplicates: duplicates.length
    })

  } catch (error) {
    console.error('Error analyzing duplicates:', error)
    return NextResponse.json(
      { 
        error: 'Failed to analyze duplicates',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
