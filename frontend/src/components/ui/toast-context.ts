import { createContext } from 'react'

export type ToastTone = 'error' | 'success'

export interface ToastControls {
  showToast: (message: string, tone?: ToastTone) => void
  dismissToast: () => void
}

export const ToastContext = createContext<ToastControls | null>(null)
