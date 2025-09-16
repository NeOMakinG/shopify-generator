'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Loader2, RefreshCw } from 'lucide-react'
import { Product } from '@/types/product'
import Image from 'next/image'

interface ProductListProps {
  onProductSelect: (product: Product) => void
  selectedProduct?: Product | null
}

export const ProductList = ({ onProductSelect, selectedProduct }: ProductListProps) => {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [loadingMessage, setLoadingMessage] = useState('Loading products...')

  const loadProducts = async () => {
    try {
      setLoading(true)
      setError(null)
      setLoadingMessage('Loading products...')
      
      const response = await fetch('/api/shopify/products')
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch products')
      }

      setProducts(data.products || [])
      setLoadingMessage(`Loaded ${data.products?.length || 0} products`)
    } catch (err) {
      console.error('Error loading products:', err)
      setError(err instanceof Error ? err.message : 'Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadProducts()
  }, [])

  const handleRefresh = () => {
    loadProducts()
  }

  if (loading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Products</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>{loadingMessage}</span>
            <span className="text-xs text-muted-foreground">
              Fetching all products from Shopify...
            </span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Products</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center h-64 space-y-4">
          <p className="text-red-500 text-center">{error}</p>
          <Button onClick={handleRefresh} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle>Products ({products.length})</CardTitle>
        <Button onClick={handleRefresh} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[calc(100vh-300px)]">
          <div className="space-y-2 p-4">
            {products.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>No products found</p>
              </div>
            ) : (
              products.map((product) => (
                <Card
                  key={product.id}
                  className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                    selectedProduct?.id === product.id ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => onProductSelect(product)}
                >
                  <CardContent className="p-4">
                    <div className="flex space-x-4">
                      {/* Product Image */}
                      <div className="flex-shrink-0">
                        {product.images.length > 0 ? (
                          <div className="w-16 h-16 relative overflow-hidden rounded-md border">
                            <Image
                              src={product.images[0].src}
                              alt={product.images[0].alt || product.title}
                              fill
                              className="object-cover"
                              sizes="64px"
                            />
                          </div>
                        ) : (
                          <div className="w-16 h-16 bg-muted rounded-md border flex items-center justify-center">
                            <span className="text-xs text-muted-foreground">No image</span>
                          </div>
                        )}
                      </div>

                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-sm truncate">
                          {product.title}
                        </h3>
                        <p className="text-xs text-muted-foreground truncate">
                          {product.product_type} • {product.vendor}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {product.status}
                          </Badge>
                          {product.images.length > 0 && (
                            <Badge variant="secondary" className="text-xs">
                              {product.images.length} image{product.images.length !== 1 ? 's' : ''}
                            </Badge>
                          )}
                        </div>
                        {product.variants.length > 0 && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {product.variants[0].price} {product.variants[0].price && '€'}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
