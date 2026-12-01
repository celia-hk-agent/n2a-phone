import { createVolatileOsStore } from './createOsStore';
import { KeyboardService } from './keyboard/KeyboardService';
import { SystemShadeService } from './SystemShadeService';
import { TextSelectionService } from './TextSelectionService';

// A visual, swipe-to-unlock keyguard. No PIN or authentication is configured.
const store = createVolatileOsStore('lockScreen', { locked: false });

export const LockScreenService = {
  getState: store.getState,
  subscribe: (listener: () => void) => store.subscribe(listener),
  lock(): void {
    if (store.getState().locked) return;
    KeyboardService.hide();
    SystemShadeService.close();
    TextSelectionService.hideSelectionMenu();
    store.setState({ locked: true });
  },
  unlock(): void {
    store.setState({ locked: false });
  },
};
