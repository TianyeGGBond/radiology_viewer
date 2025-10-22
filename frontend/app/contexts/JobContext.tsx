'use client'

import React, { createContext, useContext, useState, useCallback } from 'react'
import { Job, Task } from '../types/api'
import { useUser } from './UserContext'
import { API_BASE_URL } from '../lib/config'

interface JobContextType {
  jobs: Job[]
  addJob: (job: Job) => void
  updateJob: (jobId: string, updates: Partial<Job>) => void
  getJob: (jobId: string) => Job | undefined
  refreshJobs: () => Promise<void>
}

const JobContext = createContext<JobContextType | undefined>(undefined)

export function JobProvider({ children }: { children: React.ReactNode }) {
  const [jobs, setJobs] = useState<Job[]>([])
  const { userId } = useUser()

  const addJob = useCallback((job: Job) => {
    setJobs(prev => [job, ...prev])
  }, [])

  const updateJob = useCallback((jobId: string, updates: Partial<Job>) => {
    setJobs(prev => 
      prev.map(job => 
        job.job_id === jobId ? { ...job, ...updates } : job
      )
    )
  }, [])

  const getJob = useCallback((jobId: string) => {
    return jobs.find(job => job.job_id === jobId)
  }, [jobs])

  const refreshJobs = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/jobs`, {
        headers: {
          'X-User-ID': userId
        }
      })
      if (response.ok) {
        const data = await response.json()
        setJobs(data.jobs || [])
      }
    } catch (error) {
      console.error('Failed to refresh jobs:', error)
    }
  }, [userId])

  const value = {
    jobs,
    addJob,
    updateJob,
    getJob,
    refreshJobs,
  }

  return <JobContext.Provider value={value}>{children}</JobContext.Provider>
}

export function useJobs() {
  const context = useContext(JobContext)
  if (context === undefined) {
    throw new Error('useJobs must be used within a JobProvider')
  }
  return context
}