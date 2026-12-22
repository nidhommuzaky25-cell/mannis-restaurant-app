import { getApiUrl } from '../config/api';

/**
 * Auth Service
 * Handle semua API calls yang berkaitan dengan authentication
 */

export interface LoginDto {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  username: string;
}

/**
 * Admin login
 */
export const login = async (credentials: LoginDto): Promise<LoginResponse> => {
  const response = await fetch(getApiUrl('/api/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Login gagal, periksa kembali akunmu.');
  }
  
  return response.json();
};

/**
 * Save auth token to localStorage
 */
export const saveAuthToken = (token: string, username: string, refreshToken?: string): void => {
  localStorage.setItem('admin_token', token);
  localStorage.setItem('admin_user', username);
  
  if (refreshToken) {
    localStorage.setItem('refresh_token', refreshToken);
  }
};

/**
 * Get auth token from localStorage
 */
export const getAuthToken = (): string | null => {
  return localStorage.getItem('admin_token');
};

/**
 * Get current user from localStorage
 */
export const getCurrentUser = (): string | null => {
  return localStorage.getItem('admin_user');
};

/**
 * Clear auth data (logout)
 */
export const clearAuthData = (): void => {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_user');
  localStorage.removeItem('refresh_token');
};

/**
 * Check if user is authenticated
 * Returns true only if token exists and is not expired
 */
export const isAuthenticated = (): boolean => {
  const token = getAuthToken();
  if (!token) return false;
  
  try {
    // Decode JWT token (tanpa verify signature karena di client side)
    const payload = JSON.parse(atob(token.split('.')[1]));
    
    // Check expiry (exp dalam seconds, Date.now() dalam milliseconds)
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      // Token expired, clear auth data
      clearAuthData();
      return false;
    }
    
    return true;
  } catch {
    // Token invalid format, clear auth data
    clearAuthData();
    return false;
  }
};

/**
 * Get authorization headers with JWT token
 * Use this for all authenticated API requests
 */
export const getAuthHeaders = (): HeadersInit => {
  const token = getAuthToken();
  return {
    'Content-Type': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` })
  };
};
