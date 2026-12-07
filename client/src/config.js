// Centralized API and environment configuration for TransitIQ
// Automatically adapts between development (localhost/local IP) and deployed production HTTPS URLs.

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5001";

export const APP_CONFIG = {
  name: "TransitIQ",
  tagline: "Know Your Bus. Know Your Time. Travel Smarter.",
  defaultCity: "Sangli",
  refreshIntervalMs: 4000,
  minButtonTouchTargetPx: 44
};
