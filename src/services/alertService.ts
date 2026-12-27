import apiService from './api';

export type AlertKind = 'ABSENCE' | 'FEE' | 'RESULT';
export type AlertChannel = 'WHATSAPP' | 'SMS';

export interface AlertSettings {
  enabled: boolean;
  channel: AlertChannel;
  kinds: AlertKind[];
  recipients: 'ONE' | 'ALL';
  whatsappPhoneNumberId?: string;
  /** Never sent back by the server. Empty keeps the saved one. */
  whatsappToken?: string;
  whatsappTokenSaved?: boolean;
  whatsappLanguage: string;
  whatsappTemplates: Partial<Record<AlertKind, string>>;
  /** Like whatsappToken. */
  smsAuthKey?: string;
  smsAuthKeySaved?: boolean;
  smsTemplates: Partial<Record<AlertKind, string>>;
  countryCode: string;
  sendFrom: string;
  sendUntil: string;
  dailyLimit: number;
  optedOut: string[];
}

export interface AlertMessage {
  id: string;
  kind: AlertKind;
  studentName?: string;
  phone: string;
  status: 'WAITING' | 'SENDING' | 'SENT' | 'FAILED' | 'DROPPED';
  channel?: AlertChannel;
  values?: string[];
  createdAt: string;
  sentAt?: string;
  problem?: string;
}

const base = (schoolId: string) => `/admin/schools/${schoolId}/alerts`;

export const alertService = {
  settings: (schoolId: string) => apiService.get<AlertSettings>(base(schoolId)),
  save: (schoolId: string, data: AlertSettings) => apiService.put<AlertSettings>(base(schoolId), data),
  /** Sends one real message, with what was saved. */
  test: (schoolId: string, phone: string, kind: AlertKind) => apiService.post<{ phone: string }>(`${base(schoolId)}/test`, { phone, kind }),
  messages: (schoolId: string, page: number) =>
    apiService.get<{ messages: AlertMessage[]; pages: number; sentThisMonth: number }>(`${base(schoolId)}/messages`, { page }),
};
