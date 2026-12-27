import { smallerPhoto } from '../utils/photo';
import apiService from './api';
import { uploadFile } from './uploads';

export interface GalleryPhoto {
  id: string;
  title?: string; // the caption
  details?: string;
  url: string; // needs a login: show it with <SecureImage>
}

/** The photos of one event. */
export interface GalleryAlbum {
  id: string;
  name: string; // empty for old photos without an event
  details?: string;
  date: string;
  createdByName?: string;
  sentToOfficeAt?: string; // a teacher asked the office to share it
  sharedAt?: string; // before this only the office and its maker see it
  photoCount: number;
  photos: GalleryPhoto[]; // in the list of albums only the first one
  editable: boolean;
}

/** What may be written with a photo; none of it has to be. */
export type PhotoText = Pick<GalleryPhoto, 'title' | 'details'>;

export type AlbumDetails = Pick<GalleryAlbum, 'name' | 'details' | 'date'>;

export const galleryService = {
  list: () => apiService.get<GalleryAlbum[]>('/gallery/albums'),
  get: (id: string) => apiService.get<GalleryAlbum>(`/gallery/albums/${id}`),
  create: (album: AlbumDetails) => apiService.post<GalleryAlbum>('/gallery/albums', album),
  update: (id: string, album: AlbumDetails) => apiService.put<GalleryAlbum>(`/gallery/albums/${id}`, album),
  share: (id: string) => apiService.post<GalleryAlbum>(`/gallery/albums/${id}/share`),
  remove: (id: string) => apiService.delete<void>(`/gallery/albums/${id}`),
  addPhoto: async (id: string, file: File, { title, details }: PhotoText) =>
    uploadFile<GalleryPhoto>(`/gallery/albums/${id}/photos`, await smallerPhoto(file), { title, details }),
  updatePhoto: (id: string, text: PhotoText) => apiService.put<GalleryPhoto>(`/gallery/${id}`, text),
  removePhoto: (id: string) => apiService.delete<void>(`/gallery/${id}`),
};
