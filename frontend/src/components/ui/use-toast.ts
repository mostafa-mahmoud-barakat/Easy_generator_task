import { useContext } from 'react'
import { ToastContext, type ToastControls } from '@/components/ui/toast-context'

export function useToast(): ToastControls {
  const controls = useContext(ToastContext)
  if (controls === null) {
    throw new Error('useToast must be used within ToastProvider')
  }

  return controls
}
