// SPDX-License-Identifier: AGPL-3.0-or-later

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../mailaccountcolors/js/mail-appearance.js', import.meta.url), 'utf8')
const accountAddress = 'support@team.example.invalid'
const alias = 'help@team.example.invalid'
const teammate = 'billing@team.example.invalid'
const sender = 'sender@example.invalid'

const recipient = email => ({ email })
const addresses = recipients => Array.from(recipients, entry => entry.email)

function installAsset(aliases, replyTo = []) {
  let actionHook
  const store = {
    messages: { 10: { replyTo: replyTo.map(recipient) } },
    getAccount(id) {
      return { emailAddress: id === 1 ? accountAddress : 'projects@example.invalid' }
    },
    $onAction(callback) {
      actionHook = callback
    },
  }
  const navigation = {}
  navigation.__vue__ = { $el: navigation, $options: { name: 'Navigation' }, mainStore: store }
  const mail = {
    style: { setProperty() {} },
    toggleAttribute() {},
    querySelector(selector) {
      return selector === '.mail-navigation' ? navigation : null
    },
  }

  runInNewContext(script, {
    window: {
      OCP: {
        InitialState: {
          loadState(id, key) {
            assert.equal(id, 'mailaccountcolors')
            assert.equal(key, 'appearance')
            return { reply_all_aliases: aliases }
          },
        },
      },
    },
    document: {
      readyState: 'complete',
      documentElement: { lang: 'en' },
      querySelector: () => mail,
    },
    MutationObserver: class {
      observe() {}
    },
    requestAnimationFrame: callback => callback(),
  })

  return actionHook
}

function envelope({
  accountId = 1,
  from = sender,
  to = [alias],
  cc = [],
} = {}) {
  return {
    databaseId: 10,
    accountId,
    from: [recipient(from)],
    to: to.map(recipient),
    cc: cc.map(recipient),
  }
}

function reply(hook, original, { to, cc = [], mode = 'replyAll' }) {
  const startArgs = [{ reply: { mode, data: original } }]
  hook({ name: 'startComposerSession', args: startArgs })

  const draft = {
    replyTo: startArgs[0].reply.data,
    to: to.map(recipient),
    cc: cc.map(recipient),
  }
  const mutationArgs = [{ data: draft }]
  hook({ name: 'startComposerSessionMutation', args: mutationArgs })
  return mutationArgs[0].data
}

test('empty configuration leaves the reply actions unhooked', () => {
  assert.equal(installAsset([]), undefined)
})

test('reply all removes exact receiving aliases and preserves other addresses', () => {
  const hook = installAsset({
    [accountAddress.toUpperCase()]: [alias, 'sales@team.example.invalid'],
  })
  const original = envelope({ to: [alias.toUpperCase()], cc: [teammate] })
  const draft = reply(hook, original, {
    to: [sender, alias],
    cc: [alias, teammate, 'sales@team.example.invalid'],
  })

  assert.deepEqual(addresses(draft.to), [sender])
  assert.deepEqual(addresses(draft.cc), [teammate, 'sales@team.example.invalid'])
  assert.equal(draft.replyTo, original)
  assert.deepEqual(addresses(original.to), [alias.toUpperCase()])
})

test('reply-all aliases are scoped to the receiving account and incoming replies', () => {
  const hook = installAsset({ [accountAddress]: [alias] })
  const otherAccount = reply(hook, envelope({ accountId: 2 }), { to: [sender, alias] })
  const sentFromAlias = reply(hook, envelope({ from: alias }), { to: [sender, alias] })
  const plainReply = reply(hook, envelope(), { mode: 'reply', to: [sender, alias] })

  for (const draft of [otherAccount, sentFromAlias, plainReply]) {
    assert.deepEqual(addresses(draft.to), [sender, alias])
  }
})

test('reply all respects Reply-To and keeps To populated', () => {
  const mappedAliases = { [accountAddress]: [alias] }
  const explicitReplyTo = reply(installAsset(mappedAliases, [alias]), envelope(), { to: [alias, sender] })
  const onlyRecipient = reply(installAsset(mappedAliases), envelope(), { to: [alias] })

  assert.deepEqual(addresses(explicitReplyTo.to), [alias, sender])
  assert.deepEqual(addresses(onlyRecipient.to), [alias])
})
