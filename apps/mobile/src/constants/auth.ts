import Constants from 'expo-constants';

/**
 * Google OAuth Configuration constants for Kivo Mobile
 *
 * Client IDs provided for Google Cloud Project 425815966389:
 * - Web Client ID (backend / offline access / token verification):
 *   425815966389-ukpdgb9ba35buqo47rlakfjueipa3ope.apps.googleusercontent.com
 * - iOS Client ID:
 *   425815966389-2464ge9ivk2rvlo4smkfnkrb2kboa9ef.apps.googleusercontent.com
 * - Android Client ID:
 *   425815966389-pb8drl52cjcdlud7u15ee8c7th4t4gvj.apps.googleusercontent.com
 */
export const GOOGLE_AUTH_CONFIG = {
  webClientId: '425815966389-ukpdgb9ba35buqo47rlakfjueipa3ope.apps.googleusercontent.com',
  iosClientId: '425815966389-2464ge9ivk2rvlo4smkfnkrb2kboa9ef.apps.googleusercontent.com',
  androidClientId: '425815966389-pb8drl52cjcdlud7u15ee8c7th4t4gvj.apps.googleusercontent.com',
  iosUrlScheme: 'com.googleusercontent.apps.425815966389-2464ge9ivk2rvlo4smkfnkrb2kboa9ef',
  scopes: ['profile', 'email'],
  offlineAccess: true,
} as const;

const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, '');
const expoHost = Constants.expoConfig?.hostUri?.split(':')[0];

export const API_CONFIG = {
  // Use the same backend as Web. Expo development builds fall back to the
  // machine running Metro, avoiding a stale hard-coded LAN address.
  baseUrl: configuredApiUrl || (expoHost ? `http://${expoHost}:5000` : 'http://192.168.0.100:5000'),
  endpoints: {
    mobileGoogleAuth: '/api/auth/mobile/google',
    logout: '/api/auth/logout',
  },
} as const;
