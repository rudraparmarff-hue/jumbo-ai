import { useState } from 'react';
import { Bot, Check, Copy, RefreshCw, UserRound } from 'lucide-react';
import MarkdownContent from './MarkdownContent.jsx';

export default function Message({ message, isLastAssistant, onRegenerate }) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch { setCopied(false); }
  };

  return (
    <article className={`message-row ${isUser ? 'user-message' : 'assistant-message'}`}>
      <div className={`message-avatar ${isUser ? 'user-avatar' : 'assistant-avatar'}`}>
        {isUser ? <UserRound size={16} /> : <Bot size={17} />}
      </div>
      <div className="message-body">
        <div className="message-author">{isUser ? 'You' : 'Jumbo AI'}</div>
        {isUser ? (
          <div className="user-message-content">{message.content}</div>
        ) : (
          <div className="assistant-message-content">
            {message.content ? <MarkdownContent content={message.content} /> : message.streaming ? <span className="thinking-dots"><i /><i /><i /></span> : null}
            {message.streaming && message.content && <span className="stream-cursor" />}
          </div>
        )}
        {!isUser && !message.streaming && message.content && (
          <div className="message-toolbar">
            <button onClick={copy} aria-label="Copy response">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? 'Copied' : 'Copy'}</button>
            {isLastAssistant && <button onClick={onRegenerate} aria-label="Regenerate response"><RefreshCw size={14} />Regenerate</button>}
          </div>
        )}
      </div>
    </article>
  );
}
