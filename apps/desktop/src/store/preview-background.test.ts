import { afterEach, expect, it } from 'vitest'

import { $previewTabs } from './preview'
import {
  $backgroundPreviewGrants,
  backgroundPreviewGrant,
  grantBackgroundPreview,
  revokeBackgroundPreview
} from './preview-background'

const a = { connectionId: 'gateway-a', profile: 'default', runtimeId: 'rt-a', sessionId: 'chat-a' }
const b = { ...a, runtimeId: 'rt-b', sessionId: 'chat-b' }
const tab = (sessionId: string, id: string) => ({
  id: `url:${id}` as const,
  sessionId,
  pinned: false,
  target: { kind: 'url' as const, url: 'https://example.com', source: '', label: '' }
})

afterEach(() => {
  for (const grant of $backgroundPreviewGrants.get()) {
    revokeBackgroundPreview(grant.tabId)
  }
  $previewTabs.set([])
})

it('defaults off, then grants two exact owners their own existing nonshared tab', () => {
  $previewTabs.set([tab('chat-a', 'a'), tab('chat-b', 'b')])
  expect(backgroundPreviewGrant(a)).toBeNull()
  expect(grantBackgroundPreview(a, 'url:a')).toBe(true)
  expect(grantBackgroundPreview(b, 'url:b')).toBe(true)
  expect(backgroundPreviewGrant(a)?.tabId).toBe('url:a')
  expect(backgroundPreviewGrant(b)?.tabId).toBe('url:b')
  expect(backgroundPreviewGrant({ ...a, connectionId: 'gateway-b' })).toBeNull()
  expect(backgroundPreviewGrant({ ...a, profile: 'other' })).toBeNull()
  expect(backgroundPreviewGrant({ ...a, runtimeId: 'rt-other' })).toBeNull()
  expect(grantBackgroundPreview(a, 'url:b')).toBe(false)
})

it('refuses shared/pinned tabs, with a hard four-chat capacity', () => {
  $previewTabs.set(Array.from({ length: 6 }, (_, i) => tab(`chat-${i}`, `${i}`)))
  const owner = (i: number) => ({ ...a, runtimeId: `rt-${i}`, sessionId: `chat-${i}` })
  for (let i = 0; i < 4; i++) {
    expect(grantBackgroundPreview(owner(i), `url:${i}`)).toBe(true)
  }
  expect(grantBackgroundPreview(owner(4), 'url:4')).toBe(false)
  revokeBackgroundPreview('url:0')
  expect(grantBackgroundPreview(owner(4), 'url:4')).toBe(true)
  $previewTabs.set($previewTabs.get().map(tab => ({ ...tab, pinned: true })))
  expect(backgroundPreviewGrant(owner(4))).toBeNull()
  expect(grantBackgroundPreview(owner(5), 'url:5')).toBe(false)
})
