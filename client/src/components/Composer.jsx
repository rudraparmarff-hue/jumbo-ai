import { useEffect, useRef } from 'react';
import { ArrowUp, Paperclip, Square } from 'lucide-react';

export default function Composer({ value, onChange, onSend, onStop, isStreaming, disabled }) {
  const textareaRef = useRef(null);

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, 180)}px`;
  }, [value]);

  const submit = () => {
    if (isStreaming) return;
    if (value.trim() && !disabled) onSend();
  };

  return (
    <div className="composer-wrap">
      <div className="composer-box">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Message Jumbo AI..."
          rows={1}
          disabled={disabled}
          aria-label="Message Jumbo AI"
        />
        <div className="composer-controls">
          <button className="attach-button" type="button" disabled title="File uploads are coming soon"><Paperclip size={17} /><span>Attach</span></button>
          <div className="composer-right">
            <span className="enter-hint">Shift + Enter for a new line</span>
            {isStreaming ? (
              <button className="send-button stop-button" type="button" onClick={onStop} aria-label="Stop generating"><Square size={13} fill="currentColor" /></button>
            ) : (
              <button className="send-button" type="button" onClick={submit} disabled={!value.trim() || disabled} aria-label="Send message"><ArrowUp size={19} strokeWidth={2.5} /></button>
            )}
          </div>
        </div>
      </div>
      <div className="composer-disclaimer">Jumbo AI can make mistakes. Check important information.</div>
    </div>
  );
}
