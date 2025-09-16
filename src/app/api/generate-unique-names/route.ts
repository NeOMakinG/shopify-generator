import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(request: NextRequest) {
  try {
    const { duplicates } = await request.json()

    if (!duplicates || !Array.isArray(duplicates)) {
      return NextResponse.json(
        { error: 'Duplicates array is required' },
        { status: 400 }
      )
    }

    // Get all existing product names from Shopify to ensure global uniqueness
    const shopifyDomain = process.env.SHOPIFY_DOMAIN
    const accessToken = process.env.SHOPIFY_ACCESS_TOKEN

    if (!shopifyDomain || !accessToken) {
      return NextResponse.json(
        { error: 'Shopify credentials not configured' },
        { status: 500 }
      )
    }

    // Fetch all existing product names from Shopify
    const query = `
      query getProductTitles($first: Int!, $after: String) {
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

    let allExistingNames = new Set<string>()
    let hasNextPage = true
    let endCursor: string | null = null
    const pageSize = 50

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
        console.error('Failed to fetch existing product names')
        break
      }

      const data = await response.json()
      if (data.errors) {
        console.error('GraphQL errors:', data.errors)
        break
      }

      // Add existing product names to the set
      data.data.products.edges.forEach((edge: any) => {
        allExistingNames.add(edge.node.title.trim())
      })

      hasNextPage = data.data.products.pageInfo.hasNextPage
      endCursor = data.data.products.pageInfo.endCursor
    }

    console.log(`Found ${allExistingNames.size} existing product names in Shopify`)

    // Calculate total number of products that need new names
    const totalProductsToRename = duplicates.reduce((sum, group) => sum + group.products.length, 0)
    console.log(`Total products to rename: ${totalProductsToRename}`)

    // Generate ALL unique names at once to ensure global uniqueness
    const allNewNames = await generateAllUniqueNames(totalProductsToRename, allExistingNames)
    
    const updatedDuplicates = []
    let nameIndex = 0

    for (const group of duplicates) {
      const { name, products } = group
      const suggestedNames = []

      // Assign unique names to each product in this group
      for (let i = 0; i < products.length; i++) {
        suggestedNames.push(allNewNames[nameIndex])
        nameIndex++
      }

      updatedDuplicates.push({
        ...group,
        suggestedNames
      })
    }

    return NextResponse.json({
      success: true,
      duplicates: updatedDuplicates,
      totalGroups: updatedDuplicates.length,
      totalNamesGenerated: updatedDuplicates.reduce((sum, group) => sum + group.suggestedNames.length, 0)
    })

  } catch (error) {
    console.error('Error generating unique names:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate unique names',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Helper function to extract names from AI response text when JSON parsing fails
function extractNamesFromText(text: string, expectedCount: number): string[] {
  const names: string[] = []
  
  // Try to find quoted strings in the text
  const quotedMatches = text.match(/"([^"]+)"/g)
  if (quotedMatches) {
    for (const match of quotedMatches) {
      const name = match.replace(/"/g, '').trim()
      if (name && name.length > 0) {
        names.push(name)
      }
    }
  }
  
  // If we didn't find enough quoted strings, try to find numbered items
  if (names.length < expectedCount) {
    const numberedMatches = text.match(/\d+\.\s*([^\n\r]+)/g)
    if (numberedMatches) {
      for (const match of numberedMatches) {
        const name = match.replace(/^\d+\.\s*/, '').trim()
        if (name && name.length > 0 && !names.includes(name)) {
          names.push(name)
        }
      }
    }
  }
  
  // If still not enough, try to find bullet points or dashes
  if (names.length < expectedCount) {
    const bulletMatches = text.match(/[-•]\s*([^\n\r]+)/g)
    if (bulletMatches) {
      for (const match of bulletMatches) {
        const name = match.replace(/^[-•]\s*/, '').trim()
        if (name && name.length > 0 && !names.includes(name)) {
          names.push(name)
        }
      }
    }
  }
  
  // Return only the expected number of names
  return names.slice(0, expectedCount)
}

// Function to generate all unique names at once
async function generateAllUniqueNames(count: number, existingNames: Set<string>): Promise<string[]> {
  const moroccanNames = [
    'Amina', 'Fatima', 'Khadija', 'Aicha', 'Zineb', 'Lalla', 'Meryem', 'Hakima', 'Naima', 'Samira',
    'Yasmina', 'Leila', 'Soraya', 'Malika', 'Karima', 'Zakia', 'Rachida', 'Latifa', 'Saida', 'Fouzia',
    'Houda', 'Khadouj', 'Mouna', 'Nadia', 'Oumayma', 'Rania', 'Siham', 'Touria', 'Widad', 'Bouchra',
    'Chaima', 'Dounia', 'Ezzahra', 'Fadwa', 'Ghita', 'Hajar', 'Imane', 'Jihane', 'Kawtar', 'Lina',
    'Mariam', 'Nour', 'Pascale', 'Qods', 'Rim', 'Sanaa', 'Touria', 'Zakia', 'Aicha', 'Bouchra'
  ]

  const frenchVariations = [
    'Traditionnel', 'Authentique', 'Artisanal', 'Vibrant', 'Multicolore', 'Atlas', 'Berbère', 'Oriental',
    'Classique', 'Moderne', 'Contemporain', 'Rustique', 'Élégant', 'Raffiné', 'Unique', 'Prestigieux',
    'Exclusif', 'Rare', 'Spécial', 'Exceptionnel', 'Luxueux', 'Soyeux', 'Doux', 'Chaleureux', 'Accueillant',
    'Magnifique', 'Sublime', 'Divin', 'Royal', 'Noble', 'Distingué', 'Sophistiqué', 'Charmant',
    'Envoûtant', 'Fascinant', 'Captivant', 'Enchanté', 'Merveilleux', 'Fabuleux', 'Extraordinaire',
    'Incomparable', 'Inégalé', 'Parfait', 'Ideal', 'Optimal', 'Suprême', 'Ultime', 'Final', 'Définitif'
  ]

  const productTypes = [
    'Tapis', 'Lampe', 'Applique', 'Décoration', 'Lanterne', 'Coussin', 'Tenture', 'Pouf', 'Table',
    'Chaise', 'Étagère', 'Miroir', 'Cadre', 'Vase', 'Bougeoir', 'Plateau', 'Sous-verre', 'Cendrier'
  ]

  const uniqueNames: string[] = []
  const usedNames = new Set<string>(existingNames)
  let nameIndex = 0

  for (let i = 0; i < count; i++) {
    let candidateName = ''
    let attempts = 0
    let maxAttempts = 1000 // Prevent infinite loops

    do {
      const moroccanName = moroccanNames[nameIndex % moroccanNames.length]
      const variation = frenchVariations[Math.floor(nameIndex / moroccanNames.length) % frenchVariations.length]
      const productType = productTypes[Math.floor(nameIndex / (moroccanNames.length * frenchVariations.length)) % productTypes.length]
      
      candidateName = `${moroccanName} - ${productType} ${variation}`
      nameIndex++
      attempts++
    } while (usedNames.has(candidateName) && attempts < maxAttempts)

    if (attempts >= maxAttempts) {
      // If we can't find a unique name, add a number
      candidateName = `Produit Unique ${i + 1} - Tapis Artisanal`
    }

    uniqueNames.push(candidateName)
    usedNames.add(candidateName)
  }

  console.log(`Generated ${uniqueNames.length} unique names`)
  return uniqueNames
}
