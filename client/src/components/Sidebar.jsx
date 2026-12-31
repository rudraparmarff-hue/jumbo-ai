import { useMemo, useState } from 'react';
import {
  Bot, MessageSquare, Plus, Search, PanelLeftClose, Pencil, Trash2,
  X, Sparkles, MoreHorizontal,
} from 'lucide-react';
import { relativeTime } from '../lib/utils.js';

export default function Sidebar({
  chats, activeId, collapsed, mobileOpen, onToggleCollapse, onCloseMobile,
  onNewChat, onSelectChat, onRenameChat, onDeleteChat,
}) {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [menuId, setMenuId] = useState(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return [...chats]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .filter((chat) => !query || chat.title.toLowerCase().includes(query) || chat.messages.some((m) => m.content.toLowerCase().includes(query)));
  }, [chats, search]);

  const startRename = (chat) => {
    setEditingId(chat.id);
    setEditValue(chat.title);
    setMenuId(null);
  };

  const finishRename = (id) => {
    const next = editValue.trim();
    if (next) onRenameChat(id, next);
    setEditingId(null);
  };

  return (
    <>
      {mobileOpen && <button className="drawer-scrim" onClick={onCloseMobile} aria-label="Close menu" />}
      <aside className={`sidebar ${collapsed ? 'is-collapsed' : ''} ${mobileOpen ? 'is-mobile-open' : ''}`}>
        <div className="sidebar-top">
          <button className="brand-lockup" onClick={onNewChat} aria-label="Jumbo AI home">
            <span className="brand-mark"><Bot size={19} strokeWidth={2.4} /></span>
            {!collapsed && <span className="brand-name">jumbo<span>ai</span></span>}
          </button>
          <button className="icon-button sidebar-collapse" onClick={mobileOpen ? onCloseMobile : onToggleCollapse} aria-label={mobileOpen ? 'Close menu' : 'Collapse sidebar'}>
            {mobileOpen ? <X size={18} /> : <PanelLeftClose size={18} />}
          </button>
        </div>

        <button className={`new-chat-button ${collapsed ? 'icon-only' : ''}`} onClick={onNewChat}>
          <Plus size={17} strokeWidth={2.3} />
          {!collapsed && <span>New chat</span>}
          {!collapsed && <kbd>⌘ K</kbd>}
        </button>

        {!collapsed && (
          <div className="history-search">
            <Search size={15} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search chats" aria-label="Search chats" />
            {search && <button onClick={() => setSearch('')} aria-label="Clear search"><X size={13} /></button>}
          </div>
        )}

        <div className="history-area">
          {!collapsed && <div className="sidebar-label">YOUR CHATS</div>}
          {filtered.length === 0 ? (
            !collapsed && <div className="no-chats">{search ? 'No matching chats.' : 'Your conversations will show up here.'}</div>
          ) : (
            <div className="chat-list">
              {filtered.map((chat) => (
                <div key={chat.id} className={`chat-list-row ${activeId === chat.id ? 'active' : ''}`}>
                  <button className="chat-select" onClick={() => { onSelectChat(chat.id); onCloseMobile(); }} title={collapsed ? chat.title : undefined}>
                    <MessageSquare size={15} />
                    {!collapsed && (
                      <span className="chat-row-copy">
                        {editingId === chat.id ? (
                          <input
                            autoFocus
                            value={editValue}
                            onChange={(event) => setEditValue(event.target.value)}
                            onBlur={() => finishRename(chat.id)}
                            onKeyDown={(event) => {
                              if (event.key === 'Enter') finishRename(chat.id);
                              if (event.key === 'Escape') setEditingId(null);
                            }}
                            onClick={(event) => event.stopPropagation()}
                            aria-label="Rename chat"
                          />
                        ) : <span className="chat-title">{chat.title}</span>}
                        <span className="chat-time">{relativeTime(chat.updatedAt)}</span>
                      </span>
                    )}
                  </button>
                  {!collapsed && editingId !== chat.id && (
                    <div className="chat-actions-wrap">
                      <button className="chat-more" onClick={() => setMenuId(menuId === chat.id ? null : chat.id)} aria-label="Chat actions">
                        <MoreHorizontal size={16} />
                      </button>
                      {menuId === chat.id && (
                        <div className="chat-menu">
                          <button onClick={() => startRename(chat)}><Pencil size={14} /> Rename</button>
                          <button className="danger-action" onClick={() => { setMenuId(null); onDeleteChat(chat.id); }}><Trash2 size={14} /> Delete</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-plan-icon"><Sparkles size={15} /></div>
          {!collapsed && <div className="sidebar-footer-copy"><strong>Jumbo AI</strong><span>Your thinking companion</span></div>}
          {!collapsed && <span className="version-pill">BETA</span>}
        </div>
      </aside>
    </>
  );
}
