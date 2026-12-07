import { afterEach, expect, it, vi } from 'vitest'

import { registerPreviewNav } from '@/app/chat/right-rail/preview-nav'
import { registerPreviewPageReader } from '@/app/chat/right-rail/preview-reader'
import { createClientSessionState } from '@/lib/chat-runtime'
import { $previewTabs } from '@/store/preview'
import { $backgroundPreviewGrants, grantBackgroundPreview, revokeBackgroundPreview } from '@/store/preview-background'
import { setActiveSessionId, setSelectedStoredSessionId } from '@/store/session'
import { publishSessionState, recordSessionEventScope } from '@/store/session-states'

import type { ServerRequestContext } from './server-request-context'
import { handleServerRequest } from './server-requests'

let scopedConnection = 'gateway-a'
const owner = (letter: string) => ({
  connectionId: scopedConnection,
  profile: 'default',
  runtimeId: `rt-${letter}`,
  sessionId: `chat-${letter}`
})
const states = new Map(['a', 'b', 'c'].map(l => [`rt-${l}`, createClientSessionState(`chat-${l}`)]))
const deps = {
  activeSessionIdRef: { current: 'rt-c' },
  sessionStateByRuntimeIdRef: { current: states },
  sessionInterrupted: () => false,
  updateSessionState: vi.fn(),
  upsertToolCall: vi.fn()
} as ServerRequestContext['deps']
const disposers: (() => void)[] = []
function setup(connectionId = 'gateway-a') {
  scopedConnection = connectionId
  $previewTabs.set(
    ['a', 'b', 'c'].map(l => ({
      id: `url:${l}` as const,
      sessionId: `chat-${l}`,
      pinned: false,
      target: { kind: 'url', url: `https://${l}.example`, source: '', label: '' }
    }))
  )
  for (const l of ['a', 'b', 'c']) {
    publishSessionState(`rt-${l}`, states.get(`rt-${l}`)!)
    recordSessionEventScope({ connectionId: scopedConnection, profile: 'default', session_id: `rt-${l}` })
  }
  setActiveSessionId('rt-c')
  setSelectedStoredSessionId('chat-c')
}
function deliver(l: string, method = 'preview.act', params = { action: 'back' }, connectionId = scopedConnection) {
  const respond = vi.fn(),
    decline = vi.fn()
  handleServerRequest(
    {
      id: `request-${l}`,
      method,
      params: { ...params, session_id: `rt-${l}` },
      connectionId,
      profile: 'default',
      respond,
      decline,
      fail: vi.fn()
    },
    deps,
    'rt-c'
  )
  return { respond, decline }
}
afterEach(() => {
  disposers.splice(0).forEach(dispose => dispose())
  for (const grant of $backgroundPreviewGrants.get()) {
    revokeBackgroundPreview(grant.tabId)
  }
  $previewTabs.set([])
  setActiveSessionId(null)
  setSelectedStoredSessionId(null)
})
it.each(['local', 'gateway-a'])('routes two opted-in inactive chats through exact %s connection descriptors without touching the foreground', async connectionId => {
  setup(connectionId)
  const backA = vi.fn(),
    backB = vi.fn(),
    backC = vi.fn()
  for (const [l, back] of [
    ['a', backA],
    ['b', backB],
    ['c', backC]
  ] as const) {
    disposers.push(registerPreviewNav(`url:${l}`, { back, forward: vi.fn(), reload: vi.fn() }))
  }
  expect(deliver('a').decline).toHaveBeenCalled()
  expect(grantBackgroundPreview(owner('a'), 'url:a')).toBe(true)
  expect(grantBackgroundPreview(owner('b'), 'url:b')).toBe(true)
  const a = deliver('a'),
    b = deliver('b')
  await vi.waitFor(() => expect(a.respond).toHaveBeenCalled())
  await vi.waitFor(() => expect(b.respond).toHaveBeenCalled())
  expect(backA).toHaveBeenCalledOnce()
  expect(backB).toHaveBeenCalledOnce()
  expect(backC).not.toHaveBeenCalled()
  expect(deliver('a', 'preview.act', { action: 'back' }, 'other-gateway').decline).toHaveBeenCalled()
})
it('never lets an inactive opted-in chat open a Vault binding', async () => {
  setup()
  grantBackgroundPreview(owner('a'), 'url:a')
  const request = deliver('a', 'preview.act', { action: 'vault', vault: { operation: 'open' } } as never)
  await vi.waitFor(() => expect(request.respond).toHaveBeenCalled())
  expect(JSON.stringify(request.respond.mock.calls)).toContain('session changed')
})

it('durable identity rotation releases a retained grant immediately', () => {
  setup()
  grantBackgroundPreview(owner('a'), 'url:a')
  const signal = $backgroundPreviewGrants.get()[0].signal
  publishSessionState('rt-a', createClientSessionState('chat-rotated'))
  expect(signal.aborted).toBe(true)
  expect($backgroundPreviewGrants.get()).toHaveLength(0)
})

it('revoking a background read in flight does not publish its result', async () => {
  setup()
  grantBackgroundPreview(owner('a'), 'url:a')
  const pending = Promise.withResolvers<{ url: string; title: string; text: string }>()
  const reader = vi.fn(() => pending.promise)
  disposers.push(registerPreviewPageReader('url:a', reader))
  const request = deliver('a', 'preview.read')
  await vi.waitFor(() => expect(reader).toHaveBeenCalledOnce())
  revokeBackgroundPreview('url:a')
  pending.resolve({ url: 'https://a.example', title: 'secret', text: 'must not escape' })
  await vi.waitFor(() => expect(request.respond).toHaveBeenCalled())
  expect(JSON.stringify(request.respond.mock.calls)).not.toContain('must not escape')
})
