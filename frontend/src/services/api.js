
import axios from "axios";


function getCookie(name) {
  const cookies = document.cookie.split(";");

  for (const cookie of cookies) {
    const [key, ...value] = cookie.trim().split("=");

    if (key === name) {
      return decodeURIComponent(value.join("="));
    }
  }

  return null;
}

const api = axios.create({
  baseURL: "http://localhost:8000/api/v1/",
  headers: {
    "Content-Type": "application/json",
  },
  withCredentials: true,
});

// Keep the latest access token outside React.
let accessToken = null;

// AuthContext can update the token through this function.
export const setApiAccessToken = (token) => {
  accessToken = token;
};

// AuthContext registers what should happen if refresh fails.
let onAuthenticationFailure = null;

export const setAuthenticationFailureHandler = (handler) => {
  onAuthenticationFailure = handler;
};


// Callback to update AuthContext when a new access token is generated.
let onAccessTokenUpdate = null;

export const setAccessTokenUpdateHandler = (handler) => {
  onAccessTokenUpdate = handler;
};

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  const csrfToken = getCookie("csrftoken");

  if (csrfToken) {
    config.headers["X-CSRFToken"] = csrfToken;
  }

  return config;
});

// Prevent multiple simultaneous refresh requests.
let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error);
    }

    // Do not attempt refresh for authentication endpoints.
    const authEndpoints = [
      "auth/login/",
      "auth/register/",
      "auth/refresh/",
      "auth/logout/",
    ];

    const isAuthEndpoint = authEndpoints.some((endpoint) =>
      originalRequest.url?.includes(endpoint)
    );

    if (isAuthEndpoint || originalRequest._retry) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    try {
      if (!refreshPromise) {
        refreshPromise = api
          .post("auth/refresh/", {})
          .then((response) => {
            const newAccessToken = response.data.access;

            setApiAccessToken(newAccessToken);

            // Also update the access token in AuthContext.
            if (onAccessTokenUpdate) {
              onAccessTokenUpdate(newAccessToken);
            }

            return newAccessToken;
          })
          .finally(() => {
            refreshPromise = null;
          });
      }

      const newAccessToken = await refreshPromise;

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`;

      return api(originalRequest);
    } catch (refreshError) {
      setApiAccessToken(null);

      if (onAuthenticationFailure) {
        onAuthenticationFailure();
      }

      return Promise.reject(refreshError);
    }
  }
);

export default api;