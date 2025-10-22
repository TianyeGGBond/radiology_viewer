'use client'

import { useState } from 'react'
import { useUser } from '../contexts/UserContext'
import { User, RefreshCw } from 'lucide-react'

export default function SimpleUserSwitcher() {
  const { userId } = useUser()
  const [isOpen, setIsOpen] = useState(false)
  const [newUserId, setNewUserId] = useState('')

  const generateNewUser = () => {
    const random = Math.random().toString(36).substr(2, 6)
    const newId = `user_${random}`
    setNewUserId(newId)
  }

  const switchToNewUser = () => {
    if (newUserId.trim()) {
      // Clear all user-related data
      localStorage.clear()
      // Set new user ID
      localStorage.setItem('userId', newUserId.trim())
      // Reload page to apply new user ID
      window.location.reload()
    }
  }

  return (
    <div className="relative">
      {/* User info display */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
      >
        <User className="h-4 w-4" />
        <span className="text-sm">User: {userId.substring(0, 12)}...</span>
      </button>

      {/* Switch panel */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-50">
          <div className="p-4">
            {/* Current user info */}
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Current User</p>
              <div className="bg-gray-50 p-2 rounded-md">
                <p className="text-sm text-gray-900 font-mono">{userId}</p>
              </div>
            </div>

            {/* Switch user */}
            <div className="mb-4">
              <p className="text-sm font-medium text-gray-700 mb-2">Switch User</p>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={newUserId}
                  onChange={(e) => setNewUserId(e.target.value)}
                  placeholder="Enter new user ID"
                  className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={generateNewUser}
                  className="px-3 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 text-sm"
                  title="Generate new ID"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
              <button
                onClick={switchToNewUser}
                disabled={!newUserId.trim()}
                className="mt-2 w-full px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400 text-sm"
              >
                Switch User
              </button>
            </div>

            {/* Instructions */}
            <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-md">
              <p className="text-xs text-blue-800">
                💡 Switching users will clear current session data and load the new user's data.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Click outside to close */}
      {isOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
      )}
    </div>
  )
}
