/** Public presentation SDK consumed by the console; implementation stays in the phone repository. */
export {uiOptions, resolveUI, type UIVersion} from './ui/registry';
export {c} from './ui/celia-v1/res/strings';
export {useXStrings, xiaoyiLabel} from './ui/xiaoyi-v3/res/strings';
export {optionalUIStrings, optionalUIStringsEn} from './ui/res/optional';
export {useAppStrings} from '../os/useAppStrings';
export {canSubmitMessage} from './mobile/messageCapabilities';
export {default as ringback} from '../system/Contacts/assets/audio/ringback.wav';
export {default as ringtone} from '../system/Contacts/assets/audio/ringtone.wav';
