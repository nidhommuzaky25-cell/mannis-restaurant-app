import { getApiUrl } from '../config/api';

/**
 * API Client - Centralized fetch wrapper with automatic token attachment
 * Handles JWT token, error responses, and refresh token logic
 */

interface FetchOptions extends RequestInit {
  skipAuth?: boolean; // Skip token attachment for public endpoints
}

/**
 * Main fetch wrapper with automatic JWT token attachment
 */
export async function apiFetch(endpoint: string, options: FetchOptions = {}): Promise<Response> {
  const { skipAuth = false, headers = {}, ...restOptions } = options;
  
  // Get token from localStorage
  const token = localStorage.getItem('admin_token');
  
  // Build headers
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };
  
  // Attach token if not skipped and token exists
  if (!skipAuth && token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }
  
  // Make request
  const url = getApiUrl(endpoint);
  const response = await fetch(url, {
    ...restOptions,
    headers: requestHeaders,
  });
  
  // Handle 401 Unauthorized - token expired or invalid
  if (response.status === 401 && !skipAuth) {
    // Try to refresh token
    const refreshed = await tryRefreshToken();
    
    if (refreshed) {
      // Retry original request with new token
      const newToken = localStorage.getItem('admin_token');
      if (newToken) {
        requestHeaders['Authorization'] = `Bearer ${newToken}`;
      }
      return fetch(url, {
        ...restOptions,
        headers: requestHeaders,
      });
    } else {
      // Refresh failed, clear auth and redirect to login
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_user');
      localStorage.removeItem('refresh_token');
      
      // Only redirect if we're in admin area
      if (window.location.pathname.startsWith('/admin') && window.location.pathname !== '/admin/login') {
        window.location.href = '/admin/login';
      }
    }
  }
  
  return response;
}

/**
 * Try to refresh access token using refresh token
 */
async function tryRefreshToken(): Promise<boolean> {
  const refreshToken = localStorage.getItem('refresh_token');
  
  if (!refreshToken) {
    return false;
  }
  
  try {
    const response = await fetch(getApiUrl('/api/auth/refresh'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ refreshToken }),
    });
    
    if (response.ok) {
      const data = await response.json();
      
      // Save new tokens
      if (data.token) {
        localStorage.setItem('admin_token', data.token);
      }
      if (data.refreshToken) {
        localStorage.setItem('refresh_token', data.refreshToken);
      }
      
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('Error refreshing token:', error);
    return false;
  }
}

/**
 * Helper functions for common HTTP methods
 */

export async function apiGet(endpoint: string, options: FetchOptions = {}): Promise<Response> {
  return apiFetch(endpoint, { ...options, method: 'GET' });
}

export async function apiPost(endpoint: string, data?: any, options: FetchOptions = {}): Promise<Response> {
  return apiFetch(endpoint, {
    ...options,
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });
}

export async function apiPut(endpoint: string, data?: any, options: FetchOptions = {}): Promise<Response> {
  return apiFetch(endpoint, {
    ...options,
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });
}

export async function apiDelete(endpoint: string, options: FetchOptions = {}): Promise<Response> {
  return apiFetch(endpoint, { ...options, method: 'DELETE' });
}

/**
 * Helper to handle JSON response with error checking
 */
export async function handleJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(errorData.message || `HTTP ${response.status}: ${response.statusText}`);
  }
  
  return response.json();
}
