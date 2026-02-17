import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL } from '../utils/constants';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor : injecte le token ──
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Response interceptor : refresh automatique sur 401 ──
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = await SecureStore.getItemAsync('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');

        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
        await SecureStore.setItemAsync('accessToken', data.accessToken);
        await SecureStore.setItemAsync('refreshToken', data.refreshToken);

        original.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(original);
      } catch {
        await SecureStore.deleteItemAsync('accessToken');
        await SecureStore.deleteItemAsync('refreshToken');
        await SecureStore.deleteItemAsync('user');
      }
    }
    return Promise.reject(error);
  }
);

// ── Auth ──
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  refresh: (data) => api.post('/auth/refresh', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
};

// ── Trips (chauffeur) ──
export const tripAPI = {
  getMyTrips: () => api.get('/trips'),
  getTrip: (id) => api.get(`/trips/${id}`),
  getAvailableDrivers: () => api.get('/trips/drivers'),
  getMyActiveTrip: () => api.get('/trips/my-active'),
  depart: (id) => api.put(`/trips/${id}/depart`),
  complete: (id) => api.put(`/trips/${id}/complete`),
  cancel: (id, reason) => api.put(`/trips/${id}/cancel`, { cancelReason: reason }),
  getStats: () => api.get('/trips/stats'),
  updateLocation: (data) => api.put('/trips/location', data),
};

// ── Bookings (passager + chauffeur) ──
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  getMyBookings: () => api.get('/bookings'),
  getTripBookings: (tripId) => api.get(`/bookings/trip/${tripId}`),
  confirm: (id) => api.put(`/bookings/${id}/confirm`),
  refuse: (id, reason) => api.put(`/bookings/${id}/refuse`, { reason }),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { cancelReason: reason }),
  delete: (id) => api.delete(`/bookings/${id}`),
  rate: (id, data) => api.put(`/bookings/${id}/rate`, data),
};

// ── Users ──
export const userAPI = {
  updateProfile: (data) => api.put('/users/profile', data),
  becomeDriver: (data) => api.put('/users/become-driver', data),
  updatePushToken: (token) => api.put('/users/push-token', { pushToken: token }),
  getProfileStats: () => api.get('/users/stats'),
};

// ── Vehicles ──
export const vehicleAPI = {
  create: (data) => api.post('/vehicles', data),
  getMine: () => api.get('/vehicles/mine'),
  updateMine: (data) => api.put('/vehicles/mine', data),
};

export default api;
