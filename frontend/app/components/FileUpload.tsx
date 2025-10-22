'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useUser } from '../contexts/UserContext'
import { createApiClient } from '../lib/api'
import { ViewerImage } from '../types/api'
import { Upload, File, X, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

interface UploadedFile {
  file: File
  status: 'pending' | 'uploading' | 'success' | 'error'
  progress: number
  error?: string
  imageData?: ViewerImage
}

export default function FileUpload() {
  const { userId } = useUser()
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([])
  const [isUploading, setIsUploading] = useState(false)

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadedFile[] = acceptedFiles.map(file => ({
      file,
      status: 'pending',
      progress: 0,
    }))
    setUploadedFiles(prev => [...prev, ...newFiles])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/dicom': ['.dcm'],
      'image/nifti': ['.nii', '.nii.gz'],
      'image/png': ['.png'],
      'image/jpeg': ['.jpg', '.jpeg'],
    },
    multiple: true,
  })

  const uploadFile = async (uploadedFile: UploadedFile) => {
    const apiClient = createApiClient(userId)
    
    try {
      setUploadedFiles(prev => 
        prev.map(f => 
          f.file === uploadedFile.file 
            ? { ...f, status: 'uploading', progress: 0 }
            : f
        )
      )

      // Upload file
      const result = await apiClient.uploadFile(uploadedFile.file)
      
      // Create image metadata
      const imageData: ViewerImage = {
        id: `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        filename: uploadedFile.file.name,
        file_type: getFileType(uploadedFile.file.name),
        url: URL.createObjectURL(uploadedFile.file),
        metadata: {
          filename: uploadedFile.file.name,
          file_type: getFileType(uploadedFile.file.name),
          dimensions: [512, 512], // Would be extracted from actual image
          modality: getModality(uploadedFile.file.name),
        },
        loaded: true,
      }

      // Save to localStorage
      const existingImages = JSON.parse(localStorage.getItem(`images_${userId}`) || '[]')
      const updatedImages = [imageData, ...existingImages]
      localStorage.setItem(`images_${userId}`, JSON.stringify(updatedImages))

      setUploadedFiles(prev => 
        prev.map(f => 
          f.file === uploadedFile.file 
            ? { ...f, status: 'success', progress: 100, imageData }
            : f
        )
      )

      toast.success(`${uploadedFile.file.name} uploaded successfully`)
    } catch (error) {
      setUploadedFiles(prev => 
        prev.map(f => 
          f.file === uploadedFile.file 
            ? { ...f, status: 'error', error: error instanceof Error ? error.message : 'Upload failed' }
            : f
        )
      )
      toast.error(`Failed to upload ${uploadedFile.file.name}`)
    }
  }

  const handleUploadAll = async () => {
    setIsUploading(true)
    const pendingFiles = uploadedFiles.filter(f => f.status === 'pending')
    
    for (const file of pendingFiles) {
      await uploadFile(file)
    }
    
    setIsUploading(false)
  }

  const removeFile = (file: File) => {
    setUploadedFiles(prev => prev.filter(f => f.file !== file))
  }

  const getFileType = (filename: string): 'dicom' | 'nifti' | 'png' | 'jpg' => {
    const ext = filename.toLowerCase().split('.').pop()
    if (ext === 'dcm') return 'dicom'
    if (ext === 'nii' || ext === 'gz') return 'nifti'
    if (ext === 'png') return 'png'
    if (ext === 'jpg' || ext === 'jpeg') return 'jpg'
    return 'png'
  }

  const getModality = (filename: string): string => {
    const name = filename.toLowerCase()
    if (name.includes('ct')) return 'CT'
    if (name.includes('mr')) return 'MR'
    if (name.includes('pet')) return 'PET'
    if (name.includes('xray')) return 'X-Ray'
    return 'Unknown'
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'error':
        return <X className="h-5 w-5 text-red-500" />
      case 'uploading':
        return <div className="loading-spinner h-5 w-5" />
      default:
        return <File className="h-5 w-5 text-gray-400" />
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Upload Images</h2>
        <p className="text-gray-600">Upload DICOM, NIfTI, PNG, or JPG images for viewing and processing</p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          isDragActive
            ? 'border-blue-500 bg-blue-50'
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <input {...getInputProps()} />
        <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-lg font-medium text-gray-900 mb-2">
          {isDragActive ? 'Drop files here' : 'Drag & drop files here'}
        </p>
        <p className="text-gray-600">
          or click to select files
        </p>
        <p className="text-sm text-gray-500 mt-2">
          Supports: DICOM (.dcm), NIfTI (.nii, .nii.gz), PNG, JPG
        </p>
      </div>

      {/* File List */}
      {uploadedFiles.length > 0 && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">
              Files ({uploadedFiles.length})
            </h3>
            {uploadedFiles.some(f => f.status === 'pending') && (
              <button
                onClick={handleUploadAll}
                disabled={isUploading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                {isUploading ? 'Uploading...' : 'Upload All'}
              </button>
            )}
          </div>

          <div className="space-y-2">
            {uploadedFiles.map((uploadedFile, index) => (
              <div
                key={index}
                className="flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg"
              >
                <div className="flex items-center space-x-3">
                  {getStatusIcon(uploadedFile.status)}
                  <div>
                    <p className="font-medium text-gray-900">{uploadedFile.file.name}</p>
                    <p className="text-sm text-gray-500">
                      {getFileType(uploadedFile.file.name).toUpperCase()} • 
                      {(uploadedFile.file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                    {uploadedFile.status === 'error' && uploadedFile.error && (
                      <p className="text-sm text-red-600">{uploadedFile.error}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  {uploadedFile.status === 'pending' && (
                    <button
                      onClick={() => uploadFile(uploadedFile)}
                      className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
                    >
                      Upload
                    </button>
                  )}
                  {uploadedFile.status === 'uploading' && (
                    <div className="text-sm text-gray-600">
                      {uploadedFile.progress}%
                    </div>
                  )}
                  {uploadedFile.status === 'success' && (
                    <span className="text-sm text-green-600 font-medium">
                      Uploaded
                    </span>
                  )}
                  <button
                    onClick={() => removeFile(uploadedFile.file)}
                    className="p-1 text-gray-400 hover:text-red-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
