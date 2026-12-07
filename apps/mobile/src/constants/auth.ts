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

export const API_CONFIG = {
  baseUrl: 'http://192.168.0.100:5000',
  endpoints: {
    mobileGoogleAuth: '/api/auth/mobile/google',
    logout: '/api/auth/logout',
  },
} as const;
