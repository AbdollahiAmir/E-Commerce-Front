import { PagedResult } from './pages.models';

export interface ContactMessage {
  id: number;
  name: string;
  phoneNumber: string | null;
  email: string | null;
  subject: string | null;
  message: string;
  ipAddress: string | null;
  createdAt: string;
  isRead: boolean;
  readAt: string | null;
  readByName: string | null;
}

export type ContactMessagePage = PagedResult<ContactMessage>;
