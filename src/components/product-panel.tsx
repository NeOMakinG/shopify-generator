'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Slider } from '@/components/ui/slider'
import { Loader2, Image as ImageIcon, Download, Eye } from 'lucide-react'
import { Product } from '@/types/product'
import Image from 'next/image'

interface ProductPanelProps {
  selectedProduct?: Product | null
}

export const ProductPanel = ({ selectedProduct }: ProductPanelProps) => {
  const [isGenerating, setIsGenerating] = useState(false)
  const [generatedImage, setGeneratedImage] = useState<string | null>(null)
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0)
  const [centeringStrategy, setCenteringStrategy] = useState<string>('auto')
  const [sizeReduction, setSizeReduction] = useState<number>(0.8)
  const [isGeneratingAI, setIsGeneratingAI] = useState(false)

  // Reset selected image index when product changes
  useEffect(() => {
    setSelectedImageIndex(0)
    setGeneratedImage(null)
  }, [selectedProduct?.id])


  const handleGenerateCenteredImage = async () => {
    if (!selectedProduct || selectedProduct.images.length === 0) return

    const selectedImage = selectedProduct.images[selectedImageIndex]
    if (!selectedImage) return

    try {
      setIsGenerating(true)
      setGeneratedImage(null)

      const response = await fetch('/api/center-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageUrl: selectedImage.src,
          productTitle: selectedProduct.title,
          strategy: centeringStrategy,
          sizeReduction: sizeReduction
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate centered image')
      }

      setGeneratedImage(data.imageUrl)

    } catch (error) {
      console.error('Error generating centered image:', error)
      alert('Failed to generate centered image: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setIsGenerating(false)
    }
  }

  const handleGenerateAICenteredImage = async () => {
    if (!selectedProduct || selectedProduct.images.length === 0) return

    const selectedImage = selectedProduct.images[selectedImageIndex]
    if (!selectedImage) return

    try {
      setIsGeneratingAI(true)
      setGeneratedImage(null)

      const response = await fetch('/api/generate-ai-centered-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageUrl: selectedImage.src,
          productTitle: selectedProduct.title,
          sizeReduction: sizeReduction
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate AI-centered image')
      }

      setGeneratedImage(data.imageUrl)

    } catch (error) {
      console.error('Error generating AI-centered image:', error)
      alert('Failed to generate AI-centered image: ' + (error instanceof Error ? error.message : 'Unknown error'))
    } finally {
      setIsGeneratingAI(false)
    }
  }

  const handleReplaceImage = async () => {
    if (!selectedProduct || !generatedImage) return

    const selectedImage = selectedProduct.images[selectedImageIndex]
    if (!selectedImage) return

    try {
      const response = await fetch('/api/shopify/update-product-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          imageUrl: generatedImage,
          imageId: selectedImage.id
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update product image')
      }

      alert('Product image updated successfully!')
      setGeneratedImage(null) // Clear the generated image after successful update
    } catch (error) {
      console.error('Error updating product image:', error)
      alert('Failed to update product image: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  if (!selectedProduct) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Product Actions</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Select a product to view actions</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Product Actions</span>
          <Badge variant="outline">
            {selectedProduct.title}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Product Info */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Type:</span>
              <p className="text-muted-foreground">{selectedProduct.product_type}</p>
            </div>
            <div>
              <span className="font-medium">Vendor:</span>
              <p className="text-muted-foreground">{selectedProduct.vendor}</p>
            </div>
            <div>
              <span className="font-medium">Status:</span>
              <Badge variant={selectedProduct.status === 'active' ? 'default' : 'secondary'}>
                {selectedProduct.status}
              </Badge>
            </div>
            <div>
              <span className="font-medium">Images:</span>
              <p className="text-muted-foreground">{selectedProduct.images.length}</p>
            </div>
          </div>

          {selectedProduct.tags.length > 0 && (
            <div>
              <span className="font-medium text-sm">Tags:</span>
              <div className="flex flex-wrap gap-1 mt-1">
                {selectedProduct.tags.map((tag, index) => (
                  <Badge key={index} variant="outline" className="text-xs">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Current Product Images */}
        {selectedProduct.images.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Select Image to Center</h4>
            <ScrollArea className="h-32">
              <div className="flex space-x-2">
                {selectedProduct.images.map((image, index) => (
                  <div 
                    key={image.id} 
                    className="flex-shrink-0 cursor-pointer"
                    onClick={() => setSelectedImageIndex(index)}
                  >
                    <div className={`w-20 h-20 relative overflow-hidden rounded-md border-2 transition-colors ${
                      selectedImageIndex === index 
                        ? 'border-primary ring-2 ring-primary/20' 
                        : 'border-border hover:border-primary/50'
                    }`}>
                      <Image
                        src={image.src}
                        alt={image.alt || `Product image ${index + 1}`}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                      {selectedImageIndex === index && (
                        <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
                          <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                            <span className="text-primary-foreground text-xs font-bold">✓</span>
                          </div>
                        </div>
                      )}
                    </div>
                    <p className={`text-xs text-center mt-1 ${
                      selectedImageIndex === index ? 'font-medium text-primary' : ''
                    }`}>
                      Image {index + 1}
                    </p>
                  </div>
                ))}
              </div>
            </ScrollArea>
            <p className="text-xs text-muted-foreground">
              Click on an image to select it for centering
            </p>
          </div>
        )}

        {/* Centering Strategy Selection */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Centering Strategy</h4>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant={centeringStrategy === 'auto' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCenteringStrategy('auto')}
            >
              Auto
            </Button>
            <Button
              variant={centeringStrategy === 'simple' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCenteringStrategy('simple')}
            >
              Simple
            </Button>
            <Button
              variant={centeringStrategy === 'smart' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCenteringStrategy('smart')}
            >
              Smart Crop
            </Button>
            <Button
              variant={centeringStrategy === 'color-replace' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setCenteringStrategy('color-replace')}
            >
              Color Clean
            </Button>
          </div>
          <div className="text-xs text-muted-foreground">
            {centeringStrategy === 'auto' && 'Automatically detects and cleans background'}
            {centeringStrategy === 'simple' && 'Simple centering with background cleaning'}
            {centeringStrategy === 'smart' && 'Smart cropping with edge detection'}
            {centeringStrategy === 'color-replace' && 'Color range replacement for cleaner backgrounds'}
          </div>
        </div>

        {/* Size Reduction Control */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Product Size</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Size Reduction</span>
              <span className="text-sm font-medium">{Math.round(sizeReduction * 100)}%</span>
            </div>
            <Slider
              value={[sizeReduction]}
              onValueChange={(value) => setSizeReduction(value[0])}
              min={0.5}
              max={1.0}
              step={0.05}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>50% (Smaller)</span>
              <span>100% (Original)</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Reduce product size to add more padding around it
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Actions</h4>
          
          <div className="grid grid-cols-1 gap-2">
            <Button
              onClick={handleGenerateCenteredImage}
              disabled={isGenerating || isGeneratingAI || selectedProduct.images.length === 0}
              className="w-full"
              size="lg"
              variant="outline"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Centering Image...
                </>
              ) : (
                <>
                  <ImageIcon className="mr-2 h-4 w-4" />
                  Center Image {selectedImageIndex + 1} (Sharp)
                </>
              )}
            </Button>
            
            <Button
              onClick={handleGenerateAICenteredImage}
              disabled={isGenerating || isGeneratingAI || selectedProduct.images.length === 0}
              className="w-full"
              size="lg"
            >
              {isGeneratingAI ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  AI Processing...
                </>
              ) : (
                <>
                  <ImageIcon className="mr-2 h-4 w-4" />
                  AI Center Image {selectedImageIndex + 1}
                </>
              )}
            </Button>
          </div>

          <div className="space-y-2 text-xs text-muted-foreground">
            <p><strong>Sharp Method:</strong> Fast local processing with background cleaning</p>
            <p><strong>AI Method:</strong> Intelligent product extraction preserving all details</p>
          </div>

          {selectedProduct.images.length === 0 && (
            <p className="text-xs text-muted-foreground text-center">
              This product has no images to work with
            </p>
          )}
        </div>


        {/* Generated Image Preview */}
        {generatedImage && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm">Image Comparison</h4>
            <div className="grid grid-cols-2 gap-3">
              {/* Original Image */}
              {selectedProduct.images[selectedImageIndex] && (
                <div className="space-y-2">
                  <h5 className="text-xs font-medium text-muted-foreground">Original</h5>
                  <div className="aspect-square relative overflow-hidden rounded-md border">
                    <Image
                      src={selectedProduct.images[selectedImageIndex].src}
                      alt="Original product image"
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 50vw, 25vw"
                    />
                  </div>
                </div>
              )}
              
              {/* Generated Image */}
              <div className="space-y-2">
                <h5 className="text-xs font-medium text-muted-foreground">Generated</h5>
                <div className="aspect-square relative overflow-hidden rounded-md border">
                  <Image
                    src={generatedImage}
                    alt="Generated centered product image"
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 50vw, 25vw"
                  />
                </div>
              </div>
            </div>
            
            <div className="flex gap-2">
              <Button 
                onClick={handleReplaceImage}
                className="flex-1"
                size="sm"
              >
                <ImageIcon className="mr-2 h-3 w-3" />
                Replace in Shopify
              </Button>
              <Button 
                size="sm" 
                variant="outline" 
                onClick={() => setGeneratedImage(null)}
              >
                Cancel
              </Button>
            </div>
            
            <p className="text-xs text-muted-foreground text-center">
              Review the generated image and click "Replace in Shopify" to update the product
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
