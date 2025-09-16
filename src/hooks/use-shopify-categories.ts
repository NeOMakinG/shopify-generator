import { useQuery } from '@tanstack/react-query'

interface ShopifyCategory {
  id: number
  title: string
  handle: string
  product_count: number
}

interface CategoriesResponse {
  success: boolean
  categories: ShopifyCategory[]
  message: string
}

const fetchCategories = async (): Promise<CategoriesResponse> => {
  const response = await fetch('/api/shopify/categories')

  if (!response.ok) {
    const errorData = await response.json()
    throw new Error(errorData.error || 'Failed to fetch categories')
  }

  return response.json()
}

export const useShopifyCategories = () => {
  return useQuery({
    queryKey: ['shopify-categories'],
    queryFn: fetchCategories,
    staleTime: 1000 * 60 * 5, // 5 minutes
    retry: 1,
  })
}
