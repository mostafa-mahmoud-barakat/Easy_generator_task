import { LoaderCircle } from 'lucide-react'

export function LoadingIndicator({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center justify-center gap-2" role="status">
      <LoaderCircle className="size-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      {label}
    </span>
  )
}

export function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="grid min-h-svh place-items-center bg-stone-100 px-4 text-stone-700">
      <LoadingIndicator label={label} />
    </div>
  )
}
