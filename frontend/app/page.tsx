'use client'

import { useState, useEffect } from 'react'
import ImageViewer from './components/ImageViewer'
import JobManager from './components/JobManager'
import FileUpload from './components/FileUpload'
import SimpleUserSwitcher from './components/SimpleUserSwitcher'
import { UserProvider } from './contexts/UserContext'
import { JobProvider } from './contexts/JobContext'

export default function Home() {
  const [activeTab, setActiveTab] = useState<'viewer' | 'jobs'>('viewer')

  return (
    <UserProvider>
      <JobProvider>
        <div className="min-h-screen bg-gray-100">
          {/* Header */}
          <header className="bg-white shadow-sm border-b">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex justify-between items-center h-16">
                <div className="flex items-center">
                  <h1 className="text-xl font-semibold text-gray-900">
                    Radiology Image Viewer
                  </h1>
                </div>
                <div className="flex items-center space-x-8">
                  <nav className="flex space-x-8">
                  <button
                    onClick={() => setActiveTab('viewer')}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === 'viewer'
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Image Viewer
                  </button>
                  <button
                    onClick={() => setActiveTab('jobs')}
                    className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      activeTab === 'jobs'
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    Processing Jobs
                  </button>
                  <a
                    href="/dashboard"
                    className="px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    Dashboard
                  </a>
                  <a
                    href="/workflow"
                    className="px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors"
                  >
                    DAG Workflow
                  </a>
                  </nav>
                  <SimpleUserSwitcher />
                </div>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="space-y-6">
               {/* Main content */}
               {activeTab === 'viewer' && <ImageViewer />}
               {activeTab === 'jobs' && <JobManager />}
            </div>
          </main>
        </div>
      </JobProvider>
    </UserProvider>
  )
}

