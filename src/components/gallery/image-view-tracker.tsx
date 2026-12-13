"use client"

import { useEffect } from "react"
import { recordView } from "@/lib/actions/images"

export function ImageViewTracker({ imageId }: { imageId: string }) {
  useEffect(() => {
    recordView(imageId).catch(() => {
      // View tracking is best effort.
    })
  }, [imageId])
  return null
}
