"use client"

import { cn } from "@/lib/utils"
import * as React from "react"

interface ToastProps {
  title: string
  description?: string
  onDismiss?: () => void
}

export function Toast({ title, description, onDismiss }: ToastProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 w-full max-w-xs p-4 text-sm bg-background text-card-foreground border border-border rounded-xl shadow-lg",
      )}
    >
      <div className="flex flex-col gap-1">
        <h3 className="font-semibold">{title}</h3>
        {description && <p className="text-muted-foreground">{description}</p>}
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="ml-auto p-1 text-muted-foreground hover:text-foreground"
        >
          ✕
        </button>
      )}
    </div>
  )
}

interface UseToast {
  toast: (props: { title: string; description?: string }) => void
}

export function useToast(): UseToast {
  return {
    toast: () => {
      // No-op: toasts are rendered inline in this minimal implementation.
    },
  }
}

