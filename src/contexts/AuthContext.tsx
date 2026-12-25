import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { BACKEND_URL, TOKEN_STORAGE_KEY, USER_STORAGE_KEY, fetchWithWakeupRetry, getAuthHeaders } from "@/lib/apiConfig";

export interface User {
  id: number;
  name?: string;
  display_name?: string;
  email: string;
  created_at?: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (user: User, token?: string) => void;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  login: () => {},
  refreshUser: async () => {},
  signOut: async () => {},
});

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // ============================================================
  // LOAD CURRENT USER FROM FLASK SESSION
  // ============================================================

  const refreshUser = async () => {
    try {
      const response = await fetch(
        `${BACKEND_URL}/me`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
            ...getAuthHeaders(),
          },
        }
      );

      if (!response.ok) {
        setUser(null);
        localStorage.removeItem(USER_STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        return;
      }

      const data = await response.json();

      if (data.success && data.logged_in && data.user) {
        setUser(data.user);

        localStorage.setItem(
          USER_STORAGE_KEY,
          JSON.stringify(data.user)
        );
      } else {
        setUser(null);
        localStorage.removeItem(USER_STORAGE_KEY);
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch (error) {
      console.error(
        "Failed to restore authentication session:",
        error
      );

      // Fall back to localStorage if Flask is temporarily
      // unavailable.
      try {
        const storedUser =
          localStorage.getItem("infrascan_user");

        if (storedUser) {
          setUser(JSON.parse(storedUser));
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      }
    }
  };

  // ============================================================
  // INITIAL AUTH CHECK
  // ============================================================

  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const response = await fetchWithWakeupRetry(
          `${BACKEND_URL}/me`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
              ...getAuthHeaders(),
            },
          },
          2
        );

        if (!mounted) {
          return;
        }

        if (!response.ok) {
          setUser(null);
          localStorage.removeItem(USER_STORAGE_KEY);
          localStorage.removeItem(TOKEN_STORAGE_KEY);
          return;
        }

        const data = await response.json();

        if (
          data.success &&
          data.logged_in &&
          data.user
        ) {
          setUser(data.user);

          localStorage.setItem(
            USER_STORAGE_KEY,
            JSON.stringify(data.user)
          );
        } else {
          setUser(null);
          localStorage.removeItem(USER_STORAGE_KEY);
          localStorage.removeItem(TOKEN_STORAGE_KEY);
        }
      } catch (error) {
        console.error(
          "Authentication initialization error:",
          error
        );

        // Fallback to localStorage.
        try {
          const storedUser =
            localStorage.getItem("infrascan_user");

          if (storedUser) {
            setUser(JSON.parse(storedUser));
          } else {
            setUser(null);
          }
        } catch {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  // ============================================================
  // LOGIN
  // ============================================================

  const login = (loggedInUser: User, token?: string) => {
    setUser(loggedInUser);

    localStorage.setItem(
      USER_STORAGE_KEY,
      JSON.stringify(loggedInUser)
    );
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  };

  // ============================================================
  // LOGOUT
  // ============================================================

  const signOut = async () => {
    try {
      await fetch(
        `${BACKEND_URL}/logout`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            ...getAuthHeaders(),
          },
        }
      );
    } catch (error) {
      console.error(
        "Logout request failed:",
        error
      );
    } finally {
      setUser(null);
      localStorage.removeItem(USER_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        refreshUser,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () =>
  useContext(AuthContext);