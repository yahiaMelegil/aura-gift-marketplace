import { createContext, useContext } from 'react'
import type { ApiError } from '../api/client'

export const RefusalContext = createContext<(error: ApiError) => void>(() => {})

/** Says why the server refused, in the shared dialog. */
export const useRefusal = () => useContext(RefusalContext)
