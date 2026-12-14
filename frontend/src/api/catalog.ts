import { products, type Product } from '../data/catalog'

/** Becomes GET /api/v1/products once the backend exists. */
export async function fetchProducts(): Promise<Product[]> {
  return products
}
