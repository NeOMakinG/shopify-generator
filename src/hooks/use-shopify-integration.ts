import { useMutation } from '@tanstack/react-query'

interface CreateShopifyProductRequest {
  title: string
  description: string
  productImage: string
  lifestyleImage: string
  categoryId?: string
}

interface CreateShopifyProductResponse {
  success: boolean
  product: any
  message: string
}

const createShopifyProduct = async (data: CreateShopifyProductRequest): Promise<CreateShopifyProductResponse> => {
  const response = await fetch('/api/shopify/create-product', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to create product in Shopify')
  }

  return response.json()
}

export const useShopifyIntegration = () => {
  return useMutation({
    mutationFn: createShopifyProduct,
    onError: (error) => {
      console.error('Shopify integration error:', error)
    },
  })
}
