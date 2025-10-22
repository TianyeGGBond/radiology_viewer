'use client'

import { useEffect, useRef, useState } from 'react'
import { ViewerImage } from '../types/api'

interface NiftiViewerProps {
  image: ViewerImage
  mode?: '2d' | '3d'
}

export default function NiftiViewer({ image, mode = '2d' }: NiftiViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const coronalCanvasRef = useRef<HTMLCanvasElement>(null)
  const sagittalCanvasRef = useRef<HTMLCanvasElement>(null)
  const axialCanvasRef = useRef<HTMLCanvasElement>(null)
  const volume3dCanvasRef = useRef<HTMLCanvasElement>(null)
  
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentSlice, setCurrentSlice] = useState(0)
  const [totalSlices, setTotalSlices] = useState(0)
  const [viewMode, setViewMode] = useState<'single' | 'quad'>('quad')
  const [layout, setLayout] = useState<'1x1' | '1x2' | '2x2'>('2x2')
  const [currentPage, setCurrentPage] = useState(0)
  const [slicesPerPage, setSlicesPerPage] = useState(4)
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 })
  const containerRef = useRef<HTMLDivElement>(null)

  // Update container size when layout changes
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect()
        setContainerSize({ width: rect.width, height: rect.height })
      }
    }
    
    updateSize()
    
    // Add resize observer for dynamic updates
    const resizeObserver = new ResizeObserver(updateSize)
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current)
    }
    
    return () => resizeObserver.disconnect()
  }, [layout])

  useEffect(() => {
    if (!image.url) {
      setError('No image URL provided')
      setLoading(false)
      return
    }

    // Simulate NIfTI loading
    const loadNifti = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // In a real implementation, you would use nibabel or nifti-reader-js
        // to load and display the NIfTI volume
        await new Promise(resolve => setTimeout(resolve, 300))
        
        // For demo purposes, we'll simulate a 3D volume
        const slices = image.metadata.dimensions[2] || 64
        setTotalSlices(slices)
        setCurrentSlice(0)
        setCurrentPage(0)
        setSlicesPerPage(layout === '1x1' ? 1 : layout === '1x2' ? 2 : 4)
        
        // Draw quad view or single view
        if (viewMode === 'quad') {
          drawQuadView()
        } else {
          drawSingleView()
        }
        
        setLoading(false)
      } catch (err) {
        setError('Failed to load NIfTI volume')
        setLoading(false)
      }
    }

    loadNifti()
  }, [image.url, viewMode, layout])

  const drawSingleView = () => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext('2d')
      if (ctx) {
        // Clear canvas
        ctx.fillStyle = '#1f2937'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        
        // Draw NIfTI-like medical image
        ctx.strokeStyle = '#10b981'
        ctx.lineWidth = 2
        
        // Draw crosshairs
        const centerX = canvas.width / 2
        const centerY = canvas.height / 2
        ctx.beginPath()
        ctx.moveTo(centerX - 30, centerY)
        ctx.lineTo(centerX + 30, centerY)
        ctx.moveTo(centerX, centerY - 30)
        ctx.lineTo(centerX, centerY + 30)
        ctx.stroke()
        
        // Draw anatomical structures
        ctx.strokeStyle = '#3b82f6'
        ctx.lineWidth = 1
        for (let i = 0; i < 15; i++) {
          const x = Math.random() * canvas.width
          const y = Math.random() * canvas.height
          const size = Math.random() * 20 + 5
          
          ctx.beginPath()
          ctx.arc(x, y, size, 0, 2 * Math.PI)
          ctx.stroke()
        }
        
        // Draw slice indicator
        ctx.fillStyle = '#f59e0b'
        ctx.font = '14px Arial'
        ctx.fillText(`Slice: ${currentSlice + 1}/${totalSlices}`, 10, 30)
      }
    }
  }

  const drawMultiWindowView = () => {
    const startSlice = currentPage * slicesPerPage
    const canvases = [
      { ref: coronalCanvasRef, label: 'Window 1', sliceIndex: 0, color: '#10b981' },
      { ref: sagittalCanvasRef, label: 'Window 2', sliceIndex: 1, color: '#3b82f6' },
      { ref: axialCanvasRef, label: 'Window 3', sliceIndex: 2, color: '#ef4444' },
      { ref: volume3dCanvasRef, label: 'Window 4', sliceIndex: 3, color: '#8b5cf6' }
    ]

    canvases.forEach((canvas, index) => {
      if (canvas.ref.current) {
        const ctx = canvas.ref.current.getContext('2d')
        if (ctx) {
          ctx.fillStyle = '#1f2937'
          ctx.fillRect(0, 0, canvas.ref.current.width, canvas.ref.current.height)
          
          // Calculate actual slice number
          const actualSlice = startSlice + canvas.sliceIndex
          
          // Only draw if slice exists
          if (actualSlice < totalSlices) {
            // Draw slice content
            ctx.strokeStyle = canvas.color
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.arc(canvas.ref.current.width/2, canvas.ref.current.height/2, 30, 0, 2 * Math.PI)
            ctx.stroke()
            
            // Draw slice indicator
            ctx.fillStyle = '#f59e0b'
            ctx.font = '12px Arial'
            ctx.fillText(canvas.label, 5, 15)
            ctx.fillText(`Slice: ${actualSlice + 1}/${totalSlices}`, 5, 30)
          } else {
            // Draw empty state
            ctx.fillStyle = '#6b7280'
            ctx.font = '12px Arial'
            ctx.fillText('No Slice', 5, 15)
            ctx.fillText('Available', 5, 30)
          }
        }
      }
    })
  }

  const drawQuadView = () => {
    drawMultiWindowView()
  }

  const handleSliceChange = (slice: number) => {
    setCurrentSlice(Math.max(0, Math.min(totalSlices - 1, slice)))
    // Redraw views when slice changes
    if (viewMode === 'quad') {
      drawQuadView()
    } else {
      drawSingleView()
    }
  }

  const handlePageChange = (newPage: number) => {
    const maxPage = Math.ceil(totalSlices / slicesPerPage) - 1
    const validPage = Math.max(0, Math.min(maxPage, newPage))
    setCurrentPage(validPage)
    if (viewMode === 'quad') {
      drawQuadView()
    }
  }

  const handleLayoutChange = (newLayout: '1x1' | '1x2' | '2x2') => {
    setLayout(newLayout)
    const newSlicesPerPage = newLayout === '1x1' ? 1 : newLayout === '1x2' ? 2 : 4
    setSlicesPerPage(newSlicesPerPage)
    setCurrentPage(0) // Reset to first page when layout changes
    if (viewMode === 'quad') {
      drawQuadView()
    }
  }

  // Calculate dynamic window size based on layout
  const getWindowSize = () => {
    const { width: Wc, height: Hc } = containerSize
    
    // Define layout dimensions
    const layoutConfig = {
      '1x1': { rows: 1, cols: 1 },
      '1x2': { rows: 1, cols: 2 },
      '2x2': { rows: 2, cols: 2 }
    }
    
    const { rows: R, cols: C } = layoutConfig[layout]
    
    // Calculate window size with some padding
    const padding = 20 // Gap between windows
    const windowWidth = Math.floor((Wc - padding * (C - 1)) / C)
    const windowHeight = Math.floor((Hc - padding * (R - 1)) / R)
    
    // Ensure minimum size and maximum size
    const minSize = 120
    const maxSize = 400
    
    return {
      width: Math.max(minSize, Math.min(maxSize, windowWidth)),
      height: Math.max(minSize, Math.min(maxSize, windowHeight))
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-4"></div>
          <p className="text-gray-600">Loading NIfTI volume...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
        <div className="text-center">
          <p className="text-red-600 mb-2">Error loading volume</p>
          <p className="text-gray-600 text-sm">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Mode indicator and controls */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-medium text-gray-900">
          NIfTI Viewer - {mode.toUpperCase()} Mode
        </h3>
        <div className="flex items-center space-x-2">
          <div className={`px-2 py-1 rounded text-xs font-medium ${
            mode === '2d' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
          }`}>
            {mode === '2d' ? '2D Slice View' : '3D Volume View'}
          </div>
        </div>
      </div>

      {/* View mode and layout controls */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <span className="text-sm font-medium text-gray-700">View:</span>
          <button
            onClick={() => setViewMode('single')}
            className={`px-3 py-1 rounded text-sm font-medium ${
              viewMode === 'single' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Single
          </button>
          <button
            onClick={() => setViewMode('quad')}
            className={`px-3 py-1 rounded text-sm font-medium ${
              viewMode === 'quad' ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
            }`}
          >
            Multi-Window
          </button>
        </div>

        {viewMode === 'quad' && (
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-gray-700">Layout:</span>
            <button
              onClick={() => handleLayoutChange('1x1')}
              className={`px-2 py-1 rounded text-sm font-medium ${
                layout === '1x1' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              1×1
            </button>
            <button
              onClick={() => handleLayoutChange('1x2')}
              className={`px-2 py-1 rounded text-sm font-medium ${
                layout === '1x2' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              1×2
            </button>
            <button
              onClick={() => handleLayoutChange('2x2')}
              className={`px-2 py-1 rounded text-sm font-medium ${
                layout === '2x2' ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'
              }`}
            >
              2×2
            </button>
          </div>
        )}
      </div>
      
      {viewMode === 'quad' ? (
        <>
          <div 
            ref={containerRef}
            className={`grid gap-2 ${
              layout === '1x1' ? 'grid-cols-1' : 
              layout === '1x2' ? 'grid-cols-2' : 
              'grid-cols-2'
            }`}
          >
            {/* Window 1 - Always show */}
            <div className="bg-gray-900 rounded-lg overflow-hidden">
              <canvas
                ref={coronalCanvasRef}
                width={getWindowSize().width}
                height={getWindowSize().height}
                className="w-full h-auto"
              />
            </div>

            {/* Window 2 - Only show for 1x2 and 2x2 layouts */}
            {(layout === '1x2' || layout === '2x2') && (
              <div className="bg-gray-900 rounded-lg overflow-hidden">
                <canvas
                  ref={sagittalCanvasRef}
                  width={getWindowSize().width}
                  height={getWindowSize().height}
                  className="w-full h-auto"
                />
              </div>
            )}

            {/* Window 3 - Only show for 2x2 layout */}
            {layout === '2x2' && (
              <div className="bg-gray-900 rounded-lg overflow-hidden">
                <canvas
                  ref={axialCanvasRef}
                  width={getWindowSize().width}
                  height={getWindowSize().height}
                  className="w-full h-auto"
                />
              </div>
            )}

            {/* Window 4 - Only show for 2x2 layout */}
            {layout === '2x2' && (
              <div className="bg-gray-900 rounded-lg overflow-hidden">
                <canvas
                  ref={volume3dCanvasRef}
                  width={getWindowSize().width}
                  height={getWindowSize().height}
                  className="w-full h-auto"
                />
              </div>
            )}
          </div>

          {/* Page Navigation */}
          <div className="flex items-center justify-center space-x-4">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 0}
              className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <div className="flex items-center space-x-2">
              <span className="text-sm text-gray-600">
                Page {currentPage + 1} of {Math.ceil(totalSlices / slicesPerPage)}
              </span>
              <span className="text-sm text-gray-500">
                (Slices {currentPage * slicesPerPage + 1}-{Math.min((currentPage + 1) * slicesPerPage, totalSlices)})
              </span>
            </div>
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= Math.ceil(totalSlices / slicesPerPage) - 1}
              className="px-4 py-2 bg-blue-600 text-white rounded disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </>
      ) : (
        <div className="bg-gray-900 rounded-lg overflow-hidden">
          <canvas
            ref={canvasRef}
            width={512}
            height={512}
            className="w-full h-auto max-h-96 object-contain"
          />
        </div>
      )}

      {/* Slice controls for single view */}
      {viewMode === 'single' && (
        <div className="flex items-center space-x-4">
          <label className="text-sm font-medium text-gray-700">Slice:</label>
          <input
            type="range"
            min="0"
            max={totalSlices - 1}
            value={currentSlice}
            onChange={(e) => handleSliceChange(parseInt(e.target.value))}
            className="flex-1"
          />
          <span className="text-sm text-gray-600">
            {currentSlice + 1} / {totalSlices}
          </span>
        </div>
      )}
      
      {mode === '3d' && (
        <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-3">
            <div className="w-3 h-3 bg-gradient-to-r from-green-500 to-blue-500 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-green-800">3D Volume Rendering</span>
            <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">Active</span>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-3">
            <div className="text-sm">
              <span className="font-medium text-gray-700">Rendering Mode:</span>
              <span className="ml-2 text-green-700">Volume Rendering</span>
            </div>
            <div className="text-sm">
              <span className="font-medium text-gray-700">View Type:</span>
              <span className="ml-2 text-green-700">3D Interactive</span>
            </div>
          </div>
          <p className="text-sm text-gray-600">
            🧠 Interactive 3D visualization of NIfTI medical imaging data. 
            Navigate through 3D volume with mouse controls for rotation, zoom, and pan.
          </p>
        </div>
      )}

      {/* Image Info */}
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="font-medium text-gray-700">Dimensions:</span>
          <span className="ml-2 text-gray-600">{image.metadata.dimensions.join(' × ')}</span>
        </div>
        <div>
          <span className="font-medium text-gray-700">Type:</span>
          <span className="ml-2 text-gray-600">3D Volume</span>
        </div>
      </div>
    </div>
  )
}