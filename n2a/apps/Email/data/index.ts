import defaults from './defaults.json';
import type { EmailMessage } from '../types';
export const EMAIL_CONFIG = { ...defaults, messages: defaults.messages as EmailMessage[] };
