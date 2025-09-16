'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ProductImage } from '@/types'
import Image from 'next/image'
import { Check, Square } from 'lucide-react'

interface ImageListProps {
  onImageSelect: (image: ProductImage) => void
  onImagesSelect: (images: ProductImage[]) => void
  selectedImage?: ProductImage
  selectedImages?: ProductImage[]
}

export const ImageList = ({ onImageSelect, onImagesSelect, selectedImage, selectedImages = [] }: ImageListProps) => {
  const [images, setImages] = useState<ProductImage[]>([])
  const [loading, setLoading] = useState(true)
  const [multiSelectMode, setMultiSelectMode] = useState(false)

  useEffect(() => {
    const loadImages = async () => {
      try {
        // In a real app, you'd fetch from an API
        // For now, we'll simulate loading images from the source-images folder
        const response = await fetch('/api/images')
        if (response.ok) {
          const imageData = await response.json()
          setImages(imageData)
        } else {
          // Fallback: show placeholder message
          setImages([])
        }
      } catch (error) {
        console.error('Error loading images:', error)
        setImages([])
      } finally {
        setLoading(false)
      }
    }

    loadImages()
  }, [])

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files) return

    const newImages: ProductImage[] = Array.from(files).map((file, index) => ({
      id: `upload-${Date.now()}-${index}`,
      name: file.name,
      url: URL.createObjectURL(file),
      file,
    }))

    setImages(prev => [...prev, ...newImages])
  }

  const handleImageClick = (image: ProductImage) => {
    console.log('ImageList - handleImageClick:', image.name, 'multiSelectMode:', multiSelectMode)
    if (multiSelectMode) {
      const isSelected = selectedImages.some(selected => selected.id === image.id)
      console.log('ImageList - isSelected:', isSelected, 'current selection:', selectedImages.length)
      if (isSelected) {
        // Remove from selection
        const newSelection = selectedImages.filter(selected => selected.id !== image.id)
        console.log('ImageList - removing from selection, new count:', newSelection.length)
        onImagesSelect(newSelection)
      } else {
        // Add to selection
        const newSelection = [...selectedImages, image]
        console.log('ImageList - adding to selection, new count:', newSelection.length)
        onImagesSelect(newSelection)
      }
    } else {
      onImageSelect(image)
    }
  }

  const handleSelectAll = () => {
    console.log('ImageList - handleSelectAll called, current selection:', selectedImages.length, 'total images:', images.length)
    if (selectedImages.length === images.length) {
      // Deselect all
      console.log('ImageList - deselecting all')
      onImagesSelect([])
    } else {
      // Select all
      console.log('ImageList - selecting all images')
      onImagesSelect([...images])
    }
  }

  const isImageSelected = (image: ProductImage) => {
    return selectedImages.some(selected => selected.id === image.id)
  }

  if (loading) {
    return (
      <Card className="h-full">
        <CardContent className="p-6">
          <div className="flex items-center justify-center h-32">
            <div className="text-muted-foreground">Loading images...</div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full">
      <CardContent className="p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Source Images</h2>
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{images.length} images</Badge>
              {multiSelectMode && (
                <Badge variant="outline">{selectedImages.length} selected</Badge>
              )}
            </div>
          </div>

          {/* Multi-select controls */}
          <div className="flex items-center gap-2">
            <Button
              variant={multiSelectMode ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setMultiSelectMode(!multiSelectMode)
                if (multiSelectMode) {
                  onImagesSelect([])
                }
              }}
            >
              {multiSelectMode ? <Check className="h-3 w-3 mr-1" /> : <Square className="h-3 w-3 mr-1" />}
              {multiSelectMode ? 'Multi-select' : 'Select Mode'}
            </Button>
            
            {multiSelectMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSelectAll}
              >
                {selectedImages.length === images.length ? 'Deselect All' : 'Select All'}
              </Button>
            )}
          </div>
          
          <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4">
            <input
              type="file"
              multiple
              accept="image/*"
              onChange={handleFileUpload}
              className="w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-primary file:text-primary-foreground hover:file:bg-primary/90"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Upload images to the source-images folder or drag and drop them here
            </p>
          </div>

          <ScrollArea className="h-[400px]">
            <div className="grid grid-cols-2 gap-3">
              {images.map((image) => {
                const isSelected = multiSelectMode ? isImageSelected(image) : selectedImage?.id === image.id
                const isMultiSelected = multiSelectMode && isImageSelected(image)
                
                return (
                  <Card
                    key={image.id}
                    className={`cursor-pointer transition-all hover:shadow-md relative ${
                      isSelected
                        ? 'ring-2 ring-primary'
                        : ''
                    } ${isMultiSelected ? 'bg-primary/5' : ''}`}
                    onClick={() => handleImageClick(image)}
                  >
                    <CardContent className="p-2">
                      <div className="aspect-square relative overflow-hidden rounded-md">
                        <Image
                          src={image.url}
                          alt={image.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 50vw, 25vw"
                        />
                        {multiSelectMode && (
                          <div className="absolute top-2 right-2">
                            <Checkbox
                              checked={isImageSelected(image)}
                              readOnly
                              className="bg-white/90"
                            />
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 truncate">
                        {image.name}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
            
            {images.length === 0 && (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <div className="text-center">
                  <p className="text-sm">No images found</p>
                  <p className="text-xs">Upload some images to get started</p>
                </div>
              </div>
            )}
          </ScrollArea>
        </div>
      </CardContent>
    </Card>
  )
}
