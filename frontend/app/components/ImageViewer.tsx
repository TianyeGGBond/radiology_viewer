'use client'

import { useState, useEffect } from 'react'
import { useUser } from '../contexts/UserContext'
import { ViewerImage } from '../types/api'
import { API_BASE_URL } from '../lib/config'
import DicomViewer from './DicomViewer'
import NiftiViewer from './NiftiViewer'
import PngViewer from './PngViewer'
import ImageList from './ImageList'
import FileUpload from './FileUpload'
import { RefreshCw, Upload } from 'lucide-react'

export default function ImageViewer() {
  const { userId } = useUser()
  const [images, setImages] = useState<ViewerImage[]>([])
  const [selectedImage, setSelectedImage] = useState<ViewerImage | null>(null)
  const [viewerType, setViewerType] = useState<'2d' | '3d'>('2d')
  const [loading, setLoading] = useState(false)

  // Load images from backend only (no localStorage cache)
  useEffect(() => {
    loadImages()
  }, [userId])

  const loadImages = async () => {
    setLoading(true)
    try {
      // Clear current image list
      setImages([])
      
      // Clear localStorage image cache
      localStorage.removeItem(`images_${userId}`)

      // Fetch uploaded files from backend
      console.log('Loading images for user:', userId)
      const response = await fetch(`${API_BASE_URL}/files`, {
        headers: {
          'X-User-ID': userId
        }
      })
      
      if (response.ok) {
        const uploadedFiles = await response.json()
        console.log('Uploaded files from backend:', uploadedFiles)
        const viewerImages: ViewerImage[] = uploadedFiles.files.map((file: any) => {
          const mappedType = mapFileType(file.file_type)
          const fallbackType = getFileType(file.filename)
          const finalType = mappedType || fallbackType
          console.log(`File: ${file.filename}, Backend type: ${file.file_type}, Mapped: ${mappedType}, Fallback: ${fallbackType}, Final: ${finalType}`)
          return {
            id: file.id || `file_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            filename: file.filename,
            file_type: finalType,
            url: file.url ? `${API_BASE_URL}${file.url}` : `${API_BASE_URL}/uploads/${userId}/${file.filename}`,
            metadata: {
              filename: file.filename,
              file_type: finalType,
              dimensions: file.dimensions || [0, 0],
              modality: file.modality,
              patient_id: file.patient_id,
              study_id: file.study_id,
              series_id: file.series_id
            },
            loaded: false
          }
        })
        
        // Set new images directly, don't merge with old images
        setImages(viewerImages)
      }
    } catch (error) {
      console.error('Failed to load images:', error)
    } finally {
      setLoading(false)
    }
  }

  const getFileType = (filename: string): 'dicom' | 'nifti' | 'png' | 'jpg' => {
    const ext = filename.toLowerCase().split('.').pop()
    if (ext === 'dcm') return 'dicom'
    if (ext === 'nii' || ext === 'nii.gz') return 'nifti'
    if (ext === 'png') return 'png'
    if (ext === 'jpg' || ext === 'jpeg') return 'jpg'
    return 'png' // default
  }

  const mapFileType = (backendType: string): 'dicom' | 'nifti' | 'png' | 'jpg' | null => {
    switch (backendType) {
      case 'dcm': return 'dicom'
      case 'nii': return 'nifti'
      case 'png': return 'png'
      case 'jpg':
      case 'jpeg': return 'jpg'
      default: return null
    }
  }

  // No localStorage caching - always fetch from backend

  const handleImageSelect = (image: ViewerImage) => {
    setSelectedImage(image)
  }

  const handleOpenInNewWindow = (image: ViewerImage) => {
    // Open image in new window for multi-window viewing
    const newWindow = window.open('', '_blank', 'width=1000,height=700,scrollbars=yes,resizable=yes')
    if (newWindow) {
      // Create a proper viewer based on file type
      const renderViewerContent = () => {
        if (image.file_type === 'dicom') {
          return `
            <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 40px; border-radius: 8px; text-align: center; color: white; margin: 20px 0;">
              <div style="font-size: 48px; margin-bottom: 20px;">🏥</div>
              <h3 style="margin: 0 0 10px 0;">DICOM Medical Image</h3>
              <p style="margin: 0; opacity: 0.9;">Professional medical imaging format</p>
              <div style="margin-top: 20px; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 8px;">
                <p style="margin: 0; font-size: 14px;">File: ${image.filename}</p>
                <p style="margin: 5px 0 0 0; font-size: 14px;">Dimensions: ${image.metadata.dimensions.join(' × ')}</p>
                ${image.metadata.modality ? `<p style="margin: 5px 0 0 0; font-size: 14px;">Modality: ${image.metadata.modality}</p>` : ''}
              </div>
            </div>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h4 style="margin: 0 0 15px 0; color: #374151;">DICOM Viewer Features</h4>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                <div style="background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <div style="font-size: 24px; margin-bottom: 8px;">🔍</div>
                  <h5 style="margin: 0 0 5px 0;">Window/Level</h5>
                  <p style="margin: 0; font-size: 12px; color: #6b7280;">Adjust brightness and contrast</p>
                </div>
                <div style="background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <div style="font-size: 24px; margin-bottom: 8px;">📏</div>
                  <h5 style="margin: 0 0 5px 0;">Measurements</h5>
                  <p style="margin: 0; font-size: 12px; color: #6b7280;">Distance and area tools</p>
                </div>
                <div style="background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <div style="font-size: 24px; margin-bottom: 8px;">🎯</div>
                  <h5 style="margin: 0 0 5px 0;">Annotations</h5>
                  <p style="margin: 0; font-size: 12px; color: #6b7280;">Add text and shapes</p>
                </div>
              </div>
            </div>
          `
        } else if (image.file_type === 'nifti') {
          return `
            <div style="background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%); padding: 40px; border-radius: 8px; text-align: center; color: white; margin: 20px 0;">
              <div style="font-size: 48px; margin-bottom: 20px;">🧠</div>
              <h3 style="margin: 0 0 10px 0;">3D NIfTI Volume</h3>
              <p style="margin: 0; opacity: 0.9;">Advanced 3D brain imaging</p>
              <div style="margin-top: 20px; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 8px;">
                <p style="margin: 0; font-size: 14px;">Volume dimensions: ${image.metadata.dimensions.join(' × ')}</p>
                <p style="margin: 5px 0 0 0; font-size: 14px;">Slices: ${image.metadata.dimensions[2] || 'N/A'}</p>
              </div>
            </div>
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <h4 style="margin: 0 0 15px 0; color: #374151;">3D Volume Controls</h4>
              <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px;">
                <div style="background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <div style="font-size: 24px; margin-bottom: 8px;">🎮</div>
                  <h5 style="margin: 0 0 5px 0;">Slice Navigation</h5>
                  <p style="margin: 0; font-size: 12px; color: #6b7280;">Scroll through volume slices</p>
                </div>
                <div style="background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <div style="font-size: 24px; margin-bottom: 8px;">🔄</div>
                  <h5 style="margin: 0 0 5px 0;">Rotation</h5>
                  <p style="margin: 0; font-size: 12px; color: #6b7280;">3D volume rotation</p>
                </div>
                <div style="background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                  <div style="font-size: 24px; margin-bottom: 8px;">🎨</div>
                  <h5 style="margin: 0 0 5px 0;">Rendering</h5>
                  <p style="margin: 0; font-size: 12px; color: #6b7280;">Volume rendering modes</p>
                </div>
              </div>
            </div>
          `
        } else {
          // For PNG/JPG files
          return `
            <div style="text-align: center; margin: 20px 0;">
              <img src="${image.url}" style="max-width: 100%; height: auto; border: 1px solid #ddd; border-radius: 4px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);" alt="${image.filename}" />
            </div>
          `
        }
      }

      newWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Image Viewer - ${image.filename}</title>
          <style>
            body { margin: 0; padding: 20px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
            .container { max-width: 1200px; margin: 0 auto; }
            .header { background: white; padding: 20px; border-radius: 12px; margin-bottom: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .viewer-container { background: white; padding: 20px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
            .controls { margin: 20px 0; display: flex; gap: 10px; flex-wrap: wrap; }
            .btn { padding: 10px 20px; border: none; border-radius: 8px; cursor: pointer; font-weight: 500; transition: all 0.2s; }
            .btn-primary { background: #3b82f6; color: white; }
            .btn-primary:hover { background: #2563eb; }
            .btn-secondary { background: #6b7280; color: white; }
            .btn-secondary:hover { background: #4b5563; }
            .btn-success { background: #10b981; color: white; }
            .btn-success:hover { background: #059669; }
            .image-info { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-top: 15px; }
            .info-item { background: white; padding: 15px; border-radius: 6px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
            .status-badge { display: inline-block; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: 500; }
            .status-dicom { background: #dbeafe; color: #1e40af; }
            .status-nifti { background: #f3e8ff; color: #7c3aed; }
            .status-image { background: #ecfdf5; color: #059669; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2 style="margin: 0 0 10px 0; color: #1f2937;">🖼️ Image Viewer - ${image.filename}</h2>
              <div style="display: flex; align-items: center; gap: 15px; flex-wrap: wrap;">
                <span class="status-badge status-${image.file_type}">${image.file_type.toUpperCase()}</span>
                <span style="color: #6b7280;">Dimensions: ${image.metadata.dimensions.join(' × ')}</span>
                ${image.metadata.modality ? `<span style="color: #6b7280;">Modality: ${image.metadata.modality}</span>` : ''}
              </div>
            </div>
            <div class="viewer-container">
              <div class="controls">
                <button class="btn btn-primary" onclick="toggleViewerType()">Switch to 3D</button>
                <button class="btn btn-success" onclick="openInMainWindow()">Open in Main Window</button>
                <button class="btn btn-secondary" onclick="window.close()">Close Window</button>
              </div>
              <div id="image-container">
                ${renderViewerContent()}
              </div>
              <div class="image-info">
                <h4 style="margin: 0 0 15px 0; color: #374151;">Image Information</h4>
                <div class="info-grid">
                  <div class="info-item">
                    <strong>Filename:</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">${image.filename}</span>
                  </div>
                  <div class="info-item">
                    <strong>File Type:</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">${image.file_type.toUpperCase()}</span>
                  </div>
                  <div class="info-item">
                    <strong>Dimensions:</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">${image.metadata.dimensions.join(' × ')}</span>
                  </div>
                  ${image.metadata.modality ? `
                  <div class="info-item">
                    <strong>Modality:</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">${image.metadata.modality}</span>
                  </div>
                  ` : ''}
                  ${image.metadata.patient_id ? `
                  <div class="info-item">
                    <strong>Patient ID:</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">${image.metadata.patient_id}</span>
                  </div>
                  ` : ''}
                  ${image.metadata.study_id ? `
                  <div class="info-item">
                    <strong>Study ID:</strong><br>
                    <span style="color: #6b7280; font-size: 14px;">${image.metadata.study_id}</span>
                  </div>
                  ` : ''}
                </div>
              </div>
            </div>
          </div>
          <script>
            let is3D = false;
            const imageData = ${JSON.stringify(image)};
            
            function toggleViewerType() {
              is3D = !is3D;
              const container = document.getElementById('image-container');
              const button = event.target;
              
              if (is3D) {
                if (imageData.file_type === 'dicom') {
                  container.innerHTML = \`
                    <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 40px; border-radius: 8px; text-align: center; color: white; margin: 20px 0;">
                      <div style="font-size: 48px; margin-bottom: 20px;">🏥</div>
                      <h3 style="margin: 0 0 10px 0;">DICOM 3D Volume</h3>
                      <p style="margin: 0; opacity: 0.9;">Advanced medical imaging visualization</p>
                      <div style="margin-top: 20px; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 8px;">
                        <p style="margin: 0; font-size: 14px;">Volume dimensions: \${imageData.metadata.dimensions.join(' × ')}</p>
                        <p style="margin: 5px 0 0 0; font-size: 14px;">Medical imaging format</p>
                      </div>
                    </div>
                  \`;
                } else if (imageData.file_type === 'nifti') {
                  container.innerHTML = \`
                    <div style="background: linear-gradient(135deg, #7c3aed 0%, #a855f7 100%); padding: 40px; border-radius: 8px; text-align: center; color: white; margin: 20px 0;">
                      <div style="font-size: 48px; margin-bottom: 20px;">🧠</div>
                      <h3 style="margin: 0 0 10px 0;">3D NIfTI Volume</h3>
                      <p style="margin: 0; opacity: 0.9;">Advanced 3D brain imaging</p>
                      <div style="margin-top: 20px; padding: 15px; background: rgba(255,255,255,0.1); border-radius: 8px;">
                        <p style="margin: 0; font-size: 14px;">Volume dimensions: \${imageData.metadata.dimensions.join(' × ')}</p>
                        <p style="margin: 5px 0 0 0; font-size: 14px;">Slices: \${imageData.metadata.dimensions[2] || 'N/A'}</p>
                      </div>
                    </div>
                  \`;
                } else {
                  container.innerHTML = \`
                    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px; border-radius: 8px; text-align: center; color: white; margin: 20px 0;">
                      <div style="font-size: 48px; margin-bottom: 20px;">🎯</div>
                      <h3 style="margin: 0 0 10px 0;">3D Volume Rendering</h3>
                      <p style="margin: 0; opacity: 0.9;">Advanced 3D visualization for \${imageData.file_type.toUpperCase()} data</p>
                    </div>
                  \`;
                }
                button.textContent = 'Switch to 2D';
                button.className = 'btn btn-secondary';
              } else {
                // Restore original content
                container.innerHTML = \`${renderViewerContent()}\`;
                button.textContent = 'Switch to 3D';
                button.className = 'btn btn-primary';
              }
            }
            
            function openInMainWindow() {
              // Try to communicate with parent window
              if (window.opener) {
                window.opener.postMessage({
                  type: 'OPEN_IMAGE',
                  image: imageData
                }, '*');
                window.close();
              } else {
                alert('Cannot communicate with main window. Please manually select the image in the main window.');
              }
            }
          </script>
        </body>
        </html>
      `)
      newWindow.document.close()
    }
  }

  const handleImageRemove = (imageId: string) => {
    setImages(prev => prev.filter(img => img.id !== imageId))
    if (selectedImage?.id === imageId) {
      setSelectedImage(null)
    }
  }

  const renderViewer = () => {
    if (!selectedImage) {
      return (
        <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
          <p className="text-gray-500">Select an image to view</p>
        </div>
      )
    }

    // Render based on viewer type and file type
    if (viewerType === '3d') {
      // 3D viewer for supported formats
      switch (selectedImage.file_type) {
        case 'nifti':
          return <NiftiViewer image={selectedImage} mode="3d" />
        case 'dicom':
          return <DicomViewer image={selectedImage} mode="3d" />
        default:
          return (
            <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
              <p className="text-gray-500">3D viewing not supported for {selectedImage.file_type} files</p>
            </div>
          )
      }
    } else {
      // 2D viewer for all formats
      switch (selectedImage.file_type) {
        case 'dicom':
          return <DicomViewer image={selectedImage} mode="2d" />
        case 'nifti':
          return <NiftiViewer image={selectedImage} mode="2d" />
        case 'png':
        case 'jpg':
          return <PngViewer image={selectedImage} />
        default:
          return (
            <div className="flex items-center justify-center h-96 bg-gray-100 rounded-lg">
              <p className="text-gray-500">Unsupported image type</p>
            </div>
          )
      }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Image Viewer</h2>
        <div className="flex space-x-4">
          <button
            onClick={() => setViewerType('2d')}
            className={`px-4 py-2 rounded-md ${
              viewerType === '2d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            2D Viewer
          </button>
          <button
            onClick={() => setViewerType('3d')}
            className={`px-4 py-2 rounded-md ${
              viewerType === '3d'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            3D Viewer
          </button>
          <button
            onClick={loadImages}
            disabled={loading}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 flex items-center space-x-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Loading...' : 'Refresh Images'}</span>
          </button>
        </div>
      </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Image List */}
            <div className="lg:col-span-1">
              {/* File Upload Section */}
              <div className="mb-4">
                <FileUpload />
              </div>
              
              <ImageList
                images={images}
                selectedImage={selectedImage}
                onImageSelect={handleImageSelect}
                onImageRemove={handleImageRemove}
              />
            </div>

        {/* Main Viewer */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-lg shadow-sm border">
            <div className="p-4 border-b">
              <h3 className="text-lg font-medium text-gray-900">
                {selectedImage ? selectedImage.filename : 'No Image Selected'}
              </h3>
              {selectedImage && (
                <p className="text-sm text-gray-500">
                  Type: {selectedImage.file_type.toUpperCase()} | 
                  Dimensions: {selectedImage.metadata.dimensions.join(' × ')}
                </p>
              )}
            </div>
            <div className="p-4">
              {renderViewer()}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}