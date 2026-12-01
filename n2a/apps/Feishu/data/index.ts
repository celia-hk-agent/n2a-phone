import defaults from './defaults.json';
import type { FeishuChat } from '../types';
export const FEISHU_CONFIG = { ...defaults, chats: defaults.chats as FeishuChat[] };
