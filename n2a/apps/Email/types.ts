export interface EmailMessage {
  id: string;
  fromName: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  timestamp: number;
  read: boolean;
  folder: 'inbox' | 'sent';
  replyTo?: string;
}
