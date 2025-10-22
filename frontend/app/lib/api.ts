import { JobCreateRequest, Job, Task } from '../types/api'
import { API_BASE_URL } from './config'

export class ApiClient {
  private userId: string

  constructor(userId: string) {
    this.userId = userId
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`
    const headers = {
      'Content-Type': 'application/json',
      'X-User-ID': this.userId,
      ...options.headers,
    }

    const response = await fetch(url, {
      ...options,
      headers,
    })

    if (!response.ok) {
      throw new Error(`API request failed: ${response.statusText}`)
    }

    return response.json()
  }

  async createJob(jobRequest: JobCreateRequest): Promise<Job> {
    return this.request<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobRequest),
    })
  }

  async getJob(jobId: string): Promise<Job> {
    return this.request<Job>(`/jobs/${jobId}`)
  }

  async getTask(taskId: string): Promise<Task> {
    return this.request<Task>(`/tasks/${taskId}`)
  }

  async uploadFile(file: File): Promise<{ file_path: string }> {
    const formData = new FormData()
    formData.append('file', file)

    const response = await fetch(`${API_BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'X-User-ID': this.userId,
      },
      body: formData,
    })

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`)
    }

    return response.json()
  }

  async getJobs(): Promise<{ jobs: Job[] }> {
    // This would be implemented if we had a list endpoint
    return { jobs: [] }
  }

  async getUserImages(): Promise<string[]> {
    return this.request<string[]>('/images')
  }
}

export function createApiClient(userId: string): ApiClient {
  return new ApiClient(userId)
}
