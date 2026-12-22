interface LoadingMessageProps {
  label: string
}

export default function LoadingMessage({ label }: LoadingMessageProps) {
  return (
    <output className="block py-6 text-stone-700">{label}</output>
  )
}
