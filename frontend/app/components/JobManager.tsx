'use client'

import { useState, useEffect } from 'react'
import { useUser } from '../contexts/UserContext'
import { useJobs } from '../contexts/JobContext'
import { createApiClient } from '../lib/api'
import { API_BASE_URL } from '../lib/config'
import { Job, JobCreateRequest } from '../types/api'
import { Play, Clock, CheckCircle, XCircle, RefreshCw, Image as ImageIcon } from 'lucide-react'
import toast from 'react-hot-toast'

export default function JobManager() {
  const { userId } = useUser()
  const { jobs, addJob, updateJob, refreshJobs } = useJobs()
  const [isCreatingJob, setIsCreatingJob] = useState(false)
  const [selectedJob, setSelectedJob] = useState<Job | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [selectedTaskType, setSelectedTaskType] = useState('gaussian_blur')
  const [taskParameters, setTaskParameters] = useState<Record<string, any>>({
    kernel_size: 5
  })
  const [availableImages, setAvailableImages] = useState<string[]>([])
  const [selectedImages, setSelectedImages] = useState<string[]>([])
  const [loadingImages, setLoadingImages] = useState(false)

  // Available task types
  const taskTypes = [
    {
      id: 'gaussian_blur',
      name: 'Gaussian Blur',
      description: 'Apply Gaussian blur to reduce noise',
      parameters: [
        { name: 'kernel_size', label: 'Kernel Size', type: 'number', default: 5, min: 1, max: 15 }
      ]
    },
    {
      id: 'resize',
      name: 'Image Resize',
      description: 'Resize image to specified dimensions',
      parameters: [
        { name: 'width', label: 'Width', type: 'number', default: 512, min: 64, max: 2048 },
        { name: 'height', label: 'Height', type: 'number', default: 512, min: 64, max: 2048 }
      ]
    },
    {
      id: 'edge_detection',
      name: 'Edge Detection',
      description: 'Detect edges using Canny algorithm',
      parameters: [
        { name: 'low_threshold', label: 'Low Threshold', type: 'number', default: 50, min: 0, max: 255 },
        { name: 'high_threshold', label: 'High Threshold', type: 'number', default: 150, min: 0, max: 255 }
      ]
    },
    {
      id: 'histogram_equalization',
      name: 'Histogram Equalization',
      description: 'Enhance image contrast',
      parameters: []
    },
    {
      id: 'segmentation',
      name: 'Image Segmentation',
      description: 'Segment image into regions',
      parameters: [
        { name: 'num_clusters', label: 'Number of Clusters', type: 'number', default: 5, min: 2, max: 20 }
      ]
    }
  ]

  // Load available images when component mounts
  useEffect(() => {
    loadAvailableImages()
  }, [userId])

  // Poll for job updates
  useEffect(() => {
    const interval = setInterval(async () => {
      if (jobs.some(job => job.status === 'PENDING' || job.status === 'RUNNING')) {
        await refreshJobs()
      }
    }, 2000)

    return () => clearInterval(interval)
  }, [jobs, refreshJobs])

  const loadAvailableImages = async () => {
    setLoadingImages(true)
    try {
      // Use the same endpoint as ImageViewer to get consistent data
      const response = await fetch(`${API_BASE_URL}/files`, {
        headers: {
          'X-User-ID': userId
        }
      })
      
      if (response.ok) {
        const data = await response.json()
        console.log('Files data from backend:', data)
        // Extract file paths from the files array
        const imagePaths = data.files.map((file: any) => file.url)
        console.log('Image paths:', imagePaths)
        setAvailableImages(imagePaths)
      } else {
        console.error('Response not ok:', response.status, response.statusText)
        throw new Error('Failed to fetch images')
      }
    } catch (error) {
      console.error('Failed to load images:', error)
      toast.error('Failed to load available images')
    } finally {
      setLoadingImages(false)
    }
  }

  const createJob = async () => {
    setIsCreatingJob(true)
    const apiClient = createApiClient(userId)
    
    try {
      const selectedTask = taskTypes.find(t => t.id === selectedTaskType)
      if (!selectedTask) {
        toast.error('Please select a task type')
        return
      }

      if (selectedImages.length === 0) {
        toast.error('Please select at least one image to process')
        return
      }

      const jobRequest: JobCreateRequest = {
        tasks: [
          {
            type: selectedTaskType,
            parameters: taskParameters,
            image_ids: selectedImages
          }
        ]
      }
      
      const job = await apiClient.createJob(jobRequest)
      addJob(job)
      toast.success('Job created successfully')
      setShowCreateForm(false)
      setTaskParameters({})
      setSelectedImages([])
    } catch (error) {
      toast.error('Failed to create job')
      console.error('Job creation error:', error)
    } finally {
      setIsCreatingJob(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />
      case 'RUNNING':
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />
      case 'SUCCEEDED':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'FAILED':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800'
      case 'RUNNING':
        return 'bg-blue-100 text-blue-800'
      case 'SUCCEEDED':
        return 'bg-green-100 text-green-800'
      case 'FAILED':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Processing Jobs</h2>
          <p className="text-gray-600">Manage asynchronous image processing tasks</p>
        </div>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          <Play className="h-4 w-4" />
          <span>{showCreateForm ? 'Cancel' : 'Create New Job'}</span>
        </button>
      </div>

      {/* Create Job Form */}
      {showCreateForm && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Processing Job</h3>
          
          <div className="space-y-4">
            {/* Task Type Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Processing Type
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {taskTypes.map((taskType) => (
                  <div
                    key={taskType.id}
                    className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                      selectedTaskType === taskType.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                    onClick={() => {
                      setSelectedTaskType(taskType.id)
                      const defaultParams: Record<string, any> = {}
                      taskType.parameters.forEach(param => {
                        defaultParams[param.name] = param.default
                      })
                      setTaskParameters(defaultParams)
                    }}
                  >
                    <div className="font-medium text-gray-900">{taskType.name}</div>
                    <div className="text-sm text-gray-600">{taskType.description}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Image Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Images to Process
              </label>
              {loadingImages ? (
                <div className="text-center py-4">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto text-gray-400" />
                  <p className="text-sm text-gray-500 mt-2">Loading images...</p>
                </div>
              ) : availableImages.length === 0 ? (
                <div className="text-center py-4 bg-gray-50 rounded-lg">
                  <ImageIcon className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No images available. Upload some images first.</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-48 overflow-y-auto">
                  {availableImages.map((imagePath) => (
                    <div
                      key={imagePath}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedImages.includes(imagePath)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      onClick={() => {
                        setSelectedImages(prev => 
                          prev.includes(imagePath)
                            ? prev.filter(img => img !== imagePath)
                            : [...prev, imagePath]
                        )
                      }}
                    >
                      <div className="flex items-center space-x-2">
                        <ImageIcon className="h-4 w-4 text-gray-500" />
                        <span className="text-sm font-medium text-gray-900 truncate">
                          {imagePath.split('/').pop()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {selectedImages.length > 0 && (
                <p className="text-sm text-gray-600 mt-2">
                  {selectedImages.length} image(s) selected
                </p>
              )}
            </div>

            {/* Task Parameters */}
            {taskTypes.find(t => t.id === selectedTaskType)?.parameters.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Parameters
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {taskTypes.find(t => t.id === selectedTaskType)?.parameters.map((param) => (
                    <div key={param.name}>
                      <label className="block text-sm text-gray-600 mb-1">
                        {param.label}
                      </label>
                      <input
                        type={param.type}
                        value={taskParameters[param.name] ?? param.default}
                        onChange={(e) => setTaskParameters(prev => ({
                          ...prev,
                          [param.name]: param.type === 'number' ? parseInt(e.target.value) || 0 : e.target.value
                        }))}
                        min={param.min}
                        max={param.max}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Create Button */}
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={createJob}
                disabled={isCreatingJob}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
              >
                <Play className="h-4 w-4" />
                <span>{isCreatingJob ? 'Creating...' : 'Create Job'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Available Images Section */}
      {!showCreateForm && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-medium text-gray-900">Available Images</h3>
              <p className="text-sm text-gray-600">Select images to process</p>
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              <Play className="h-4 w-4" />
              <span>Create Processing Job</span>
            </button>
          </div>
          
          {loadingImages ? (
            <div className="text-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto text-gray-400" />
              <p className="text-sm text-gray-500 mt-2">Loading images...</p>
            </div>
          ) : availableImages.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-lg">
              <ImageIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h4 className="text-lg font-medium text-gray-900 mb-2">No images available</h4>
              <p className="text-gray-600 mb-4">Upload some images first to create processing jobs</p>
              <button
                onClick={() => window.location.href = '#viewer'}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
              >
                Go to Image Viewer
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {availableImages.map((imagePath) => (
                <div
                  key={imagePath}
                  className="p-3 border rounded-lg cursor-pointer transition-colors hover:border-blue-400 hover:bg-blue-50 bg-gray-50"
                  onClick={() => setShowCreateForm(true)}
                >
                  <div className="flex flex-col items-center space-y-2">
                    <ImageIcon className="h-8 w-8 text-gray-500" />
                    <span className="text-xs font-medium text-gray-900 text-center truncate w-full">
                      {imagePath.split('/').pop()}
                    </span>
                    <span className="text-xs text-gray-500">
                      Click to process
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          {availableImages.length > 0 && (
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                Click on any image above to create a processing job
              </p>
            </div>
          )}
        </div>
      )}

      {/* Jobs List */}
      <div className="space-y-4">
        {jobs.length === 0 && !showCreateForm ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No jobs yet</h3>
            <p className="text-gray-600 mb-4">Create a job to see how processing works</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Create New Job
            </button>
          </div>
        ) : (
          jobs.map((job) => (
            <div
              key={job.job_id}
              className="bg-white rounded-lg border border-gray-200 p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  {getStatusIcon(job.status)}
                  <div>
                    <h3 className="text-lg font-medium text-gray-900">
                      Job {job.job_id.slice(0, 8)}...
                    </h3>
                    <p className="text-sm text-gray-500">
                      Created: {new Date(job.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(job.status)}`}>
                    {job.status}
                  </span>
                  <button
                    onClick={() => setSelectedJob(selectedJob?.job_id === job.job_id ? null : job)}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                  >
                    {selectedJob?.job_id === job.job_id ? 'Hide' : 'Details'}
                  </button>
                </div>
              </div>

              {/* Tasks */}
              <div className="space-y-2">
                {job.tasks && job.tasks.length > 0 ? job.tasks.map((task, index) => (
                  <div
                    key={task.task_id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      {getStatusIcon(task.status)}
                      <div>
                        <p className="font-medium text-gray-900">
                          Task {index + 1}: {task.type.replace('_', ' ').toUpperCase()}
                        </p>
                        <p className="text-sm text-gray-500">
                          {task.status} • {task.progress}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                        {task.status}
                      </span>
                      {task.status === 'RUNNING' && (
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${task.progress}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )) : (
                  <div className="p-3 bg-gray-50 rounded-lg text-center text-gray-500">
                    No tasks available
                  </div>
                )}
              </div>

              {/* Job Details */}
              {selectedJob?.job_id === job.job_id && (
                <div className="mt-4 pt-4 border-t border-gray-200">
                  <h4 className="font-medium text-gray-900 mb-2">Job Details</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Job ID:</span>
                      <span className="ml-2 text-gray-600 font-mono">{job.job_id}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Tasks:</span>
                      <span className="ml-2 text-gray-600">{job.tasks.length}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Status:</span>
                      <span className="ml-2 text-gray-600">{job.status}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Created:</span>
                      <span className="ml-2 text-gray-600">
                        {new Date(job.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                  
                  {/* Processed Results */}
                  {job.tasks.some(task => task.result?.processed_images) && (
                    <div className="mt-4">
                      <h5 className="font-medium text-gray-900 mb-2">Processed Images</h5>
                      <div className="space-y-2">
                        {job.tasks.map((task, taskIndex) => (
                          task.result?.processed_images && (
                            <div key={taskIndex} className="bg-gray-50 rounded-lg p-3">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-medium text-gray-700">
                                  Task {taskIndex + 1}: {task.type.replace('_', ' ').toUpperCase()}
                                </span>
                                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  task.status === 'SUCCEEDED' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                                }`}>
                                  {task.status}
                                </span>
                              </div>
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {task.result.processed_images.map((result: any, imgIndex: number) => (
                                  <div key={imgIndex} className="flex items-center justify-between p-2 bg-white rounded border">
                                    <div className="flex items-center space-x-2">
                                      <ImageIcon className="h-4 w-4 text-gray-500" />
                                      <span className="text-sm text-gray-700 truncate">
                                        {result.original_path.split('/').pop()}
                                      </span>
                                    </div>
                                    {result.status === 'success' ? (
                                      <div className="flex items-center space-x-2">
                                        <a
                                          href={`${API_BASE_URL}${result.processed_path}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-blue-600 hover:text-blue-800 text-sm"
                                        >
                                          View Result
                                        </a>
                                        <a
                                          href={`${API_BASE_URL}${result.processed_path}`}
                                          download
                                          className="text-green-600 hover:text-green-800 text-sm"
                                        >
                                          Download
                                        </a>
                                      </div>
                                    ) : (
                                      <span className="text-red-600 text-sm">
                                        Failed: {result.error}
                                      </span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}