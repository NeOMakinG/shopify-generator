'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Loader2, CheckCircle, XCircle, RefreshCw, ArrowRight } from 'lucide-react'
import { Progress } from '@/components/ui/progress'

interface ProductToUpdate {
  id: string;
  originalTitle: string;
  newTitle: string;
}

export const ProperCaseConverter = () => {
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [productsToUpdate, setProductsToUpdate] = useState<ProductToUpdate[]>([])
  const [totalProducts, setTotalProducts] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [updateProgress, setUpdateProgress] = useState(0)
  const [updateStatus, setUpdateStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [updateResults, setUpdateResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null)

  const handleAnalyzeProducts = async () => {
    setIsAnalyzing(true)
    setError(null)
    setProductsToUpdate([])
    setUpdateResults(null)
    setUpdateStatus('idle')

    try {
      const response = await fetch('/api/convert-to-proper-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to analyze products')
      }

      setProductsToUpdate(data.products || [])
      setTotalProducts(data.totalProducts || 0)

    } catch (err) {
      console.error('Error analyzing products:', err)
      setError(err instanceof Error ? err.message : 'Failed to analyze products')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const handleUpdateAllNames = async () => {
    if (productsToUpdate.length === 0) return

    setIsUpdating(true)
    setUpdateProgress(0)
    setUpdateStatus('idle')
    setError(null)
    setUpdateResults(null)

    try {
      const response = await fetch('/api/bulk-update-product-names', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: productsToUpdate }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update product names')
      }

      setUpdateResults(data.results)
      setUpdateStatus(data.results.failed === 0 ? 'success' : 'error')
      setUpdateProgress(100)

      if (data.results.failed === 0) {
        alert(`Successfully updated ${data.results.success} product names!`)
        setProductsToUpdate([]) // Clear the list after successful update
      } else {
        alert(`Updated ${data.results.success} products successfully, but ${data.results.failed} failed. Check the details below.`)
      }

    } catch (err) {
      console.error('Error updating names:', err)
      setError(err instanceof Error ? err.message : 'Failed to update names')
      setUpdateStatus('error')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Product Name Case Converter</CardTitle>
        <p className="text-sm text-muted-foreground">
          Convert all product names to proper case (first word and first word after '-' uppercase, rest lowercase). 
          Automatically ensures all names remain unique across your entire store.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Analysis Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium">Step 1: Analyze Products</h3>
              <p className="text-sm text-muted-foreground">
                Scan all products to find names that need case conversion
              </p>
            </div>
            <Button 
              onClick={handleAnalyzeProducts} 
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Analyze Products
                </>
              )}
            </Button>
          </div>

          {totalProducts > 0 && (
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-sm text-blue-800">
                <strong>Analysis Complete:</strong> Found {totalProducts} total products, {productsToUpdate.length} need case conversion.
              </p>
            </div>
          )}
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-100 border border-red-300 text-red-800 rounded-md">
            <p className="text-sm font-medium">Error: {error}</p>
          </div>
        )}

        {/* Products Preview */}
        {productsToUpdate.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Step 2: Review Changes</h3>
                <p className="text-sm text-muted-foreground">
                  {productsToUpdate.length} products will be updated
                </p>
              </div>
              <Button 
                onClick={handleUpdateAllNames} 
                disabled={isUpdating || productsToUpdate.length === 0}
                className="bg-green-600 hover:bg-green-700 text-white"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating Names ({Math.round(updateProgress)}%)...
                  </>
                ) : (
                  <>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Update All Names
                  </>
                )}
              </Button>
            </div>

            {isUpdating && (
              <Progress value={updateProgress} className="w-full" />
            )}

            <ScrollArea className="h-[300px] border rounded-md p-4">
              <div className="space-y-2">
                {productsToUpdate.map((product, index) => (
                  <div key={product.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-md">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-medium text-muted-foreground">
                          {index + 1}.
                        </span>
                        <span className="text-sm line-through text-red-600">
                          {product.originalTitle}
                        </span>
                        <ArrowRight className="h-3 w-3 text-muted-foreground" />
                        <span className="text-sm font-medium text-green-600">
                          {product.newTitle}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground ml-6">
                        ID: {product.id.substring(0, 8)}...
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* Update Results */}
        {updateResults && (
          <div className="space-y-4">
            <h3 className="font-medium">Update Results</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-800">
                    Success: {updateResults.success}
                  </span>
                </div>
              </div>
              <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                <div className="flex items-center space-x-2">
                  <XCircle className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-800">
                    Failed: {updateResults.failed}
                  </span>
                </div>
              </div>
            </div>

            {updateResults.errors.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-medium text-red-800">Errors:</h4>
                <ScrollArea className="h-32 border rounded-md p-2">
                  {updateResults.errors.map((error, index) => (
                    <p key={index} className="text-xs text-red-600 mb-1">
                      {error}
                    </p>
                  ))}
                </ScrollArea>
              </div>
            )}
          </div>
        )}

        {/* Status Messages */}
        {updateStatus === 'success' && (
          <div className="p-3 bg-green-100 border border-green-300 text-green-800 rounded-md">
            <p className="text-sm font-medium flex items-center">
              <CheckCircle className="mr-2 h-4 w-4" /> 
              All product names updated successfully!
            </p>
          </div>
        )}

        {updateStatus === 'error' && updateResults && updateResults.failed > 0 && (
          <div className="p-3 bg-red-100 border border-red-300 text-red-800 rounded-md">
            <p className="text-sm font-medium flex items-center">
              <XCircle className="mr-2 h-4 w-4" /> 
              Some updates failed. Check the error details above.
            </p>
          </div>
        )}

        {productsToUpdate.length === 0 && totalProducts > 0 && !isAnalyzing && (
          <div className="p-4 bg-green-100 border border-green-300 text-green-800 rounded-md">
            <p className="text-sm font-medium">All product names are already in proper case!</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
