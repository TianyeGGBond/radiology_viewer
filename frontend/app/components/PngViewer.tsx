'use client'

import { useState } from 'react'
import { ViewerImage } from '../types/api'
import { ZoomIn, ZoomOut, RotateCw, Download } from 'lucide-react'

interface PngViewerProps {
  image: ViewerImage
  mode?: '2d' | '3d'
}

export default function PngViewer({ image, mode = '2d' }: PngViewerProps) {
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [viewMode, setViewMode] = useState<'single' | 'quad'>('quad')
  const [layout, setLayout] = useState<'1x1' | '1x2' | '2x2'>('2x2')
  const [currentPage, setCurrentPage] = useState(0)
  const [slicesPerPage, setSlicesPerPage] = useState(4)

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev * 1.2, 5))
  }

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev / 1.2, 0.1))
  }

  const handleRotate = () => {
    setRotation(prev => (prev + 90) % 360)
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      })
    }
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setZoom(prev => Math.max(0.1, Math.min(5, prev * delta)))
  }

  const handlePageChange = (newPage: number) => {
    const maxPage = Math.ceil(100 / slicesPerPage) - 1 // Assuming 100 slices for demo
    const validPage = Math.max(0, Math.min(maxPage, newPage))
    setCurrentPage(validPage)
  }

  const handleLayoutChange = (newLayout: '1x1' | '1x2' | '2x2') => {
    setLayout(newLayout)
    const newSlicesPerPage = newLayout === '1x1' ? 1 : newLayout === '1x2' ? 2 : 4
    setSlicesPerPage(newSlicesPerPage)
    setCurrentPage(0) // Reset to first page when layout changes
  }

  return (
    <div className="space-y-4">
      {/* Mode indicator and view toggle */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          Image Viewer - {mode.toUpperCase()} Mode
        </h3>
        <div className="flex items-center space-x-2">
          <div className={`px-2 py-1 rounded text-xs font-medium ${
            mode === '2d' ? 'bg-blue-100 text-blue-800' : 'bg-orange-100 text-orange-800'
          }`}>
            {mode === '2d' ? '2D Image View' : 'Enhanced 2D View'}
          </div>
        </div>
      </div>

      {/* View mode controls - PNG/JPG only supports single view */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">View:</span>
          <button
            onClick={() => setViewMode('single')}
            className="px-3 py-1 rounded text-sm font-medium bg-blue-600 text-white"
          >
            Single Image
          </button>
        </div>
        <div className="text-sm text-gray-500">
          PNG/JPG images display in single view mode
        </div>
      </div>
      
      {/* Toolbar */}
      <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
        <div className="flex items-center space-x-2">
          <button
            onClick={handleZoomOut}
            className="p-2 bg-white border border-gray-300 rounded hover:bg-gray-50"
            title="Zoom Out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="text-sm text-gray-600 min-w-16 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            className="p-2 bg-white border border-gray-300 rounded hover:bg-gray-50"
            title="Zoom In"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            onClick={handleRotate}
            className="p-2 bg-white border border-gray-300 rounded hover:bg-gray-50"
            title="Rotate"
          >
            <RotateCw className="h-4 w-4" />
          </button>
        </div>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setZoom(1)
              setRotation(0)
              setPan({ x: 0, y: 0 })
            }}
            className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
          >
            Reset
          </button>
          <button
            onClick={() => {
              const link = document.createElement('a')
              link.href = image.url
              link.download = image.filename
              link.click()
            }}
            className="p-2 bg-white border border-gray-300 rounded hover:bg-gray-50"
            title="Download"
          >
            <Download className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Image Container */}
      {viewMode === 'single' ? (
        <div
          className="bg-gray-100 rounded-lg overflow-hidden relative"
          style={{ height: '500px' }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom}) rotate(${rotation}deg)`,
              transition: isDragging ? 'none' : 'transform 0.1s ease-out',
            }}
          >
            <img
              src={image.url}
              alt={image.filename}
              className="max-w-full max-h-full object-contain"
              style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
              draggable={false}
            />
          </div>
        </div>
      ) : (
        <div className="bg-gray-100 rounded-lg overflow-hidden relative" style={{ height: '400px' }}>
          <div className="absolute inset-0 flex items-center justify-center">
            <img
              src={image.url}
              alt={image.filename}
              className="max-w-full max-h-full object-contain"
              draggable={false}
            />
          </div>
        </div>
      )}

      {/* Image Info */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="font-medium text-gray-700">Dimensions:</span>
          <span className="ml-2 text-gray-600">{image.metadata.dimensions.join(' × ')}</span>
        </div>
        <div>
          <span className="font-medium text-gray-700">File Size:</span>
          <span className="ml-2 text-gray-600">N/A</span>
        </div>
      </div>
    </div>
  )
}
