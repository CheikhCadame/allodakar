// Mettre à jour avec l'URL cloudflared tunnel + /api
export const API_BASE_URL = 'https://drawn-wave-pursuit-eat.trycloudflare.com/api';

export const TRIP_STATUSES = {
  ACTIVE: 'active',
  FULL: 'full',
  DEPARTED: 'departed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const TRIP_STATUS_LABELS = {
  active: 'Disponible',
  full: 'Complet',
  departed: 'En route',
  completed: 'Terminé',
  cancelled: 'Annulé',
};

export const BOOKING_STATUSES = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  REFUSED: 'refused',
  CANCELLED: 'cancelled',
  COMPLETED: 'completed',
  NO_SHOW: 'no_show',
};

export const BOOKING_STATUS_LABELS = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  refused: 'Refusé',
  cancelled: 'Annulé',
  completed: 'Terminé',
  no_show: 'Absent',
};

export const ROLES = {
  PASSENGER: 'passenger',
  DRIVER: 'driver',
  ADMIN: 'admin',
};
