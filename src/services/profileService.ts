import apiService, { resolveUrl } from './api';
import { uploadFile } from './uploads';

export interface ProfileUpdateData {
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  address?: string;
}

export const profileService = {
  getProfile: () => apiService.get<any>('/profile'),

  updateProfile: (data: ProfileUpdateData) => apiService.put<any>('/profile', data),

  changeEmail: (email: string, currentPassword: string) => apiService.put<any>('/profile/email', { email, currentPassword }),

  uploadPhoto: (file: File) => uploadFile<{ success: boolean; message: string; photoUrl: string }>('/profile/photo', file),

  getPhotoUrl(filename: string | null | undefined): string | null {
    if (!filename) return null;
    return /^(https?:|data:|\/)/.test(filename) ? resolveUrl(filename) : resolveUrl(`/api/profile/photo/${filename}`);
  },

  deletePhoto: () => apiService.delete<{ success: boolean; message: string }>('/profile/photo'),
};
