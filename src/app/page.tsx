'use client'

import { useState } from 'react'
import { ImageList } from '@/components/image-list'
import { GenerationPanel } from '@/components/generation-panel'
import { Navigation } from '@/components/navigation'
import { ProductImage } from '@/types'

export default function Home() {
  const [selectedImage, setSelectedImage] = useState<ProductImage>()
  const [selectedImages, setSelectedImages] = useState<ProductImage[]>([])

  const handleImageSelect = (image: ProductImage) => {
    setSelectedImage(image)
  }

  const handleImagesSelect = (images: ProductImage[]) => {
    console.log('Page - handleImagesSelect called with:', images.length, images.map(img => img.name))
    setSelectedImages(images)
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="container mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Shopify Product Generator</h1>
          <p className="text-muted-foreground mt-2">
            Generate product images and SEO-optimized descriptions using AI
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-[calc(100vh-200px)]">
          <ImageList 
            onImageSelect={handleImageSelect}
            onImagesSelect={handleImagesSelect}
            selectedImage={selectedImage}
            selectedImages={selectedImages}
          />
          <GenerationPanel 
            selectedImage={selectedImage} 
            selectedImages={selectedImages}
          />
        </div>
      </div>
    </div>
  )
}
