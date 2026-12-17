/**
 * betterDiscordia — bd/selectors.js
 * Every guess about Discord's DOM lives here, so a Discord update means editing one file.
 * Discord hashes its class names (timestamp_a1b2c3), so we match on the stable prefix with [class*="…"].
 * The settings panel's Pineal Scan shows how many of each it can find right now.
 */
export const SEL = Object.freeze({
  appMount: '#app-mount',
  messageItem: 'li[id^="chat-messages-"]',
  messageContent: '[id^="message-content-"]',
  messageTime: 'time[datetime]',
  divider: '[role="separator"][class*="divider"]',
  dividerContent: '[class*="content"]',
  markdownTimestamp: 'span[class*="timestamp"]',
  numberBadge: '[class*="numberBadge"]',
  typing: '[class*="typing_"], [class*="typingDots"], [class*="typing-"]',
  embed: 'article[class*="embed"]',
  // Profiles: the popout and the full profile. Discord gives these two plain, unhashed class names
  // (user-profile-popout, user-profile-modal-v2) for themes to hold on to; the hashed names after
  // them are the ones it used before, and match nothing now.
  popout: '[class*="user-profile-popout"], [class*="user-profile-modal"], [class*="userPopoutOuter"], [class*="userProfileOuter"], [class*="userPopout_"], [class*="biteSize"]',
  homeButton: '[data-list-item-id="guildsnav___home"]',
  spinner: '[class*="spinner_"]',
  panels: 'section[class*="panels"]',
  chatButtons: 'form [class*="buttons_"]',
  memberItem: '[class*="member_"]',
  dialog: '[role="dialog"]',
});

/**
 * Where the Looks put their ornaments (see data/looks.js, which uses these as {tokens}).
 * Colours don't need any of these: they go through Discord's own CSS variables.
 * A selector that matches nothing only costs that one ornament; the Pineal Scan lists them.
 */
export const THEME_SEL = Object.freeze({
  rail: 'nav[class*="guilds"]',
  sidebar: 'div[class^="sidebar_"], div[class*=" sidebar_"]',
  sidebarHeader: 'div[class*="sidebar_"] header',
  chat: 'main[class*="chatContent"]',
  chatWrapper: 'main[class*="chatContent"] [class*="messagesWrapper"]',
  chatScroller: 'main[class*="chatContent"] [class*="scroller"]',
  chatTitle: 'section[class*="title_"]',
  messageList: 'ol[data-list-id="chat-messages"]',
  messageRow: 'li[id^="chat-messages-"]',
  textArea: 'div[class*="channelTextArea_"]',
  channelItem: 'li[class*="containerDefault"]',
  channelName: '[class*="name_"]',
  menu: '[role="menu"]',
  dialog: '[role="dialog"]',
});

/** Parse "chat-messages-<channelId>-<messageId>". */
export function idsFromMessageItem(li) {
  const m = /^chat-messages-(\d+)-(\d+)$/.exec(li?.id ?? '');
  return m ? { channelId: m[1], messageId: m[2] } : null;
}

/** Parse "message-content-<messageId>". */
export function idFromContent(el) {
  const m = /^message-content-(\d+)$/.exec(el?.id ?? '');
  return m ? m[1] : null;
}

/** Current guild and channel from the URL: /channels/<guild|@me>/<channel>. */
export function currentLocation(loc = globalThis.location) {
  const m = /^\/channels\/(@me|\d+)\/?(\d+)?/.exec(loc?.pathname ?? '');
  return m ? { guildId: m[1] === '@me' ? null : m[1], channelId: m[2] ?? null } : { guildId: null, channelId: null };
}
