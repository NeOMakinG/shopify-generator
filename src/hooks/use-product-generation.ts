import { useMutation } from '@tanstack/react-query'
import { GenerationType } from '@/types'

interface GenerateProductRequest {
  imageData: string
  type: GenerationType
}

interface GenerateProductResponse {
  result: string
  type: GenerationType
}

// Helper function to convert image to base64
const convertImageToBase64 = async (imageUrl: string): Promise<string> => {
  try {
    const response = await fetch(imageUrl)
    const blob = await response.blob()
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch (error) {
    throw new Error('Failed to convert image to base64')
  }
}

const generateProduct = async ({ imageData, type }: GenerateProductRequest): Promise<GenerateProductResponse> => {
  const response = await fetch('/api/generate-product', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ imageData, type }),
  })

  if (!response.ok) {
    throw new Error('Failed to generate product content')
  }

  return response.json()
}

export const useProductGeneration = () => {
  return useMutation({
    mutationFn: generateProduct,
    onError: (error) => {
      console.error('Generation error:', error)
    },
  })
}

export { convertImageToBase64 }
