import { ImageCard } from "@/components/gallery/image-card"
import type { ImageRow } from "@/lib/actions/images"

export interface MasonryGridProps {
  images: ImageRow[]
  priorityFirst?: boolean
}

export function MasonryGrid({ images, priorityFirst = true }: MasonryGridProps) {
  return (
    <div className="masonry">
      {images.map((image, index) => (
        <div key={image.id}>
          <ImageCard image={image} priority={priorityFirst && index < 6} />
        </div>
      ))}
    </div>
  )
}

export function GallerySkeleton() {
  return (
    <div className="masonry">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <div key={i} className="mb-4">
          <div className="image-card-inner">
            <div className="image-card-media">
              <div className="skeleton-image" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
