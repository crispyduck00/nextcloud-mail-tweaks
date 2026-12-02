// SPDX-License-Identifier: AGPL-3.0-or-later

(() => {
  'use strict';

  const accountMarker = 'data-mail-appearance-account';
  const accountAccent = '--mail-appearance-account-accent';
  const positionedMarker = 'data-mail-appearance-positioned';
  const maximizedClass = 'floating-composer--maximized';
  const geometryKeys = ['left', 'top', 'width', 'height'];
  let openingListReply = false;

  // Vue 2 associates each rendered root element with its component instance.
  function getComponent(element, name) {
    for (let component = element?.__vue__; component && component.$el === element; component = component.$parent) {
      if (component.$options?.name === name) return component;
    }
    return null;
  }

  function addressKey(value) {
    return typeof value === 'string' ? value.trim().toLowerCase() : '';
  }

  function setAccountColor(element, color) {
    if (color) {
      element.toggleAttribute(accountMarker, true);
      element.style.setProperty(accountAccent, color);
    } else if (element.hasAttribute(accountMarker)) {
      element.removeAttribute(accountMarker);
      element.style.removeProperty(accountAccent);
    }
  }

  function colorFolders(mail, findColor) {
    for (const caption of mail.querySelectorAll('.mail-navigation .app-navigation-caption')) {
      const label = caption.querySelector('.app-navigation-caption__name')?.textContent;
      setAccountColor(caption, findColor(label));
    }
    for (const folder of mail.querySelectorAll('.mail-navigation .app-navigation-entry-wrapper')) {
      const owner = getComponent(folder, 'NavigationMailbox')
        ?? getComponent(folder, 'NavigationAccountExpandCollapse');
      const color = owner?.account?.isUnified ? undefined : findColor(owner?.account?.emailAddress);
      setAccountColor(folder, color);
    }
  }

  function canReply(envelope) {
    return envelope?.withReply !== false
      && envelope?.data?.databaseId != null
      && !envelope.data.flags?.draft
      && typeof envelope.mainStore?.startComposerSession === 'function';
  }

  function addListReplyButtons(row, envelope, labels) {
    const toolbar = row.querySelector(':scope > .list-item > .list-item__hoverable');
    const menu = toolbar?.querySelector(':scope > .list-item__actions');
    if (!menu) return;

    const existing = toolbar.querySelector('.mail-appearance-list-reply-actions');
    if (!canReply(envelope)) {
      existing?.remove();
      return;
    }
    if (existing) return;

    const actions = document.createElement('span');
    actions.className = 'mail-appearance-list-reply-actions';
    for (const [mode, label] of Object.entries(labels)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'mail-appearance-list-reply-button';
      if (mode === 'replyAll') button.classList.add('mail-appearance-list-reply-button--all');
      button.title = label;
      button.setAttribute('aria-label', label);
      button.addEventListener('click', async event => {
        event.stopPropagation();
        const current = getComponent(row, 'Envelope');
        if (openingListReply || !canReply(current)) return;

        openingListReply = true;
        button.disabled = true;
        try {
          await current.mainStore.startComposerSession({ reply: { mode, data: current.data } });
        } catch (error) {
          console.error('Unable to open the Mail reply editor', error);
        } finally {
          openingListReply = false;
          button.disabled = false;
        }
      });
      actions.append(button);
    }
    toolbar.insertBefore(actions, menu);
  }

  function setWindowGeometry(editor, geometry) {
    editor.toggleAttribute(positionedMarker, Boolean(geometry));
    for (const key of geometryKeys) {
      const property = `--mail-appearance-window-${key}`;
      if (geometry) {
        editor.style.setProperty(property, `${Math.round(geometry[key])}px`);
      } else {
        editor.style.removeProperty(property);
      }
    }
  }

  function adjustGeometry(rect, dx, dy, resize) {
    const gap = 8;
    const left = gap;
    const top = Math.max(0, document.getElementById('header')?.getBoundingClientRect().bottom ?? 0) + gap;
    const right = Math.max(left, document.documentElement.clientWidth - gap);
    const bottom = Math.max(top, document.documentElement.clientHeight - gap);
    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    if (resize) {
      const minWidth = Math.min(440, right - left);
      const minHeight = Math.min(320, bottom - top);
      const fixedRight = clamp(rect.right, left + minWidth, right);
      const fixedBottom = clamp(rect.bottom, top + minHeight, bottom);
      const nextLeft = clamp(rect.left + dx, left, fixedRight - minWidth);
      const nextTop = clamp(rect.top + dy, top, fixedBottom - minHeight);
      return { left: nextLeft, top: nextTop, width: fixedRight - nextLeft, height: fixedBottom - nextTop };
    }

    const width = Math.min(rect.width, right - left);
    const height = Math.min(rect.height, bottom - top);
    return {
      left: clamp(rect.left + dx, left, right - width),
      top: clamp(rect.top + dy, top, bottom - height),
      width,
      height,
    };
  }

  function addWindowControls(editor, composer, windowGeometry) {
    const header = editor.querySelector('.floating-composer__header');
    if (!header || editor.hasAttribute('data-mail-appearance-adjustable')) return;

    editor.toggleAttribute('data-mail-appearance-adjustable', true);
    const desktop = window.matchMedia('(min-width: 1000px)');
    const canAdjust = () => desktop.matches && !editor.classList.contains(maximizedClass);
    const handle = document.createElement('button');
    handle.type = 'button';
    handle.className = 'mail-appearance-resize-handle';
    handle.title = document.documentElement.lang.toLowerCase().startsWith('de')
      ? 'Fenstergröße ändern (Pfeiltasten)'
      : 'Resize window (arrow keys)';
    handle.setAttribute('aria-label', handle.title);
    editor.insertBefore(handle, header);
    setWindowGeometry(editor, windowGeometry.get(composer));

    function saveGeometry(geometry) {
      setWindowGeometry(editor, geometry);
      if (geometry) windowGeometry.set(composer, geometry);
      else windowGeometry.delete(composer);
    }

    function bindDrag(target, resize) {
      let drag;
      target.addEventListener('pointerdown', event => {
        if (drag || !canAdjust() || !event.isPrimary || event.button !== 0
          || (!resize && event.target.closest('.floating-composer__actions'))) return;

        event.preventDefault();
        drag = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          rect: editor.getBoundingClientRect(),
        };
        target.setPointerCapture(event.pointerId);
      });
      target.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId || !canAdjust()) return;
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (dx === 0 && dy === 0 && !drag.moved) return;
        drag.moved = true;
        saveGeometry(adjustGeometry(drag.rect, dx, dy, resize));
      });
      for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        target.addEventListener(eventName, event => {
          if (drag?.id === event.pointerId) drag = undefined;
        });
      }
    }

    bindDrag(header, false);
    bindDrag(handle, true);
    header.addEventListener('dblclick', event => {
      if (canAdjust() && !event.target.closest('.floating-composer__actions')) saveGeometry(null);
    });

    const steps = new Map([
      ['ArrowLeft', [-24, 0]], ['ArrowRight', [24, 0]],
      ['ArrowUp', [0, -24]], ['ArrowDown', [0, 24]],
    ]);
    handle.addEventListener('keydown', event => {
      const step = steps.get(event.key);
      if (!step || !canAdjust()) return;
      event.preventDefault();
      event.stopPropagation();
      saveGeometry(adjustGeometry(editor.getBoundingClientRect(), ...step, true));
    });
  }

  function bindReplyAliases(store, aliasesByAccount) {
    const originals = new WeakMap();
    store.$onAction(({ name, args }) => {
      const payload = args[0];
      if (name === 'startComposerSession' && payload?.reply?.mode === 'replyAll') {
        const { reply } = payload;
        const envelope = reply.data;
        const account = envelope && store.getAccount?.(envelope.accountId);
        const accountAddress = addressKey(account?.emailAddress);
        const aliases = aliasesByAccount.get(accountAddress);
        if (!aliases?.size) return;

        const sentFromAccount = envelope.from?.some(recipient => {
          const address = addressKey(recipient?.email);
          return address === accountAddress || aliases.has(address);
        });
        if (sentFromAccount) return;

        const receivingAliases = new Set([...(envelope.to ?? []), ...(envelope.cc ?? [])]
          .map(recipient => addressKey(recipient?.email)).filter(address => aliases.has(address)));
        if (receivingAliases.size === 0) return;

        // Each reply-all call gets its own envelope reference until Mail builds the draft.
        const copy = { ...envelope };
        originals.set(copy, { envelope, aliases: receivingAliases });
        args[0] = { ...payload, reply: { ...reply, data: copy } };
        return;
      }

      if (name !== 'startComposerSessionMutation') return;
      const data = payload?.data;
      const source = originals.get(data?.replyTo);
      if (!source) return;
      originals.delete(data.replyTo);

      const { envelope, aliases } = source;
      const draft = { ...data, replyTo: envelope };
      const original = store.messages?.[envelope.databaseId];
      if (original && Array.isArray(data.to) && Array.isArray(data.cc)) {
        const replyTargets = new Set([...(envelope.from ?? []), ...(original.replyTo ?? [])]
          .map(recipient => addressKey(recipient?.email)));
        const keepRecipient = recipient => {
          const address = addressKey(recipient?.email);
          return replyTargets.has(address) || !aliases.has(address);
        };
        const to = data.to.filter(keepRecipient);
        if (to.length > 0) {
          draft.to = to;
          draft.cc = data.cc.filter(keepRecipient);
        }
      }

      args[0] = { ...payload, data: draft };
    }, true);
  }

  function keyedMap(entries, convert = value => value) {
    return new Map(Object.entries(entries ?? []).map(([key, value]) => [addressKey(key), convert(value)]));
  }

  function findAccountColor(address, accounts, domains) {
    const key = addressKey(address);
    const at = key.lastIndexOf('@');
    return accounts.get(key) ?? (at > 0 ? domains.get(key.slice(at + 1)) : undefined);
  }

  function start() {
    const settings = window.OCP?.InitialState?.loadState('mailaccountcolors', 'appearance', null);
    if (!settings) return;

    const colors = keyedMap(settings.account_colors);
    const domains = keyedMap(settings.domain_colors);
    const findColor = address => findAccountColor(address, colors, domains);
    const hasColors = colors.size > 0 || domains.size > 0;
    const replyLabels = document.documentElement.lang.toLowerCase().startsWith('de')
      ? { reply: 'Antworten', replyAll: 'Allen antworten' }
      : { reply: 'Reply', replyAll: 'Reply all' };
    const aliasesByAccount = keyedMap(settings.reply_all_aliases, addresses => new Set(addresses.map(addressKey)));
    const initializedReplies = new WeakSet();
    const boundStores = new WeakSet();
    const windowGeometry = new WeakMap();

    const properties = {
      '--mail-appearance-account-tint': `${settings.account_tint_percent}%`,
      '--mail-appearance-sidebar-tint': `${settings.sidebar_tint_percent}%`,
      '--mail-appearance-unread-tint': `${settings.unread_tint_percent}%`,
      '--mail-appearance-new-width': `${settings.new_message_width}px`,
      '--mail-appearance-new-height': `${settings.new_message_min_height}px`,
      '--mail-appearance-reply-width': `${settings.reply_width}px`,
      '--mail-appearance-reply-height': `${settings.reply_min_height}px`,
      '--mail-appearance-contact-width': `${settings.contact_pane_width}px`,
    };

    let activeRoot;
    function updateAppearance() {
      const mail = document.querySelector('.mail-content');
      if (!mail) return;

      if (mail !== activeRoot) {
        mail.toggleAttribute('data-mail-appearance-unread', settings.highlight_unread);
        mail.toggleAttribute('data-mail-appearance-resize', settings.resize_editor);
        for (const [property, value] of Object.entries(properties)) {
          mail.style.setProperty(property, value);
        }
        activeRoot = mail;
      }

      if (hasColors || settings.reply_buttons_in_list) {
        for (const row of mail.querySelectorAll('.envelope[data-envelope-id]')) {
          const envelope = getComponent(row, 'Envelope');
          if (hasColors) {
            const color = envelope && (settings.color_individual_mailboxes || envelope.mailbox?.isUnified)
              ? findColor(envelope.account?.emailAddress)
              : undefined;
            setAccountColor(row, color);
          }
          if (settings.reply_buttons_in_list) addListReplyButtons(row, envelope, replyLabels);
        }
      }
      if (hasColors && settings.color_sidebar) colorFolders(mail, findColor);

      if (aliasesByAccount.size > 0) {
        const navigation = mail.querySelector('.mail-navigation');
        const store = getComponent(navigation, 'Navigation')?.mainStore ?? getComponent(mail, 'Home')?.mainStore;
        if (typeof store?.$onAction === 'function' && !boundStores.has(store)) {
          bindReplyAliases(store, aliasesByAccount);
          boundStores.add(store);
        }
      }

      const editor = mail.querySelector('.floating-composer');
      if (editor && (settings.resize_editor || settings.collapse_contact_pane_on_reply || settings.adjustable_editor)) {
        const composer = getComponent(editor, 'NewMessageModal');
        const data = composer?.composerData;
        const isReply = Boolean(data?.replyTo || data?.inReplyToMessageId);
        editor.toggleAttribute('data-mail-appearance-reply', isReply);
        if (isReply && settings.collapse_contact_pane_on_reply && !initializedReplies.has(composer)) {
          initializedReplies.add(composer);
          composer.recipientPaneOpen = false;
        }
        if (composer && settings.adjustable_editor) addWindowControls(editor, composer, windowGeometry);
      }
    }

    let updatePending = false;
    function scheduleUpdate() {
      if (updatePending) return;
      updatePending = true;

      requestAnimationFrame(() => {
        updatePending = false;
        updateAppearance();
      });
    }

    const observer = new MutationObserver(scheduleUpdate);
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: settings.resize_editor,
      attributeFilter: ['data-envelope-id'],
    });

    window.navigation?.addEventListener('navigatesuccess', scheduleUpdate);
    scheduleUpdate();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
