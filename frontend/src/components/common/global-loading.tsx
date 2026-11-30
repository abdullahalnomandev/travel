import React from 'react'

export default function GlobalLoading() {
  return (
    <div className="flex flex-col items-center justify-center">
      <svg
        className="mr-3 size-12 animate-spin text-primary"
        viewBox="0 0 24 24"
        fill="none"
      >
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
        />
      </svg>
      <span className="text-gray-500 block mt-3">Loading...</span>
    </div>
  )
}