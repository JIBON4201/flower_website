import { GallerySkeleton } from "@/components/gallery/masonry-grid"

export default function Loading() {
  return (
    <div className="flex-1 w-full px-4 md:px-8 py-8">
      <div className="mb-8">
        <div className="h-8 w-48 secondary rounded mb-2" />
        <div className="h-4 w-full secondary rounded" />
      </div>
      <GallerySkeleton />
    </div>
  )
}

