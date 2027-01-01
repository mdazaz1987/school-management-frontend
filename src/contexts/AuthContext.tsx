import React, { createContext, useCallback, useContext, useState, useEffect, ReactNode } from 'react';
import { User, UserRole } from '../types';
import { authService } from '../services/authService';

export interface AuthContextType {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** The password was made up by the school office and has to be replaced before anything else. */
  mustChangePassword: boolean;
  passwordChanged: () => void;
  /** With an email address, or with the admission number of a student. */
  login: (email: string, password: string, schoolId?: string) => Promise<void>;
  /** @param next the page to open, else the login page of the person's school */
  logout: (next?: string) => void;
  hasRole: (...roles: UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mustChangePassword, setMustChangePassword] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const fresh = await authService.refresh();
      if (fresh) {
        setUser(fresh.user);
        setMustChangePassword(fresh.passwordChangeRequired);
      }
    } catch {
      // The server is not reachable: keep what we know, the pages show their own message
    }
  }, []);

  useEffect(() => {
    const stored = authService.getStoredUser();
    setUser(stored);
    setIsLoading(false);
    if (stored) refresh();
  }, [refresh]);

  const login = async (email: string, password: string, schoolId?: string) => {
    const result = await authService.login({ email, password, schoolId });
    setMustChangePassword(result.passwordChangeRequired);
    setUser(result.user);
    refresh();
  };

  const logout = (next?: string) => {
    authService.logout(next);
    setUser(null);
  };

  const hasRole = (...roles: UserRole[]): boolean => roles.some((role) => !!user?.roles.includes(role));

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        isAuthenticated: !!user,
        isLoading,
        mustChangePassword,
        passwordChanged: () => { setMustChangePassword(false); setUser((u) => u && { ...u, passwordIsNumber: false }); },
        login,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
