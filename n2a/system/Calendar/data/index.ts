import defaults from './defaults.json';
import { CALENDAR_CONSTANTS } from '../constants';
import type { CalendarSettings } from '../../../shared/calendarTypes';

export const CALENDAR_CONFIG = {
  ...CALENDAR_CONSTANTS,
  ...defaults,
  settings: defaults.settings as CalendarSettings,
};

