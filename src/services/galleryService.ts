import apiService from './api';
import { uploadFile } from './uploads';

export interface GalleryImage {
  id: string;
  title?: string;
  event?: string;
  url: string; // needs a login: show it with <SecureImage>
  createdAt?: string;
}

export const galleryService = {
  list: () => apiService.get<GalleryImage[]>('/gallery'),
  create: ({ file, title, event }: { file: File; title?: string; event?: string }) =>
    uploadFile<GalleryImage>('/gallery', file, { title, event }),
  remove: (id: string) => apiService.delete<void>(`/gallery/${id}`),
};
