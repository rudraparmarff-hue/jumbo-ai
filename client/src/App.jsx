import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import Sidebar from './components/Sidebar.jsx';
import Header from './components/Header.jsx';
import EmptyState from './components/EmptyState.jsx';
import Composer from './components/Composer.jsx';
import Message from './components/Message.jsx';
import { checkApiHealth, streamChat } from './lib/api.js';
import { readActiveChatId, readChats, readTheme, writeActiveChatId, writeChats, writeTheme } from './lib/storage.js';
import { createChat, makeId, titleFromMessage } from './lib/utils.js';

export default function App() {
  const [chats, setChats] = useState(() => readChats());
  const [activeId, setActiveId] = useState(() => readActiveChatId());
  const [theme, setTheme] = useState(() => readTheme());
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [input, setInput] = useState('');
  const [streamingChatId, setStreamingChatId] = useState(null);
  const [configured, setConfigured] = useState(true);
  const [toast, setToast] = useState(null);
  const abortRef = useRef(null);
  const scrollRef = useRef(null);
  const toastTimerRef = useRef(null);

  const activeChat = useMemo(() => chats.find((chat) => chat.id === activeId) || null, [chats, activeId]);
  const isStreaming = Boolean(streamingChatId && streamingChatId === activeId);
  const anyStreaming = Boolean(streamingChatId);

  useEffect(() => writeChats(chats), [chats]);
  useEffect(() => writeActiveChatId(activeId), [activeId]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    writeTheme(theme);
  }, [theme]);
  useEffect(() => {
    let mounted = true;
    checkApiHealth()
      .then((health) => { if (mounted) setConfigured(Boolean(health.configured)); })
      .catch(() => { if (mounted) setConfigured(false); });
    return () => { mounted = false; };
  }, []);
  useEffect(() => () => {
    abortRef.current?.abort();
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeChat?.messages?.length, activeChat?.messages?.at(-1)?.content]);

  const showToast = useCallback((message, type = 'error') => {
    setToast({ id: makeId(), message, type });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4800);
  }, []);

  const updateChat = useCallback((chatId, updater) => {
    setChats((current) => current.map((chat) => {
      if (chat.id !== chatId) return chat;
      const updated = updater(chat);
      return { ...updated, updatedAt: Date.now() };
    }));
  }, []);

  const startStream = useCallback(async (chatId, history) => {
    const assistantId = makeId();
    const controller = new AbortController();
    abortRef.current = controller;
    setStreamingChatId(chatId);
    updateChat(chatId, (chat) => ({
      ...chat,
      messages: [...chat.messages, { id: assistantId, role: 'assistant', content: '', streaming: true }],
    }));

    let answer = '';
    try {
      await streamChat(history.map(({ role, content }) => ({ role, content })), {
        signal: controller.signal,
        onDelta: (delta) => {
          answer += delta;
          updateChat(chatId, (chat) => ({
            ...chat,
            messages: chat.messages.map((message) => message.id === assistantId ? { ...message, content: answer } : message),
          }));
        },
      });
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) => message.id === assistantId ? { ...message, streaming: false } : message),
      }));
    } catch (error) {
      const wasStopped = controller.signal.aborted;
      if (!wasStopped) {
        const fallback = error?.message || 'Something went wrong. Please try again.';
        showToast(fallback);
        if (!answer) answer = `**A little hiccup.** ${fallback}`;
        else answer += '\n\n_The connection was interrupted. You can try regenerating this response._';
      }
      updateChat(chatId, (chat) => ({
        ...chat,
        messages: chat.messages.map((message) => message.id === assistantId ? { ...message, content: answer, streaming: false, stopped: wasStopped, error: !wasStopped } : message),
      }));
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreamingChatId((current) => current === chatId ? null : current);
    }
  }, [showToast, updateChat]);

  const sendMessage = useCallback((rawText) => {
    const text = rawText.trim();
    if (!text || anyStreaming) return;

    let chat = chats.find((item) => item.id === activeId);
    if (!chat) {
      chat = createChat();
      setChats((current) => [chat, ...current]);
      setActiveId(chat.id);
    }

    const userMessage = { id: makeId(), role: 'user', content: text, createdAt: Date.now() };
    const messages = [...(chat.messages || []), userMessage];
    const title = chat.messages.length === 0 ? titleFromMessage(text) : chat.title;

    setChats((current) => {
      const exists = current.some((item) => item.id === chat.id);
      const next = current.map((item) => item.id === chat.id ? { ...item, title, messages, updatedAt: Date.now() } : item);
      return exists ? next : [{ ...chat, title, messages, updatedAt: Date.now() }, ...next];
    });
    setInput('');
    void startStream(chat.id, messages);
  }, [activeId, anyStreaming, chats, startStream]);

  const handleNewChat = () => {
    if (anyStreaming) abortRef.current?.abort();
    const chat = createChat();
    setChats((current) => [chat, ...current]);
    setActiveId(chat.id);
    setInput('');
    setMobileOpen(false);
  };

  const handleRename = (chatId, title) => {
    updateChat(chatId, (chat) => ({ ...chat, title }));
  };

  const handleDelete = (chatId) => {
    const chat = chats.find((item) => item.id === chatId);
    if (!window.confirm(`Delete “${chat?.title || 'this chat'}”? This cannot be undone.`)) return;
    if (streamingChatId === chatId) abortRef.current?.abort();
    setChats((current) => current.filter((item) => item.id !== chatId));
    if (activeId === chatId) setActiveId(null);
  };

  const handleRegenerate = () => {
    if (!activeChat || anyStreaming) return;
    const messages = [...activeChat.messages];
    const lastAssistantIndex = messages.map((message) => message.role).lastIndexOf('assistant');
    if (lastAssistantIndex < 0) return;
    const previousUser = messages.slice(0, lastAssistantIndex).filter((message) => message.role === 'user').at(-1);
    if (!previousUser) return;
    const history = messages.slice(0, lastAssistantIndex);
    updateChat(activeChat.id, (chat) => ({ ...chat, messages: history }));
    void startStream(activeChat.id, history);
  };

  const handleStop = () => abortRef.current?.abort();
  const handleSuggestion = (prompt) => sendMessage(prompt);

  useEffect(() => {
    const onShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        handleNewChat();
      }
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [anyStreaming]);

  return (
    <div className="app-shell">
      <Sidebar
        chats={chats}
        activeId={activeId}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggleCollapse={() => setCollapsed((value) => !value)}
        onCloseMobile={() => setMobileOpen(false)}
        onNewChat={handleNewChat}
        onSelectChat={setActiveId}
        onRenameChat={handleRename}
        onDeleteChat={handleDelete}
      />

      <main className={`main-panel ${collapsed ? 'sidebar-collapsed' : ''}`}>
        <Header
          onOpenSidebar={() => { setCollapsed(false); setMobileOpen(true); }}
          theme={theme}
          onToggleTheme={() => setTheme((value) => value === 'dark' ? 'light' : 'dark')}
          configured={configured}
          chatTitle={activeChat?.title}
        />

        <section className={`chat-stage ${activeChat?.messages?.length ? 'has-messages' : 'is-empty'}`}>
          {activeChat?.messages?.length ? (
            <div className="message-list">
              {activeChat.messages.map((message, index) => (
                <Message
                  key={message.id}
                  message={message}
                  isLastAssistant={message.role === 'assistant' && index === activeChat.messages.length - 1 && !anyStreaming}
                  onRegenerate={handleRegenerate}
                />
              ))}
              <div ref={scrollRef} className="scroll-anchor" />
            </div>
          ) : (
            <EmptyState onSuggestion={handleSuggestion} />
          )}
        </section>

        <div className="composer-dock">
          {anyStreaming && !isStreaming && <div className="other-stream-notice">Another chat is still generating. Stop it there or wait for it to finish.</div>}
          <Composer
            value={input}
            onChange={setInput}
            onSend={() => sendMessage(input)}
            onStop={handleStop}
            isStreaming={isStreaming}
            disabled={anyStreaming && !isStreaming}
          />
        </div>
      </main>

      {toast && (
        <div className={`toast toast-${toast.type}`} role="status">
          <AlertCircle size={17} />
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={15} /></button>
        </div>
      )}
    </div>
  );
}
