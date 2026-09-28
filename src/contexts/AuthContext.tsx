import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

const BACKEND_URL = import.meta.env.VITE_INFRASCAN_BACKEND_URL || "http://192.168.0.140:5000";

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
  login: (user: User) => void;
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
          },
        }
      );

      if (!response.ok) {
        setUser(null);
        localStorage.removeItem("infrascan_user");
        return;
      }

      const data = await response.json();

      if (data.success && data.logged_in && data.user) {
        setUser(data.user);

        localStorage.setItem(
          "infrascan_user",
          JSON.stringify(data.user)
        );
      } else {
        setUser(null);
        localStorage.removeItem("infrascan_user");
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
        const response = await fetch(
          `${BACKEND_URL}/me`,
          {
            method: "GET",
            credentials: "include",
            headers: {
              Accept: "application/json",
            },
          }
        );

        if (!mounted) {
          return;
        }

        if (!response.ok) {
          setUser(null);
          localStorage.removeItem("infrascan_user");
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
            "infrascan_user",
            JSON.stringify(data.user)
          );
        } else {
          setUser(null);
          localStorage.removeItem("infrascan_user");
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

  const login = (loggedInUser: User) => {
    setUser(loggedInUser);

    localStorage.setItem(
      "infrascan_user",
      JSON.stringify(loggedInUser)
    );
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
      localStorage.removeItem("infrascan_user");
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