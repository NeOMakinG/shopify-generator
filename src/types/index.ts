export interface ProductImage {
  id: string
  name: string
  url: string
  file: File
}

export interface GeneratedContent {
  productImage?: string
  lifestyleImage?: string
  description?: string
  title?: string
}

export interface GenerationProgress {
  productImage: boolean
  lifestyleImage: boolean
  description: boolean
  title: boolean
}

export type GenerationType = 'product' | 'lifestyle' | 'description' | 'title'
