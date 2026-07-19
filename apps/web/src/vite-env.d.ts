/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME: string;
  readonly VITE_APP_ENV: string;
  readonly VITE_API_BASE_URL: string;
  readonly VITE_SOCKET_URL: string;
  readonly VITE_PUBLIC_SITE_URL: string;
  readonly VITE_RAZORPAY_KEY_ID: string;
  readonly VITE_DEFAULT_LANGUAGE: string;
  readonly VITE_SUPPORTED_LANGUAGES: string;
  readonly VITE_ENABLE_BENEFICIARY_PORTAL: string;
  readonly VITE_ENABLE_TWO_FACTOR_AUTH: string;
  readonly VITE_ENABLE_WHATSAPP_NOTIFICATIONS: string;
  readonly VITE_ENABLE_RECURRING_DONATIONS: string;
  readonly VITE_SENTRY_DSN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
