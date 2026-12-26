import apiService from './api';
import { CustomFieldConfig } from '../types';

const normalize = ({ required, active, ...f }: any): CustomFieldConfig => ({ ...f, isRequired: !!required, isActive: !!active });
const toPayload = ({ isRequired, isActive, ...f }: Partial<CustomFieldConfig>) => ({ ...f, required: isRequired, active: isActive });

export const customFieldService = {
  list: async (params: { entityType?: string; activeOnly?: boolean } = {}) =>
    ((await apiService.get<any[]>('/custom-fields', params)) || []).map(normalize),
  create: async (data: Partial<CustomFieldConfig>) => normalize(await apiService.post<any>('/custom-fields', toPayload(data))),
  update: async (id: string, data: Partial<CustomFieldConfig>) =>
    normalize(await apiService.put<any>(`/custom-fields/${id}`, toPayload(data))),
  remove: (id: string) => apiService.delete<void>(`/custom-fields/${id}`),
  toggleActive: (id: string) => apiService.patch<any>(`/custom-fields/${id}/toggle-active`),
  reorder: (order: { id: string; displayOrder: number }[]) => apiService.put<void>('/custom-fields/reorder', order),
};
