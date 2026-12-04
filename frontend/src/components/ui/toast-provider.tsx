import { X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ToastContext, type ToastTone } from '@/components/ui/toast-context'

const TOAST_DURATION_MS = 6000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: ToastTone } | null>(null)
  const timer = useRef<ReturnType<typeof window.setTimeout> | null>(null)

  const dismissToast = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
    setToast(null)
  }, [])

  const showToast = useCallback((next: string, tone: ToastTone = 'error') => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
    }
    setToast({ message: next, tone })
    timer.current = window.setTimeout(() => {
      timer.current = null
      setToast(null)
    }, TOAST_DURATION_MS)
  }, [])

  useEffect(
    () => () => {
      if (timer.current !== null) {
        window.clearTimeout(timer.current)
      }
    },
    [],
  )

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}
      {toast ? <Toast message={toast.message} tone={toast.tone} onDismiss={dismissToast} /> : null}
    </ToastContext.Provider>
  )
}

function Toast({
  message,
  tone,
  onDismiss,
}: {
  message: string
  tone: ToastTone
  onDismiss: () => void
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div
        role={tone === 'success' ? 'status' : 'alert'}
        className="pointer-events-auto flex w-fit max-w-xs items-center gap-2 rounded-md border border-stone-200 bg-white px-3 py-2 text-sm text-stone-900 shadow-lg"
      >
        <p className="leading-6">{message}</p>
        <button
          type="button"
          aria-label="Dismiss"
          className="shrink-0 rounded-md p-1 text-stone-500 hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
          onClick={onDismiss}
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
