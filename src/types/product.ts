export interface Product {
  id: string
  title: string
  handle: string
  description: string
  images: ProductImage[]
  variants: ProductVariant[]
  tags: string[]
  product_type: string
  vendor: string
  created_at: string
  updated_at: string
  status: string
}

export interface ProductImage {
  id: string
  src: string
  alt: string
  width: number
  height: number
  position: number
}

export interface ProductVariant {
  id: string
  title: string
  price: string
  compare_at_price?: string
  sku?: string
  inventory_quantity: number
  weight: number
  weight_unit: string
  requires_shipping: boolean
  taxable: boolean
}
