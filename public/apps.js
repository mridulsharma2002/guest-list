// The apps people can put on (or keep off) the guest list.
// Shared by the pages and the Worker, so a vote can only name an app from this list.
export const APPS = [
  { id: 'phone',      name: 'Phone',        icon: '📞', group: 'basics', default: true },
  { id: 'messages',   name: 'Texts',        icon: '💬', group: 'basics', default: true },
  { id: 'maps',       name: 'Maps',         icon: '🗺️', group: 'basics', default: true },
  { id: 'clock',      name: 'Clock',        icon: '⏰', group: 'basics', default: true },
  { id: 'calculator', name: 'Calculator',   icon: '🧮', group: 'tools' },
  { id: 'camera',     name: 'Camera',       icon: '📷', group: 'tools' },
  { id: 'calendar',   name: 'Calendar',     icon: '📅', group: 'tools' },
  { id: 'notes',      name: 'Notes',        icon: '📝', group: 'tools' },
  { id: 'transit',    name: 'Bus pass',     icon: '🚌', group: 'tools' },
  { id: 'weather',    name: 'Weather',      icon: '🌦️', group: 'tools' },
  { id: 'music',      name: 'Music',        icon: '🎧', group: 'fun' },
  { id: 'browser',    name: 'Web browser',  icon: '🌐', group: 'fun' },
  { id: 'youtube',    name: 'YouTube',      icon: '▶️', group: 'fun' },
  { id: 'tiktok',     name: 'TikTok',       icon: '🎵', group: 'fun' },
  { id: 'instagram',  name: 'Instagram',    icon: '📸', group: 'fun' },
  { id: 'snapchat',   name: 'Snapchat',     icon: '👻', group: 'fun' },
  { id: 'games',      name: 'Games',        icon: '🎮', group: 'fun' },
  { id: 'ai',         name: 'Study Buddy AI', icon: '🤖', group: 'tools' },
];

export const APP_IDS = new Set(APPS.map(a => a.id));
export const ROLES = [
  { id: 'student', name: 'Student' },
  { id: 'parent',  name: 'Parent' },
  { id: 'teacher', name: 'Teacher' },
];
export const ROLE_IDS = new Set(ROLES.map(r => r.id));
export const appById = id => APPS.find(a => a.id === id);
