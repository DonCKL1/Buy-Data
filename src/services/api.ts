import axios from 'axios';

// Base URL points to your Laravel app
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api',
  headers: { 'Content-Type': 'application/json' },
});

// Automatically attach the token to every request if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// AUTH
export const sendOtp = (phone: string, email: string) =>
  api.post('/auth/send-otp', { phone, email });

export const verifyOtp = (phone: string, otp: string) =>
  api.post('/auth/verify-otp', { phone, otp });

export const logout = () =>
  api.post('/auth/logout');

export const getMe = () =>
  api.get('/me');

// PROVIDERS
export const getProviders = () =>
  api.get('/providers');

// ORDERS
export const createOrder = (data: {
  paystack_reference: string;
  package_id: number;
  recipient_phone: string;
}) => api.post('/orders', data);

export const getMyOrders = () =>
  api.get('/orders/mine');

// ADMIN
export const createPackage = (data: { provider_id: number, size: string, duration: string, price: number }) => 
  api.post('/admin/packages', data);
export const deletePackage = (id: number) =>
  api.delete(`/admin/packages/${id}`);

export const getAdminOrders  = () => api.get('/admin/orders');
export const getAdminOrder   = (id: number) => api.get(`/admin/orders/${id}`);
export const approveOrder    = (id: number, note?: string) =>
  api.post(`/admin/orders/${id}/approve`, { admin_note: note });
export const deliverOrder    = (id: number) =>
  api.post(`/admin/orders/${id}/deliver`);