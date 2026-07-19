export const appConfig = {
  name: import.meta.env.VITE_APP_NAME ?? 'Avataar',
  tagline: 'Transforming Lives, Building Futures',
  env: import.meta.env.VITE_APP_ENV ?? 'development',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000/api/v1',
  socketUrl: import.meta.env.VITE_SOCKET_URL ?? 'http://localhost:5000',
  publicSiteUrl: import.meta.env.VITE_PUBLIC_SITE_URL ?? 'http://localhost:5173',
  razorpayKeyId: import.meta.env.VITE_RAZORPAY_KEY_ID ?? '',
  defaultLanguage: import.meta.env.VITE_DEFAULT_LANGUAGE ?? 'en',
  supportedLanguages: (import.meta.env.VITE_SUPPORTED_LANGUAGES ?? 'en,hi').split(','),
  features: {
    beneficiaryPortal: import.meta.env.VITE_ENABLE_BENEFICIARY_PORTAL === 'true',
    twoFactorAuth: import.meta.env.VITE_ENABLE_TWO_FACTOR_AUTH !== 'false',
    whatsappNotifications: import.meta.env.VITE_ENABLE_WHATSAPP_NOTIFICATIONS !== 'false',
    recurringDonations: import.meta.env.VITE_ENABLE_RECURRING_DONATIONS !== 'false',
  },
} as const;
