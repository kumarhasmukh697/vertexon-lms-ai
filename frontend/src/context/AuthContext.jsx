import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  refreshAccessToken,
  getUserProfile,
} from "../services/authService";

import {
  setApiAccessToken,
  setAuthenticationFailureHandler,
  setAccessTokenUpdateHandler,
} from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [refreshToken, setRefreshToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Avoid duplicate refresh requests in React StrictMode.
  const restorationStarted = useRef(false);

  // Restore the user's session when the application starts.
  useEffect(() => {
    if (restorationStarted.current) return;

    restorationStarted.current = true;

    const restoreSession = async () => {
      try {
        const tokenData = await refreshAccessToken();

        const profile = await getUserProfile(tokenData.access);

        setAccessToken(tokenData.access);
        setUser(profile);
      } catch (error) {
        setUser(null);
        setAccessToken(null);
        setRefreshToken(null);
      } finally {
        setLoading(false);
      }
    };

    restoreSession();
  }, []);

  // Clear authentication state if automatic token refresh fails.
  useEffect(() => {
    setAuthenticationFailureHandler(() => {
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
    });

    // Keep React updated when Axios receives a new access token.
    setAccessTokenUpdateHandler((newToken) => {
      setAccessToken(newToken);
    });

    return () => {
      setAuthenticationFailureHandler(null);
      setAccessTokenUpdateHandler(null);
    };
  }, []);

  // Keep Axios updated whenever the access token changes.
  useEffect(() => {
    setApiAccessToken(accessToken);
  }, [accessToken]);

  const value = {
    user,
    setUser,
    accessToken,
    setAccessToken,
    refreshToken,
    setRefreshToken,
    loading,
    setLoading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
