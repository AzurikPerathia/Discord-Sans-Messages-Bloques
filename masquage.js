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

startBlockedMessageFilter();
