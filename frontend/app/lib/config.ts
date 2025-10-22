// API Configuration
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

// Helper function to build API URLs
export const buildApiUrl = (endpoint: string): string => {
  return `${API_BASE_URL}${endpoint}`;
};

// Helper function to build file URLs
export const buildFileUrl = (path: string): string => {
  return `${API_BASE_URL}${path}`;
};
