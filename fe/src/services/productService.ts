import { apiGet, apiPost, apiPut, apiDelete, handleJsonResponse, apiFetch } from '../utils/apiClient';

/**
 * Product Service
 * Handle semua API calls yang berkaitan dengan products/menu
 */

export interface Product {
  productId: number;
  productName: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
}

export interface ProductCreateDto {
  productName: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
}

export interface ProductUpdateDto extends ProductCreateDto {
  productId: number;
}

/**
 * Get all products atau search products by keyword
 */
export const getAllProducts = async (search?: string): Promise<Product[]> => {
  const endpoint = search 
    ? `/api/products?search=${encodeURIComponent(search)}`
    : '/api/products';
  
  const response = await apiGet(endpoint, { skipAuth: true }); // Public endpoint
  return handleJsonResponse<Product[]>(response);
};

/**
 * Get product by ID
 */
export const getProductById = async (id: number): Promise<Product> => {
  const response = await apiGet(`/api/products/${id}`, { skipAuth: true }); // Public endpoint
  return handleJsonResponse<Product>(response);
};

/**
 * Create new product (Admin only - requires JWT)
 */
export const createProduct = async (product: ProductCreateDto): Promise<Product> => {
  const response = await apiPost('/api/products', product);
  return handleJsonResponse<Product>(response);
};

/**
 * Update existing product (Admin only - requires JWT)
 */
export const updateProduct = async (product: ProductUpdateDto): Promise<Product> => {
  const response = await apiPut(`/api/products/${product.productId}`, product);
  return handleJsonResponse<Product>(response);
};

/**
 * Delete product (Admin only - requires JWT)
 */
export const deleteProduct = async (productId: number): Promise<void> => {
  const response = await apiDelete(`/api/products/${productId}`);
  
  if (!response.ok) {
    throw new Error(`Failed to delete product: ${response.statusText}`);
  }
};

/**
 * Upload product image (Admin only - requires JWT)
 */
export const uploadProductImage = async (file: File): Promise<{ imageUrl: string }> => {
  const formData = new FormData();
  formData.append('file', file);
  
  // For file upload, we need custom headers (no Content-Type)
  const response = await apiFetch('/api/products/upload-image', {
    method: 'POST',
    headers: {}, // Empty headers, let browser set Content-Type for FormData
    body: formData,
  });
  
  return handleJsonResponse<{ imageUrl: string }>(response);
};
