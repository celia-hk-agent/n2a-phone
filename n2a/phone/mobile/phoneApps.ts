import {getStore} from '../../os/createAppStore';
import {useContactsStore} from '../../system/Contacts/state';
import {useContactsProviderStore} from '../../os/providers/ContactsProvider';
import {useSmsProviderStore} from '../../os/providers/SmsProvider';
import {useMediaProviderStore} from '../../os/providers/MediaProvider';
import {useOsStateStore} from '../../os/OsStateStore';
import {phoneCallLogs} from './callHistory';
import type {RealCall} from '../../shared/voiceApi';
import ContentResolver from '../../os/ContentResolver';
import {projectAppState} from './appProjection';
import type {PhoneState} from '../../shared/types';

export function syncPhoneCallHistory(state:PhoneState,direct:RealCall[]=[]){
  useContactsStore.setState({callLogs:phoneCallLogs(state,direct)});
}

export function syncPhoneApps(state: PhoneState, previous: PhoneState | null, direct:RealCall[] = []) {
  for (const [appId, data] of Object.entries(state.phoneApps ?? {})) {
    if (previous && previous.runId === state.runId && JSON.stringify(previous.phoneApps?.[appId]) === JSON.stringify(data)) continue;
    const store = getStore(appId);
    if (store) store.setState(projectAppState(appId, data, store.getState()));
    if (appId === 'contacts') {
      syncPhoneCallHistory(state,direct);
      useContactsProviderStore.setState({contacts: data.people});
      ContentResolver.notifyChange('content://contacts/contacts');
    } else if (appId === 'sms') {
      useSmsProviderStore.setState({conversations: data.conversations, messagesByConversationId: data.messagesByConversationId});
      ContentResolver.notifyChange('content://sms/conversations');
    } else if (appId === 'gallery') {
      useMediaProviderStore.setState({favorites: data.favorites});
      ContentResolver.notifyChange('content://media/images');
    } else if (appId === 'settings') {
      const current = useOsStateStore.getState();
      const {brightness, mediaVolume, ...global} = data.preferences;
      const system = {...current.settings.system};
      if (brightness !== undefined) system.brightness = brightness;
      if (mediaVolume !== undefined) system.mediaVolume = mediaVolume;
      useOsStateStore.setState({settings: {system, global: {...current.settings.global, ...global}},
        hardware: {...current.hardware, wifi: {...current.hardware.wifi, connectedSsid: data.connectedSsid ?? undefined}}});
    }
  }
}
