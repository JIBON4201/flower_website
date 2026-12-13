import { cn } from "@/lib/utils"
import * as React from "react"

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary" | "outline" | "destructive"
  className?: string
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  const variants = {
    default: "bg-foreground text-background px-2.5 py-0.5 rounded text-xs font-medium",
    secondary: "bg-secondary text-secondary-foreground px-2.5 py-0.5 rounded text-xs font-medium",
    outline: "border border-input bg-background px-2.5 py-0.5 rounded text-xs font-medium",
    destructive: "border border-destructive/50 bg-destructive/50 text-destructive px-2.5 py-0.5 rounded text-xs font-medium",
  }

  return (
    <div className={cn(variants[variant], className)} {...props} />
  )
}
