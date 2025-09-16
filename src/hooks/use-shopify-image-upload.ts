import { useMutation } from '@tanstack/react-query'

interface UploadImageRequest {
  imageData: string
  filename?: string
}

interface UploadImageResponse {
  success: boolean
  imageUrl: string
  message: string
}

const uploadImage = async (data: UploadImageRequest): Promise<UploadImageResponse> => {
  const response = await fetch('/api/shopify/upload-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to upload image to Shopify')
  }

  return response.json()
}

export const useShopifyImageUpload = () => {
  return useMutation({
    mutationFn: uploadImage,
    onError: (error) => {
      console.error('Shopify image upload error:', error)
    },
  })
}
