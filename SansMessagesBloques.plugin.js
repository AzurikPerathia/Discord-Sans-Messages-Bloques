/**
 * @name Sans messages bloqués
 * @author OpenAI
 * @version 1.2.0
 * @description Masque les messages bloqués, leurs aperçus et les comptes bloqués dans les listes de Discord.
 */

const STYLE_ID = "perathia-sans-messages-bloques";
const FILTER_CSS = "[data-list-id=\"chat-messages\"] :is(\n  [data-perathia-message-bloque],\n  .blockedSystemMessage,\n  [class^=\"blockedSystemMessage_\"],\n  [class*=\" blockedSystemMessage_\"],\n  [class^=\"blockedSystemMessage-\"],\n  [class*=\" blockedSystemMessage-\"],\n  [id^=\"message-reply-context-\"][data-perathia-apercu-bloque]\n) {\n  display: none !important;\n}\n[data-perathia-compte-bloque] { display: none !important; }";

function startBlockedMessageFilter() {
  const chatList = '[data-list-id="chat-messages"]';
  const chatItem = 'li, [role="listitem"]';
  const messageBody = '[id^="message-content-"]';
  const replyContext = '[id^="message-reply-context-"]';
  const hiddenAttribute = "data-perathia-message-bloque";
  const hiddenReplyAttribute = "data-perathia-apercu-bloque";
  const blockedHeader = [
    ".blockedSystemMessage",
    '[class^="blockedSystemMessage_"]',
    '[class*=" blockedSystemMessage_"]',
    '[class^="blockedSystemMessage-"]',
    '[class*=" blockedSystemMessage-"]'
  ].join(", ");
  const blockedNotice = [
    blockedHeader,
    ".blockedAction",
    '[class^="blockedAction_"]',
    '[class*=" blockedAction_"]',
    '[class^="blockedAction-"]',
    '[class*=" blockedAction-"]'
  ].join(", ");
  const noticeText = /^(?:(?:\d+|un) messages? bloqu[ée]s?(?:\s*[-–—:·]?\s*(?:afficher|montrer|masquer)(?: (?:le message|les messages|tout))?)?|\d+ blocked messages?(?:\s*[-–—:·]?\s*(?:show|hide)(?: messages?)?)?)$/iu;
  const actionText = /^(?:(?:afficher|montrer|masquer)(?: (?:le message|les messages|tout))?|(?:show|hide)(?: messages?)?)$/iu;
  const actionControl = 'button, [role="button"], a[href], [tabindex="0"]';
  const replyPlaceholder = [
    ".repliedTextPlaceholder",
    '[class^="repliedTextPlaceholder_"]',
    '[class*=" repliedTextPlaceholder_"]',
    '[class^="repliedTextPlaceholder-"]',
    '[class*=" repliedTextPlaceholder-"]'
  ].join(", ");
  const blockedReplyText = /^(?:message bloqu[ée]|blocked message)$/iu;

  function normalize(value) {
    return value.replace(/\s+/gu, " ").trim();
  }

  function isBlockedRow(row) {
    // Ordinary messages may include a blocked reply preview or quote this exact notice.
    if (row.closest(messageBody)) return false;
    if (row.querySelector(messageBody)) {
      // An expanded group can contain message bodies below its dedicated group header.
      return !row.matches('[id^="chat-messages-"]')
        && row.firstElementChild?.matches(blockedHeader) === true
        && !row.querySelector(`:scope > :is(${chatItem}, [id^="chat-messages-"])`);
    }
    if (row.matches(blockedNotice) || row.querySelector(blockedNotice)) return true;

    // The fallback requires both a complete count label and a reveal action.
    if (!noticeText.test(normalize(row.textContent))) return false;
    return row.matches(actionControl) || Array.from(row.querySelectorAll(actionControl))
      .some(action => actionText.test(normalize(action.getAttribute("aria-label") || action.textContent)));
  }

  function isBlockedReply(preview) {
    for (const element of preview.querySelectorAll(`${replyPlaceholder}, ${actionControl}`)) {
      const label = normalize(element.getAttribute("aria-label") || element.textContent);
      if (!blockedReplyText.test(label)) continue;

      // Discord styles its reply placeholder in italics. An ordinary reply can quote the same words.
      if (element.matches(replyPlaceholder) || getComputedStyle(element).fontStyle === "italic") return true;
    }
    return false;
  }

  function collectRow(element, rows) {
    const list = element.closest(chatList);
    if (!list || list === element) return false;

    // Use the outermost list item so lists written inside a message stay part of that message.
    let row = element;
    let item;
    while (true) {
      if (row.matches(chatItem)) item = row;
      if (row.parentElement === list) break;
      row = row.parentElement;
    }
    rows.add(item ?? row);
    return true;
  }

  function collectList(list, rows) {
    for (const row of list.children) rows.add(row);
    for (const item of list.querySelectorAll(chatItem)) {
      collectRow(item, rows);
    }
  }

  function updateRows(rows) {
    for (const row of rows) {
      if (row.isConnected && row.closest(chatList)) {
        row.toggleAttribute(hiddenAttribute, isBlockedRow(row));
        for (const preview of row.querySelectorAll(replyContext)) {
          preview.toggleAttribute(hiddenReplyAttribute, isBlockedReply(preview));
        }
      }
    }
  }

  const initialRows = new Set();
  for (const list of document.querySelectorAll(chatList)) collectList(list, initialRows);
  updateRows(initialRows);

  const observer = new MutationObserver(records => {
    const rows = new Set();
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (target) collectRow(target, rows);
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue;
        if (collectRow(node, rows)) {
          for (const item of node.querySelectorAll(chatItem)) collectRow(item, rows);
          continue;
        }
        if (node.matches(chatList)) collectList(node, rows);
        for (const list of node.querySelectorAll(chatList)) collectList(list, rows);
      }
    }
    updateRows(rows);
  });
  observer.observe(document, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["aria-label", "class", "id"]
  });

  return () => {
    observer.disconnect();
    for (const attribute of [hiddenAttribute, hiddenReplyAttribute]) {
      for (const element of document.querySelectorAll(`[${attribute}]`)) {
        element.removeAttribute(attribute);
      }
    }
  };
}

function startBlockedIdentityFilter(api) {
  const relationshipStore = api.Webpack?.getStore?.("RelationshipStore");
  if (typeof relationshipStore?.isBlocked !== "function") return () => {};

  const hiddenAttribute = "data-perathia-compte-bloque";
  const className = name => [".", "_", "-"].map(separator => separator === "."
    ? "." + name
    : '[class^="' + name + separator + '"], [class*=" ' + name + separator + '"]'
  ).join(", ");
  const memberList = ':is([data-list-id^="members"], ' + className("membersWrap") + ')';
  const channelControl = ':is([data-list-item-id^="channels___"], [data-list-item-id^="channels-"], [role="button"], button)[aria-label]';
  const voiceRow = ':is(' + className("voiceUser") + ')';
  const voiceChannel = ':is(li, [role="listitem"], ' + className("containerDefault") + ')';
  const callPanel = ':is(' + className("callContainer") + ', ' + className("callParticipants") + ')';
  const voiceTile = callPanel + ' :is([data-participant-id], ' + className("tile") + ')';
  const identityRows = [
    '[data-list-item-id^="members-"]',
    '[data-list-item-id^="members___"]',
    memberList + ' :is(' + className("member") + ', ' + className("memberItem") + ')',
    voiceRow,
    voiceTile,
    '[data-list-id="chat-messages"] :is(' + className("mention") + ')',
    '[data-list-id^="autocomplete"] [role="option"]'
  ].join(", ");
  const avatarId = /\/(?:avatars\/|guilds\/\d+\/users\/)(\d{16,22})\//u;
  const snowflake = /^\d{16,22}$/u;
  const labeled = new Map();
  let hidden = new Set();
  let frame = 0;

  function userId(value) {
    return typeof value === "string" && snowflake.test(value) ? value : null;
  }

  function identify(element) {
    const memberKey = element.getAttribute("data-list-item-id");
    const id = userId(element.getAttribute("data-user-id"))
      || userId(element.getAttribute("data-participant-id"))
      || (memberKey?.startsWith("members") && userId(memberKey.split("___").at(-1)));
    if (id) return id;

    let fiber = api.ReactUtils?.getInternalInstance?.(element);
    for (let depth = 0; fiber && depth < 6; depth++, fiber = fiber.return) {
      const props = fiber.memoizedProps;
      const identity = userId(props?.user?.id) || userId(props?.userId)
        || userId(props?.participant?.userId) || userId(props?.member?.userId)
        || userId(props?.member?.user?.id) || userId(props?.voiceState?.userId);
      if (identity) return identity;
    }

    const avatarIds = new Set();
    for (const avatar of [element, ...element.querySelectorAll('img[src], [style*="/avatars/"]')]) {
      const match = (avatar.getAttribute("src") || avatar.getAttribute("style") || "").match(avatarId);
      if (match) avatarIds.add(match[1]);
    }
    return avatarIds.size === 1 ? avatarIds.values().next().value : null;
  }

  function collectVoiceNames(element, targets) {
    const channel = element.parentElement?.closest(voiceChannel);
    const control = channel?.querySelector(channelControl);
    if (!control || element.contains(control)) return;

    const nameSelector = ':is(' + className("username") + ', ' + className("name") + ')';
    const name = element.querySelector(nameSelector)?.textContent.trim()
      || element.querySelector("[role=button][aria-label], button[aria-label]")?.getAttribute("aria-label")?.trim()
      || element.textContent.trim();
    if (!name) return;

    const names = targets.get(control) || new Set();
    names.add(name);
    targets.set(control, names);
  }

  function updateVoiceLabels(targets) {
    for (const [element, previous] of labeled) {
      if (targets.has(element)) continue;
      if (element.getAttribute("aria-label") === previous.masked) {
        element.setAttribute("aria-label", previous.original);
      }
      labeled.delete(element);
    }
    for (const [element, names] of targets) {
      const current = element.getAttribute("aria-label");
      const previous = labeled.get(element);
      const original = current === previous?.masked ? previous.original : current;
      if (!original) continue;
      // Discord separates the audible voice roster from the channel name with commas.
      const fields = original.split(", ");
      const masked = fields.filter((field, index) => index === 0 || !names.has(field)).join(", ");
      if (masked !== original) labeled.set(element, {original, masked});
      else labeled.delete(element);
      if (masked !== current) element.setAttribute("aria-label", masked);
    }
  }

  function refresh() {
    frame = 0;
    const matched = new Set();
    const voiceNames = new Map();
    for (const element of document.querySelectorAll(identityRows)) {
      const id = identify(element);
      if (id && relationshipStore.isBlocked(id)) {
        matched.add(element);
        if (element.matches(voiceRow)) collectVoiceNames(element, voiceNames);
      }
    }
    for (const element of hidden) {
      if (!matched.has(element)) element.removeAttribute(hiddenAttribute);
    }
    for (const element of matched) element.toggleAttribute(hiddenAttribute, true);
    hidden = matched;
    updateVoiceLabels(voiceNames);
  }

  function queueRefresh() {
    if (!frame) frame = requestAnimationFrame(refresh);
  }

  const observer = new MutationObserver(queueRefresh);
  observer.observe(document, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["aria-label", "class", "data-user-id", "data-participant-id", "data-list-item-id", "src"]
  });
  relationshipStore.addChangeListener?.(queueRefresh);
  refresh();

  return () => {
    observer.disconnect();
    relationshipStore.removeChangeListener?.(queueRefresh);
    if (frame) cancelAnimationFrame(frame);
    for (const element of hidden) element.removeAttribute(hiddenAttribute);
    updateVoiceLabels(new Map());
  };
}

module.exports = class SansMessagesBloques {
  start() {
    if (this.stopFilter) return;
    BdApi.DOM.addStyle(STYLE_ID, FILTER_CSS);
    this.stopFilter = startBlockedMessageFilter();
    this.stopIdentities = startBlockedIdentityFilter(BdApi);
  }

  stop() {
    this.stopIdentities?.();
    this.stopIdentities = undefined;
    this.stopFilter?.();
    this.stopFilter = undefined;
    BdApi.DOM.removeStyle(STYLE_ID);
  }
};
