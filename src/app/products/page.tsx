'use client'

import { useState } from 'react'
import { ProductList } from '@/components/product-list'
import { ProductPanel } from '@/components/product-panel'
import { Navigation } from '@/components/navigation'
import { Product } from '@/types/product'

export default function ProductsPage() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)

  const handleProductSelect = (product: Product) => {
    setSelectedProduct(product)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Shopify Products</h1>
          <p className="text-muted-foreground">
            Manage and enhance your product images
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-200px)]">
          {/* Product List */}
          <div className="flex-1">
            <ProductList 
              onProductSelect={handleProductSelect}
              selectedProduct={selectedProduct}
            />
          </div>

          {/* Product Panel */}
          <div className="flex-1">
            <ProductPanel selectedProduct={selectedProduct} />
          </div>
        </div>
      </div>
    </div>
  )
}
