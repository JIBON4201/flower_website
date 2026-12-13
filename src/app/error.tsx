"use client"

export default function Error({
  error,
  reset,
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <h2 className="text-xl font-bold mb-2">Something went wrong</h2>
      <p className="mb-6 text-muted-foreground">{error.message}</p>
      <button
        onClick={() => reset()}
        className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-secondary"
      >
        Try again
      </button>
    </div>
  )
}

