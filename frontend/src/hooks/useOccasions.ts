import { useQuery } from '@tanstack/react-query'
import { fetchOccasions } from '../api/catalog'

export const useOccasions = () => useQuery({ queryKey: ['occasions'], queryFn: fetchOccasions })
