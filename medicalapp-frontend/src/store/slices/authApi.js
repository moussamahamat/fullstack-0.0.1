// src/slices/authApi.js
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { logout, setCredentials, updateAccessToken } from './authSlice';

// Get the current hostname and use port 8000 for API calls
const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    const currentUrl = new URL(window.location.href);
    return `${currentUrl.protocol}//${currentUrl.hostname}:8000`;
  }
  return 'http://localhost:8000'; // fallback for SSR
};

const baseQuery = fetchBaseQuery({
  baseUrl: getApiBaseUrl(),
  credentials: 'include', // send cookies for refresh/logout
  prepareHeaders: (headers, { getState }) => {
    const token = getState().auth.accessToken;
    if (token) {
      headers.set('authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Single-flight mutex for refresh to avoid 429 from concurrent refresh attempts
let refreshPromise = null;

const baseQueryWithReauth = async (args, api, extraOptions) => {
  let result = await baseQuery(args, api, extraOptions);

  // Add retry logic for Safari compatibility
  if (result?.error && !result.error.status) {
    // Network error - retry once after a short delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    result = await baseQuery(args, api, extraOptions);
  }

  if (result?.error?.status === 401 || result?.error?.status === 403) {
    const requestUrl = typeof args === 'string' ? args : args?.url;
    // If the 401 is from the refresh endpoint itself, don't retry -> logout
    if (requestUrl && requestUrl.includes('api/auth/cookie-refresh/')) {
      try { sessionStorage.removeItem('session_hint'); } catch (_) {}
      api.dispatch(logout());
      return result;
    }

    // Ensure only one refresh request in-flight
    if (!refreshPromise) {
      refreshPromise = (async () => {
        const refreshRes = await baseQuery(
          { url: 'api/auth/cookie-refresh/', method: 'POST' },
          api,
          extraOptions
        );
        if (refreshRes?.data?.access) {
          api.dispatch(updateAccessToken(refreshRes.data.access));
          return true;
        }
        try { sessionStorage.removeItem('session_hint'); } catch (_) {}
        api.dispatch(logout());
        return false;
      })().finally(() => {
        // Allow future refreshes
        setTimeout(() => { refreshPromise = null; }, 0);
      });
    }

    const ok = await refreshPromise;
    if (ok) {
      // Retry original request once with new access token
      result = await baseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: baseQueryWithReauth,
  endpoints: (builder) => ({
    cookieRefresh: builder.mutation({
      query: () => ({
        url: 'api/auth/cookie-refresh/',
        method: 'POST',
      }),
    }),
    getMe: builder.query({
      query: () => ({
        url: 'api/users/me/',
        method: 'GET',
      }),
    }),
    login: builder.mutation({
      query: (credentials) => ({
        url: 'api/auth/login/',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          // Backend returns { access, user }, refresh is in httpOnly cookie
          dispatch(setCredentials({ user: data.user, access: data.access }));
          // Set session hint cross-tab and broadcast LOGIN
          try {
            sessionStorage.setItem('session_hint', '1');
            localStorage.setItem('session_hint', '1');
          } catch (_) {}
          try {
            if (typeof BroadcastChannel !== 'undefined') {
              const ch = new BroadcastChannel('auth');
              ch.postMessage({ type: 'LOGIN' });
              ch.close();
            }
          } catch (_) { /* noop */ }
        } catch (error) {
          console.error('Login error:', error);
        }
      },
    }),
    register: builder.mutation({
      query: (userData) => ({
        url: 'api/auth/register/',
        method: 'POST',
        body: userData,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          // Backend returns { access, user } and sets cookie
          if (data?.user && data?.access) {
            dispatch(setCredentials({ user: data.user, access: data.access }));
            // Set session hint cross-tab and broadcast LOGIN
            try {
              sessionStorage.setItem('session_hint', '1');
              localStorage.setItem('session_hint', '1');
            } catch (_) {}
            try {
              if (typeof BroadcastChannel !== 'undefined') {
                const ch = new BroadcastChannel('auth');
                ch.postMessage({ type: 'LOGIN' });
                ch.close();
              }
            } catch (_) { /* noop */ }
          }
        } catch (error) {
          console.error('Registration error:', error);
        }
      },
    }),
    logout: builder.mutation({
      // Use cookie-based logout; backend will blacklist using cookie and clear it
      query: () => ({
        url: 'api/auth/cookie-logout/',
        method: 'POST',
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch (error) {
          // Swallow errors; client logout proceeds regardless
        } finally {
          dispatch(logout());
          // Remove session hints cross-tab
          try {
            sessionStorage.removeItem('session_hint');
            localStorage.removeItem('session_hint');
          } catch (_) {}
          // Cross-tab logout sync
          try {
            if (typeof BroadcastChannel !== 'undefined') {
              const ch = new BroadcastChannel('auth');
              ch.postMessage({ type: 'LOGOUT' });
              ch.close();
            }
          } catch (_) { /* noop */ }
        }
      },
    }),
  }),
});

export const {
  useCookieRefreshMutation,
  useGetMeQuery,
  useLazyGetMeQuery,
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation
} = authApi;