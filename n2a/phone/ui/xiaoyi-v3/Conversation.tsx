import { executionModel } from "../celia-v2/model";
import React, { useEffect, useState } from "react";
import { Sparkles, Mic, ArrowUp, ChevronRight } from "lucide-react";
import { useBridge } from "../../mobile/bridge";
import { closeAssistant, useAssistant } from "../../mobile/assistantState";
import { Surface, Close, AppBadge } from "./shared";
import { ApprovalLine } from "./Approval";
import { NotificationContent } from "./NotificationContent";
import { useReadingExpansion } from "../celia-v2/continuity";
import type { Proposal } from "../../../shared/types";
import { useXStrings } from "./res/strings";
import { useXNavigation, pushX } from "./navigation";
import { DetailLayer } from "./Overview";
import { useInputVoice } from "./useInputVoice";
import { VoiceFeedback } from "./VoiceFeedback";

type Props = {
  listRef: React.RefObject<HTMLDivElement | null>;
  inputRef: React.RefObject<HTMLTextAreaElement | null>;
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  children: React.ReactNode;
  draft: string;
  stage: string;
  hint: string;
  error: string;
  readOnly: boolean;
  disabled: boolean;
  onChange: (v: string) => void;
  onSubmit: () => void;
  voiceEnabled?: boolean;
  onVoiceSubmit?: (content:string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onScroll: React.UIEventHandler<HTMLDivElement>;
};
export function XiaoyiConversationView(p: Props) {
  const route = useXNavigation((s) => s.stack.at(-1));
  const c = useXStrings(),
    { state } = useBridge();
  const [historyOpen, setHistoryOpen] = useState(false);
  useEffect(() => {
    if (p.draft.trim() || p.stage !== "idle") setHistoryOpen(true);
  }, [p.draft, p.stage]);
  const [voiceError,setVoiceError]=useState('');
  const voice=useInputVoice({scope:(state?.runId??'')+':conversation',enabled:!!p.voiceEnabled,
    preview:!!state?.readOnly,empty:!p.draft.trim(),
    onTap:()=>{p.inputRef.current?.focus();},
    onText:text=>{p.onChange(text);p.onVoiceSubmit?.(text);},
    onError:code=>setVoiceError(code==='unavailable'?c.voiceUnavailable:['not-allowed','service-not-allowed'].includes(code)?c.voiceDenied:c.voiceRetry)});
  if (!state) return null;
  const model = executionModel(state);
  const pending = model.pending,
    history = state.turns.some((t) => t.finalResponse);
  return (
    <Surface kind="chat">
      <div className="xy-chat sheet chat-sheet" inert={!!route}>
        <div className="sheet-top xy-chat-header">
          <Close onClick={closeAssistant} />
          <h2>{c.name}</h2>
        </div>
        <div
          ref={p.listRef}
          className="sheet-body"
          data-scroll-container="xiaoyi.conversation"
          data-scroll-direction="vertical"
          onScroll={p.onScroll}
        >
          <div className="chat-greeting">
            <span className="chat-avatar">
              <AppBadge appId="assistant" />
            </span>
            <h3>{c.hello}</h3>
            <p>{pending.length ? c.greeting : c.greetingQuiet}</p>
          </div>
          {pending.map((proposal) => (
            <ChatSuggestion key={proposal.id} proposal={proposal} />
          ))}
          <button className="chat-background" onClick={() => pushX("activity")}>
            <Sparkles size={14} />
            <span>
              {model.currentBriefs.find((b) => b.domain === "work")?.conclusion ??
                (model.active.length ? `${model.active.length} ${c.running}` :
                  model.receipts.length ? `${model.receipts.length} ${c.receipt}` : c.background)}
            </span>
            <ChevronRight size={14} />
          </button>
          <div className="chat-prompts">
            {[c.promptNow, c.promptWork].map((v) => (
              <button
                className="btn small"
                key={v}
                onClick={() => p.onChange(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <details
            className="xy-history"
            open={historyOpen}
            onToggle={(e) => setHistoryOpen(e.currentTarget.open)}
          >
            <summary>
              {c.chatHistory}
              {history
                ? " · " + state.turns.filter((t) => t.finalResponse).length
                : ""}
            </summary>
            <div className="n2a-conversation xy-transcript">{p.children}</div>
          </details>
        </div>
        <form
          className="sheet-actions"
          onSubmit={(e) => {
            e.preventDefault();
            p.onSubmit();
          }}
        >
          {(voice.active||voice.phase==='cancelled')&&<div className="xy-chat-voice-feedback refractive"><VoiceFeedback phase={voice.phase} preview={!!state.readOnly}/></div>}
          <div {...voice.gesture} data-voice-phase={voice.phase} data-voice-empty={!p.draft.trim()} className="chat-composer refractive" data-keep-keyboard="true">
            <textarea
              ref={p.inputRef}
              aria-label={c.ask}
              placeholder={c.ask}
              rows={1}
              readOnly={p.readOnly}
              maxLength={10000}
              value={p.draft}
              onChange={(e) => p.onChange(e.target.value)}
              onKeyDown={p.onKeyDown}
              onFocus={() => useAssistant.setState({ editing: true })}
              onBlur={() => useAssistant.setState({ editing: false })}
            />
            <button
              type="button"
              className="chat-mic"
              aria-label={c.voice}
              onClick={()=>setVoiceError(state.readOnly?c.voicePreview:c.voiceHoldHint)}
              {...voice.keyboard}
            >
              <Mic size={17} />
            </button>
            <button
              data-voice-exclude
              ref={p.buttonRef}
              className="chat-send"
              type="submit"
              aria-label={c.send}
              disabled={p.disabled}
            >
              <ArrowUp size={17} />
            </button>
          </div>
          {voiceError&&<p className="chat-local-note" role="status">{voiceError}</p>}
          {p.error && (
            <p className="chat-local-note" role="alert">
              {p.error}
            </p>
          )}
          {p.readOnly && (
            <p className="chat-local-note">
              {state.readOnly ? c.readOnly : p.hint}
            </p>
          )}
        </form>
      </div>
      <DetailLayer />
    </Surface>
  );
}

function ChatSuggestion({ proposal }: { proposal: Proposal }) {
  const state = useBridge((s) => s.state);
  const [open, setOpen] = useReadingExpansion(`${state?.runId}:proposal:${proposal.id}:chat`);
  if (!state) return null;
  const source = state.notifications.find((n) => n.id === proposal.sourceNotificationId);
  return (
    <article className="chat-suggestion refractive">
      <button className="notification-cover" aria-expanded={open} onClick={() => setOpen(!open)}>
        <NotificationContent note={source ?? {
          appId: "assistant", title: proposal.summary, body: "", timestamp: state.time,
        }} />
      </button>
      <ApprovalLine id={proposal.id} mode="chat" expanded={open} onExpandedChange={setOpen} />
    </article>
  );
}
