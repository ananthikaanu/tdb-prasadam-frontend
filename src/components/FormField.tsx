import type { ReactNode } from 'react'

interface FormFieldProps {
  id: string
  label: string
  error: string | undefined
  children: ReactNode
}

export default function FormField({ id, label, error, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-red-800">
          {error}
        </p>
      )}
    </div>
  )
}
