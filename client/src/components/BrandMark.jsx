import React from 'react'
import { FileText } from 'lucide-react'

const SIZES = {
  sm: { box: 'h-8 w-8 rounded-lg', icon: 16 },
  md: { box: 'h-9 w-9 rounded-xl', icon: 18 },
  lg: { box: 'h-14 w-14 rounded-2xl', icon: 26 },
}

export const BrandMark = ({ size = 'md', className = '' }) => {
  const { box, icon } = SIZES[size] ?? SIZES.md

  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center bg-gradient-to-br from-teal-600 to-cyan-700 text-white shadow-lift ${box} ${className}`}
    >
      <FileText size={icon} strokeWidth={2.1} />
    </span>
  )
}
