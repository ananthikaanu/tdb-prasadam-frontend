import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

const FIRST_LOCATION_KEY = 'default'

export function usePageHeadingFocus() {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const { key } = useLocation()
  const [isFirstPage] = useState(key === FIRST_LOCATION_KEY)

  useEffect(() => {
    if (!isFirstPage) headingRef.current?.focus()
  }, [isFirstPage])

  return headingRef
}
