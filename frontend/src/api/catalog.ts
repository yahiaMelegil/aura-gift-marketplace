import { occasions, products, type Occasion, type Product } from '../data/catalog'

/** Becomes GET /api/v1/products once the backend exists. */
export async function fetchProducts(): Promise<Product[]> {
  return products
}

/** Becomes GET /api/v1/occasions once the backend exists. */
export async function fetchOccasions(): Promise<Occasion[]> {
  return occasions
}
