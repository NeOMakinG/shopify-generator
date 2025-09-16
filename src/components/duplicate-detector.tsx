'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Loader2, RefreshCw, CheckCircle, AlertTriangle, Wand2 } from 'lucide-react'
import { Product } from '@/types/product'

interface DuplicateGroup {
  name: string
  products: Product[]
  suggestedNames: string[]
}

export const DuplicateDetector = () => {
  const [products, setProducts] = useState<Product[]>([])
  const [duplicates, setDuplicates] = useState<DuplicateGroup[]>([])
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadProducts = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const response = await fetch('/api/shopify/products')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch products')
      }

      setProducts(data.products || [])
    } catch (err) {
      console.error('Error loading products:', err)
      setError(err instanceof Error ? err.message : 'Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const analyzeDuplicates = async () => {
    try {
      setAnalyzing(true)
      setError(null)

      const response = await fetch('/api/analyze-duplicates', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ products }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze duplicates')
      }

      setDuplicates(data.duplicates || [])
    } catch (err) {
      console.error('Error analyzing duplicates:', err)
      setError(err instanceof Error ? err.message : 'Failed to analyze duplicates')
    } finally {
      setAnalyzing(false)
    }
  }

  const generateUniqueNames = async () => {
    try {
      setGenerating(true)
      setError(null)

      const response = await fetch('/api/generate-unique-names', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ duplicates }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate unique names')
      }

      setDuplicates(data.duplicates || [])
    } catch (err) {
      console.error('Error generating unique names:', err)
      setError(err instanceof Error ? err.message : 'Failed to generate unique names')
    } finally {
      setGenerating(false)
    }
  }

  const updateProductNames = async () => {
    try {
      setUpdating(true)
      setError(null)

      const response = await fetch('/api/update-product-names', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ duplicates }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update product names')
      }

      alert(`Successfully updated ${data.updatedCount} product names!`)
      // Reload products to reflect changes
      await loadProducts()
      setDuplicates([])
    } catch (err) {
      console.error('Error updating product names:', err)
      setError(err instanceof Error ? err.message : 'Failed to update product names')
    } finally {
      setUpdating(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const totalDuplicates = duplicates.reduce((sum, group) => sum + group.products.length, 0)
  const hasDuplicates = duplicates.length > 0
  const allNamesGenerated = duplicates.every(group => group.suggestedNames.length > 0)

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Product Name Duplicates</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <div className="flex items-center space-x-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading products...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Product Name Duplicates</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center h-64 space-y-4">
          <p className="text-red-500 text-center">{error}</p>
          <Button onClick={loadProducts} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Summary Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Duplicate Analysis</span>
            <div className="flex items-center space-x-2">
              <Badge variant="outline">
                {products.length} Total Products
              </Badge>
              {hasDuplicates && (
                <Badge variant="destructive">
                  {duplicates.length} Duplicate Groups
                </Badge>
              )}
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">
                {hasDuplicates 
                  ? `Found ${totalDuplicates} products with duplicate names across ${duplicates.length} groups`
                  : 'No duplicate product names found!'
                }
              </p>
              {hasDuplicates && (
                <p className="text-xs text-muted-foreground">
                  Each group contains products with the same name that need unique alternatives
                </p>
              )}
            </div>
            <div className="flex space-x-2">
              <Button
                onClick={analyzeDuplicates}
                disabled={analyzing || products.length === 0}
                variant="outline"
              >
                {analyzing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <AlertTriangle className="mr-2 h-4 w-4" />
                    Analyze Duplicates
                  </>
                )}
              </Button>
              {hasDuplicates && (
                <Button
                  onClick={generateUniqueNames}
                  disabled={generating}
                >
                  {generating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Wand2 className="mr-2 h-4 w-4" />
                      Generate Names
                    </>
                  )}
                </Button>
              )}
              {hasDuplicates && allNamesGenerated && (
                <Button
                  onClick={updateProductNames}
                  disabled={updating}
                  variant="destructive"
                >
                  {updating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="mr-2 h-4 w-4" />
                      Update All Names
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Duplicates List */}
      {hasDuplicates && (
        <Card className="h-[calc(100vh-400px)]">
          <CardHeader>
            <CardTitle>Duplicate Groups</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[calc(100vh-500px)]">
              <div className="space-y-4 p-4">
                {duplicates.map((group, index) => (
                  <Card key={index} className="border-l-4 border-l-orange-500">
                    <CardContent className="p-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-medium text-lg">{group.name}</h3>
                          <Badge variant="secondary">
                            {group.products.length} products
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Current Products */}
                          <div>
                            <h4 className="font-medium text-sm mb-2">Current Products:</h4>
                            <div className="space-y-1">
                              {group.products.map((product, idx) => (
                                <div key={product.id} className="text-sm p-2 bg-muted rounded">
                                  <div className="font-medium">{product.title}</div>
                                  <div className="text-xs text-muted-foreground">
                                    ID: {product.id} • Type: {product.product_type}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Suggested Names */}
                          <div>
                            <h4 className="font-medium text-sm mb-2">Suggested Names:</h4>
                            <div className="space-y-1">
                              {group.suggestedNames.length > 0 ? (
                                group.suggestedNames.map((name, idx) => (
                                  <div key={idx} className="text-sm p-2 bg-green-50 border border-green-200 rounded">
                                    <div className="font-medium text-green-800">{name}</div>
                                    <div className="text-xs text-green-600">
                                      For: {group.products[idx]?.title || 'Product ' + (idx + 1)}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="text-sm p-2 bg-muted rounded text-muted-foreground">
                                  Click "Generate Names" to create unique alternatives
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      )}

      {/* No Duplicates Message */}
      {!hasDuplicates && products.length > 0 && (
        <Card>
          <CardContent className="flex items-center justify-center h-32">
            <div className="text-center space-y-2">
              <CheckCircle className="h-8 w-8 text-green-500 mx-auto" />
              <p className="text-green-600 font-medium">No duplicate product names found!</p>
              <p className="text-sm text-muted-foreground">
                All your products have unique names
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
