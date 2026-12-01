import {Mic} from 'lucide-react';
import type {VoicePhase} from '../../mobile/holdToSpeak';
import {useXStrings} from './res/strings';

export function VoiceFeedback({phase,preview}:{phase:VoicePhase;preview:boolean}) {
  const c=useXStrings();
  const title=phase==='cancelled'?c.voiceCancelled:phase==='transcribing'?c.voiceTranscribing:phase==='armed'?c.voiceHold:preview?c.voiceHold:c.voiceListening;
  return <div className="xy-voice-feedback" role="status" aria-live="polite">
    <span className="xy-voice-symbol" aria-hidden="true"><Mic size={17}/></span>
    <div><b>{title}</b><small>{preview?c.voicePreview:phase==='listening'?c.voiceRelease:c.voiceCancelHint}</small></div>
  </div>;
}
