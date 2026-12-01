export interface FeishuMessage {
  id: string;
  senderName: string;
  content: string;
  timestamp: number;
  isSelf?: boolean;
}

export interface FeishuChat {
  id: string;
  title: string;
  kind: 'dm' | 'group';
  members: string[];
  unread?: number;
  messages: FeishuMessage[];
}
