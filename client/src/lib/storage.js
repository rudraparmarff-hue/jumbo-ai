const CHATS_KEY = 'jumbo-ai:chats:v1';
const ACTIVE_KEY = 'jumbo-ai:active-chat:v1';
const THEME_KEY = 'jumbo-ai:theme:v1';

export function readChats() {
  try {
    const value = JSON.parse(localStorage.getItem(CHATS_KEY) || '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function writeChats(chats) {
  try {
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
  } catch (error) {
    console.warn('Could not save Jumbo AI chats:', error);
  }
}

export function readActiveChatId() {
  try { return localStorage.getItem(ACTIVE_KEY); } catch { return null; }
}

export function writeActiveChatId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch { /* Storage may be unavailable in private browsing. */ }
}

export function readTheme() {
  try { return localStorage.getItem(THEME_KEY) || 'dark'; } catch { return 'dark'; }
}

export function writeTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* No-op. */ }
}
