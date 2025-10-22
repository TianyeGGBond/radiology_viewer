'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

interface UserContextType {
  userId: string
}

const UserContext = createContext<UserContextType | undefined>(undefined)

// Generate a more stable user ID
function generateStableUserId(): string {
  // Use user_xxxxxx format
  const random = Math.random().toString(36).substr(2, 6)
  return `user_${random}`
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string>('')
  const [isInitialized, setIsInitialized] = useState(false)

  useEffect(() => {
    // Only run on client side, and only once
    if (typeof window !== 'undefined' && !isInitialized) {
      let currentUserId = localStorage.getItem('userId')
      
      if (!currentUserId) {
        // Generate new user ID
        currentUserId = generateStableUserId()
        localStorage.setItem('userId', currentUserId)
        console.log('UserContext: Generated new userId:', currentUserId)
      } else {
        console.log('UserContext: Using existing userId:', currentUserId)
      }
      
      setUserId(currentUserId)
      setIsInitialized(true)
    }
  }, [isInitialized])

  const value = {
    userId,
  }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

export function useUser() {
  const context = useContext(UserContext)
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider')
  }
  return context
}