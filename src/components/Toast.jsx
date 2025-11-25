import { useState, useEffect } from 'react'
import { CheckCircle2, XCircle, Info, AlertCircle } from 'lucide-react'

let toastCallback = null

export const toast = {
  success: (message) => toastCallback?.({ type: 'success', message }),
  error: (message) => toastCallback?.({ type: 'error', message }),
  info: (message) => toastCallback?.({ type: 'info', message }),
  warning: (message) => toastCallback?.({ type: 'warning', message }),
}

export function Toaster() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    toastCallback = (toast) => {
      const id = Date.now()
      setToasts(prev => [...prev, { ...toast, id }])
      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, 5000)
    }
  }, [])

  const icons = {
    success: CheckCircle2,
    error: XCircle,
    info: Info,
    warning: AlertCircle,
  }

  const colors = {
    success: 'bg-primary/20 border-primary text-primary',
    error: 'bg-red-500/20 border-red-500 text-red-400',
    info: 'bg-blue-500/20 border-blue-500 text-blue-400',
    warning: 'bg-yellow-500/20 border-yellow-500 text-yellow-400',
  }

  return (
    <div className="fixed top-4 right-4 z-[9999] space-y-2">
      {toasts.map(({ id, type, message }) => {
        const Icon = icons[type]
        return (
          <div
            key={id}
            className={`${colors[type]} border rounded-xl p-4 backdrop-blur-md flex items-center gap-3 animate-slide-up shadow-lg min-w-[300px]`}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            <p className="text-sm font-medium">{message}</p>
          </div>
        )
      })}
    </div>
  )
}
