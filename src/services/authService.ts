import apiService from './api';
import { AuthResponse, LoginRequest, User, UserRole } from '../types';
import { activeSchoolId, loginPath, setActiveSchoolId, storedUser } from './session';

function readToken(token: string): any {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  // Names can be in any script, so the bytes have to be read as UTF-8
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// True when the token is missing, unreadable or past its expiry time
function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const { exp } = readToken(token);
    return typeof exp === 'number' && exp * 1000 <= Date.now();
  } catch {
    return true;
  }
}

function cleanRoles(roles: unknown): UserRole[] {
  const list = typeof roles === 'string' ? roles.split(',') : Array.isArray(roles) ? roles : [];
  return list.map((r) => String(r).trim().replace(/^ROLE_/, '').toUpperCase()).filter(Boolean) as UserRole[];
}

/** For a super admin, the user belongs to the school picked in the header. */
function withActiveSchool(user: User): User {
  const picked = user.roles.includes('SUPER_ADMIN') ? activeSchoolId() : null;
  return picked ? { ...user, schoolId: picked } : user;
}

export const authService = {
  async login(credentials: LoginRequest): Promise<{ user: User; passwordChangeRequired: boolean }> {
    const response = await apiService.post<AuthResponse>('/auth/login', credentials);
    const payload = readToken(response.accessToken);
    const user: User = {
      id: payload.sub || payload.userId || '',
      email: payload.email || '',
      firstName: payload.firstName || '',
      lastName: payload.lastName || '',
      roles: cleanRoles(payload.roles || payload.authorities),
      schoolId: payload.schoolId || '',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    setActiveSchoolId(null);
    localStorage.setItem('token', response.accessToken);
    localStorage.setItem('user', JSON.stringify(user));
    return { user, passwordChangeRequired: !!response.passwordChangeRequired };
  },

  /** Name, photo and rights as they are now, in case they changed since the login. */
  async refresh(): Promise<{ user: User; passwordChangeRequired: boolean } | null> {
    const stored = storedUser();
    if (!stored) return null;
    const [me, profile] = await Promise.all([
      apiService.get<any>('/auth/me'),
      apiService.get<any>('/profile').catch(() => ({})),
    ]);
    const user: User = {
      ...stored,
      firstName: me.firstName ?? stored.firstName,
      lastName: me.lastName ?? stored.lastName,
      roles: cleanRoles(me.authorities),
      schoolId: me.schoolId ?? stored.schoolId,
      profilePhoto: profile.profilePhoto,
      passwordIsNumber: !!me.passwordIsNumber,
    };
    localStorage.setItem('user', JSON.stringify(user));
    return { user: withActiveSchool(user), passwordChangeRequired: !!me.passwordChangeRequired };
  },

  logout(next = loginPath()) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setActiveSchoolId(null);
    window.location.href = next;
  },

  getStoredUser(): User | null {
    // An expired login must lead to the login page, not to pages with no data
    if (isTokenExpired(localStorage.getItem('token'))) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      return null;
    }
    const user = storedUser();
    return user ? withActiveSchool(user) : null;
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    const { accessToken } = await apiService.post<{ accessToken?: string }>('/auth/change-password', { currentPassword, newPassword });
    // The new password ended every login of the account, this one too
    if (accessToken) localStorage.setItem('token', accessToken);
  },

  async forgotPassword(email: string, schoolId?: string): Promise<{ message?: string }> {
    return apiService.post('/auth/forgot-password', { email, schoolId });
  },

  async resetPassword(token: string, newPassword: string): Promise<{ loginPath?: string }> {
    return apiService.post('/auth/reset-password', { token, newPassword });
  },
};
