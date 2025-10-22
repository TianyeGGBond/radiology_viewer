export interface Job {
  job_id: string
  status: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED'
  created_at: string
  tasks: Task[]
}

export interface Task {
  task_id: string
  type: string
  status: 'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED'
  progress: number
  result?: any
  error?: string
}

export interface JobCreateRequest {
  tasks: Array<{
    type: string
    parameters: Record<string, any>
    image_ids?: string[]  // Add image ID array
  }>
}

export interface ImageMetadata {
  filename: string
  file_type: 'dicom' | 'nifti' | 'png' | 'jpg'
  dimensions: number[]
  modality?: string
  patient_id?: string
  study_id?: string
  series_id?: string
}

export interface ViewerImage {
  id: string
  filename: string
  file_type: string
  url: string
  metadata: ImageMetadata
  loaded: boolean
}