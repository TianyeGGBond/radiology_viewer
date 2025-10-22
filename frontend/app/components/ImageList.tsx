'use client'

import { ViewerImage } from '../types/api'
import { Trash2, Eye } from 'lucide-react'

interface ImageListProps {
  images: ViewerImage[]
  selectedImage: ViewerImage | null
  onImageSelect: (image: ViewerImage) => void
  onImageRemove: (imageId: string) => void
}

export default function ImageList({
  images,
  selectedImage,
  onImageSelect,
  onImageRemove,
}: ImageListProps) {
  if (images.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Images</h3>
        <p className="text-gray-500 text-sm">No images loaded</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border">
      <div className="p-4 border-b">
        <h3 className="text-lg font-medium text-gray-900">Images ({images.length})</h3>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {images.map((image) => (
          <div
            key={image.id}
            className={`p-3 border-b last:border-b-0 cursor-pointer hover:bg-gray-50 ${
              selectedImage?.id === image.id ? 'bg-blue-50 border-blue-200' : ''
            }`}
            onClick={() => onImageSelect(image)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {image.filename}
                </p>
                <p className="text-xs text-gray-500">
                  {image.file_type.toUpperCase()}
                </p>
                <p className="text-xs text-gray-400">
                  {image.metadata.dimensions.join(' × ')}
                </p>
              </div>
              <div className="flex items-center space-x-1 ml-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onImageSelect(image)
                  }}
                  className="p-1 text-gray-400 hover:text-blue-600"
                  title="View image"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    onImageRemove(image.id)
                  }}
                  className="p-1 text-gray-400 hover:text-red-600"
                  title="Remove image"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
