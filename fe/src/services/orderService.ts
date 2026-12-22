import { apiGet, apiPost, apiPut, handleJsonResponse } from '../utils/apiClient';

/**
 * Order Service
 * Handle semua API calls yang berkaitan dengan orders
 */

export interface OrderItem {
  namaProduk: string;
  quantity: number;
  price: number;
  notes: string | null;
}

export interface Order {
  orderId: number;
  tableNumber: string;
  customerName: string;
  orderDate: string;
  totalAmount: number;
  status: string;
  additionalNotes: string | null;
  itemsBeli: OrderItem[];
}

export interface OrderCreateDto {
  tableNumber: string;
  customerName: string;
  additionalNotes?: string;
  cartItems: {
    productId: number;
    quantity: number;
    notes?: string;
  }[];
}

export interface OrderReceipt {
  noNota: string;
  namaResto: string;
  alamat: string;
  meja: string;
  pelanggan: string;
  waktuCetak: string;
  totalBayar: number;
  itemBelanja: {
    menu: string;
    quantity: number;
    hargaSatuan: number;
    subTotal: number;
  }[];
}

/**
 * Get all orders atau search by keyword (Admin only - requires JWT)
 */
export const getAllOrders = async (search?: string): Promise<Order[]> => {
  const endpoint = search
    ? `/api/orders?search=${encodeURIComponent(search)}`
    : '/api/orders';
  
  const response = await apiGet(endpoint); // Auto attach JWT token
  return handleJsonResponse<Order[]>(response);
};

/**
 * Get order by ID (Public endpoint for customer view)
 */
export const getOrderById = async (orderId: number): Promise<Order> => {
  const response = await apiGet(`/api/orders/public/${orderId}`, { skipAuth: true });
  return handleJsonResponse<Order>(response);
};

/**
 * Create new order (Public endpoint)
 */
export const createOrder = async (orderData: OrderCreateDto): Promise<{ orderId: number }> => {
  const response = await apiPost('/api/orders', orderData, { skipAuth: true });
  return handleJsonResponse<{ orderId: number }>(response);
};

/**
 * Mark order as "Lunas" (paid) - Admin only - requires JWT
 */
export const markOrderAsLunas = async (orderId: number): Promise<void> => {
  const response = await apiPut(`/api/orders/${orderId}/lunas`);
  
  if (!response.ok) {
    throw new Error(`Failed to mark order as lunas: ${response.statusText}`);
  }
};

/**
 * Get order receipt/struk (Public endpoint)
 */
export const getOrderReceipt = async (orderId: number): Promise<OrderReceipt> => {
  const response = await apiGet(`/api/orders/${orderId}/struk`, { skipAuth: true });
  return handleJsonResponse<OrderReceipt>(response);
};
