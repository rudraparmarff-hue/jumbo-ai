import { Menu, Moon, Sun, Sparkles } from 'lucide-react';

export default function Header({ onOpenSidebar, theme, onToggleTheme, configured, chatTitle }) {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-button mobile-menu-button" onClick={onOpenSidebar} aria-label="Open menu"><Menu size={19} /></button>
        <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{chatTitle || 'New conversation'}</strong></div>
      </div>
      <div className="topbar-right">
        <div className="model-chip"><span className="status-dot" /><span>Jumbo Intelligence</span><Sparkles size={13} /></div>
        <button className="icon-button theme-toggle" onClick={onToggleTheme} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
      {!configured && <div className="config-banner"><span className="config-dot" />Add an API key in the server .env file to enable responses.</div>}
    </header>
  );
}
