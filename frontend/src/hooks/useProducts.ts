import { useQuery } from '@tanstack/react-query'
import { fetchProducts } from '../api/catalog'

export const useProducts = () => useQuery({ queryKey: ['products'], queryFn: fetchProducts })
