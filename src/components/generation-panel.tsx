'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { ProductImage, GeneratedContent, GenerationProgress } from '@/types'
import { useProductGeneration, convertImageToBase64 } from '@/hooks/use-product-generation'
import { useShopifyIntegration } from '@/hooks/use-shopify-integration'
import { useShopifyCategories } from '@/hooks/use-shopify-categories'
import { Loader2, Download, Eye, Upload, RefreshCw } from 'lucide-react'
import Image from 'next/image'

interface GenerationPanelProps {
  selectedImage?: ProductImage
  selectedImages?: ProductImage[]
}

export const GenerationPanel = ({ selectedImage, selectedImages = [] }: GenerationPanelProps) => {
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent>({})
  const [progress, setProgress] = useState<GenerationProgress>({
    productImage: false,
    lifestyleImage: false,
    description: false,
    title: false,
  })
  const [isGenerating, setIsGenerating] = useState(false)
  const [isGeneratingAll, setIsGeneratingAll] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState<string>('')

  // Debug logging
  console.log('GenerationPanel - selectedImage:', selectedImage?.name)
  console.log('GenerationPanel - selectedImages:', selectedImages.length, selectedImages.map(img => img.name))
  const [bulkProgress, setBulkProgress] = useState({ current: 0, total: 0, currentImage: '' })

  const generateMutation = useProductGeneration()
  const shopifyMutation = useShopifyIntegration()
  const { data: categoriesData, isLoading: categoriesLoading, refetch: refetchCategories } = useShopifyCategories()

  const handleGenerateAll = async () => {
    if (!selectedImage) return

    setIsGenerating(true)
    setProgress({
      productImage: false,
      lifestyleImage: false,
      description: false,
      title: false,
    })

    const types = ['product', 'lifestyle', 'description', 'title'] as const

    for (const type of types) {
      try {
        // Convert image to base64 before sending
        const imageData = await convertImageToBase64(selectedImage.url)
        
        const result = await generateMutation.mutateAsync({
          imageData,
          type,
        })

        setGeneratedContent(prev => ({
          ...prev,
          [type === 'product' ? 'productImage' : 
           type === 'lifestyle' ? 'lifestyleImage' :
           type === 'description' ? 'description' : 'title']: result.result
        }))

        setProgress(prev => ({
          ...prev,
          [type === 'product' ? 'productImage' : 
           type === 'lifestyle' ? 'lifestyleImage' :
           type === 'description' ? 'description' : 'title']: true
        }))
      } catch (error) {
        console.error(`Error generating ${type}:`, error)
      }
    }

    setIsGenerating(false)
  }

  const handleGenerateAllProducts = async () => {
    // Category selection is now optional - will create products without category assignment
    console.log('Starting bulk generation...', selectedCategory ? `Category: ${selectedCategory}` : 'No category selected')

    // Use selected images if any, otherwise fetch all images
    let imagesToProcess = selectedImages.length > 0 ? selectedImages : []

    if (imagesToProcess.length === 0) {
      try {
        // Fetch all images from the API
        const imagesResponse = await fetch('/api/images')
        if (!imagesResponse.ok) {
          throw new Error('Failed to fetch images')
        }

        imagesToProcess = await imagesResponse.json()
        if (imagesToProcess.length === 0) {
          alert('No images found in the source folder')
          return
        }
      } catch (error) {
        alert(`Failed to fetch images: ${error}`)
        return
      }
    }

    try {

      setIsGeneratingAll(true)
      setBulkProgress({ current: 0, total: imagesToProcess.length, currentImage: '' })

      let successCount = 0
      let errorCount = 0

      for (let i = 0; i < imagesToProcess.length; i++) {
        const image = imagesToProcess[i]
        setBulkProgress({ 
          current: i + 1, 
          total: imagesToProcess.length, 
          currentImage: image.name 
        })

        try {
          // Convert image to base64
          const imageData = await convertImageToBase64(image.url)
          
          // Generate all content for this image
          const types = ['product', 'lifestyle', 'description', 'title'] as const
          const results: any = {}

          for (const type of types) {
            const result = await generateMutation.mutateAsync({
              imageData,
              type,
            })
            results[type] = result.result
          }

          // Push to Shopify
          await shopifyMutation.mutateAsync({
            title: results.title,
            description: results.description,
            productImage: results.product,
            lifestyleImage: results.lifestyle,
            categoryId: selectedCategory,
          })

          successCount++
        } catch (error) {
          console.error(`Error processing ${image.name}:`, error)
          errorCount++
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 1000))
      }

      setIsGeneratingAll(false)
      setBulkProgress({ current: 0, total: 0, currentImage: '' })
      
      alert(`Bulk generation completed!\n✅ Success: ${successCount} products\n❌ Errors: ${errorCount} products`)
      
    } catch (error) {
      setIsGeneratingAll(false)
      setBulkProgress({ current: 0, total: 0, currentImage: '' })
      alert(`Failed to generate all products: ${error}`)
    }
  }

  const handlePushToShopify = async () => {
    if (!generatedContent.title || !generatedContent.description || !generatedContent.productImage || !generatedContent.lifestyleImage) {
      alert('Please generate all content (title, description, and images) before pushing to Shopify')
      return
    }

    try {
      await shopifyMutation.mutateAsync({
        title: generatedContent.title,
        description: generatedContent.description,
        productImage: generatedContent.productImage,
        lifestyleImage: generatedContent.lifestyleImage,
        categoryId: selectedCategory,
      })
      
      alert('Product successfully created in Shopify!')
    } catch (error) {
      alert(`Failed to create product in Shopify: ${error}`)
    }
  }

  const handleGenerateSingle = async (type: 'product' | 'lifestyle' | 'description' | 'title') => {
    if (!selectedImage) return

    try {
      // Convert image to base64 before sending
      const imageData = await convertImageToBase64(selectedImage.url)
      
      const result = await generateMutation.mutateAsync({
        imageData,
        type,
      })

      setGeneratedContent(prev => ({
        ...prev,
        [type === 'product' ? 'productImage' : 
         type === 'lifestyle' ? 'lifestyleImage' :
         type === 'description' ? 'description' : 'title']: result.result
      }))

      setProgress(prev => ({
        ...prev,
        [type === 'product' ? 'productImage' : 
         type === 'lifestyle' ? 'lifestyleImage' :
         type === 'description' ? 'description' : 'title']: true
      }))
    } catch (error) {
      console.error(`Error generating ${type}:`, error)
    }
  }

  const totalProgress = Object.values(progress).filter(Boolean).length
  const progressPercentage = (totalProgress / 4) * 100

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Product Generation</span>
          {selectedImage && (
            <Badge variant="outline">
              {selectedImage.name}
            </Badge>
          )}
          {selectedImages.length > 0 && !selectedImage && (
            <Badge variant="outline">
              {selectedImages.length} images selected
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {!selectedImage && selectedImages.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            <p>Select an image to start generating content</p>
          </div>
        ) : (
          <>
            {selectedImage && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium">Generation Progress</h3>
                  <span className="text-sm text-muted-foreground">
                    {totalProgress}/4 completed
                  </span>
                </div>
                <Progress value={progressPercentage} className="w-full" />
              </div>
            )}


            {/* Category Selection */}
            <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-sm">Shopify Category</h4>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => refetchCategories()}
                  disabled={categoriesLoading}
                >
                  <RefreshCw className={`h-3 w-3 ${categoriesLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
              
              {categoriesLoading ? (
                <div className="text-sm text-muted-foreground">Loading categories...</div>
              ) : categoriesData?.categories ? (
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm border rounded-md bg-background"
                >
                  <option value="">Select a category (optional)</option>
                  {categoriesData.categories.map((category) => (
                    <option key={category.id} value={category.id.toString()}>
                      {category.title} ({category.product_count} products)
                    </option>
                  ))}
                </select>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Failed to load categories. Check your Shopify credentials.
                </div>
              )}
            </div>

            {selectedImage && (
<>
              <div className="space-y-4">
                <Button
                  onClick={handleGenerateAll}
                  disabled={isGenerating}
                  className="w-full"
                  size="lg"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating All Content...
                    </>
                  ) : (
                    'Generate All Content'
                  )}
                </Button>

                <Button
                  onClick={handlePushToShopify}
                  disabled={shopifyMutation.isPending || totalProgress < 4}
                  className="w-full"
                  size="lg"
                  variant="secondary"
                >
                  {shopifyMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Pushing to Shopify...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Push to Shopify
                    </>
                  )}
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateSingle('product')}
                  disabled={isGenerating}
                >
                  Product Image
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateSingle('lifestyle')}
                  disabled={isGenerating}
                >
                  Lifestyle Image
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateSingle('description')}
                  disabled={isGenerating}
                >
                  Description
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleGenerateSingle('title')}
                  disabled={isGenerating}
                >
                  Title
                </Button>
              </div>
</>
            )}

            {/* Bulk Generation Section */}
            <div className="border-t pt-4">
                <h4 className="font-medium text-sm mb-3">
                  {selectedImages.length > 0 ? 'Bulk Generation' : 'Bulk Generation'}
                </h4>
                
                {selectedImages.length > 0 && !selectedImage && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>{selectedImages.length} images selected</strong> for bulk processing. 
                      Use the button below to generate and push all selected products to Shopify.
                    </p>
                  </div>
                )}
                
                {isGeneratingAll && (
                  <div className="mb-4 p-3 bg-muted rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">
                        Processing {bulkProgress.current} of {bulkProgress.total}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {Math.round((bulkProgress.current / bulkProgress.total) * 100)}%
                      </span>
                    </div>
                    <Progress 
                      value={(bulkProgress.current / bulkProgress.total) * 100} 
                      className="w-full mb-2" 
                    />
                    <p className="text-xs text-muted-foreground">
                      Current: {bulkProgress.currentImage}
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleGenerateAllProducts}
                  disabled={isGeneratingAll}
                  className="w-full"
                  size="lg"
                  variant="destructive"
                >
                  {isGeneratingAll ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating Products...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      {selectedImages.length > 0 
                        ? `Generate & Push ${selectedImages.length} Selected Products`
                        : 'Generate & Push All Products'
                      }
                    </>
                  )}
                </Button>
                
                <p className="text-xs text-muted-foreground mt-2 text-center">
                  {selectedImages.length > 0 
                    ? `This will process ${selectedImages.length} selected images and push them to Shopify`
                    : 'This will process all images in the source folder and push them to Shopify'
                  }
                  {selectedCategory ? ' in the selected category' : ' (no category assignment)'}
                </p>
              </div>

            {selectedImage && (
              <ScrollArea className="h-[400px]">
                <div className="space-y-4">
                {/* Product Image */}
                {generatedContent.productImage && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Product Image</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="aspect-square relative overflow-hidden rounded-md border">
                        <Image
                          src={generatedContent.productImage}
                          alt="Generated product image"
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 50vw"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="flex-1">
                          <Eye className="mr-2 h-3 w-3" />
                          View
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1">
                          <Download className="mr-2 h-3 w-3" />
                          Download
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Lifestyle Image */}
                {generatedContent.lifestyleImage && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Lifestyle Image</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <div className="aspect-square relative overflow-hidden rounded-md border">
                        <Image
                          src={generatedContent.lifestyleImage}
                          alt="Generated lifestyle image"
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 100vw, 50vw"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="flex-1">
                          <Eye className="mr-2 h-3 w-3" />
                          View
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1">
                          <Download className="mr-2 h-3 w-3" />
                          Download
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Description */}
                {generatedContent.description && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">SEO Description</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-sm whitespace-pre-wrap">
                        {generatedContent.description}
                      </div>
                      <Button size="sm" variant="outline" className="mt-2 w-full">
                        <Download className="mr-2 h-3 w-3" />
                        Copy Description
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Title */}
                {generatedContent.title && (
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Product Title</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-sm font-medium">
                        {generatedContent.title}
                      </div>
                      <Button size="sm" variant="outline" className="mt-2 w-full">
                        <Download className="mr-2 h-3 w-3" />
                        Copy Title
                      </Button>
                    </CardContent>
                  </Card>
                )}
                </div>
              </ScrollArea>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
