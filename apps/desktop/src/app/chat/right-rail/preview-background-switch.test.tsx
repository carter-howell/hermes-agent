import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'

import { createClientSessionState } from '@/lib/chat-runtime'
import { $previewTabs } from '@/store/preview'
import { $backgroundPreviewGrants, revokeBackgroundPreview } from '@/store/preview-background'
import { setActiveSessionId, setSelectedStoredSessionId } from '@/store/session'
import { publishSessionState, recordSessionEventScope } from '@/store/session-states'

import { PreviewBackgroundSwitch } from './preview-background-switch'

it('shows a default-off labeled switch scoped to the focused existing private page', () => {
  setActiveSessionId('switch-runtime')
  setSelectedStoredSessionId('switch-chat')
  publishSessionState('switch-runtime', createClientSessionState('switch-chat'))
  recordSessionEventScope({ session_id: 'switch-runtime', connectionId: 'gateway-a', profile: 'default' })
  $previewTabs.set([
    {
      id: 'url:switch',
      sessionId: 'switch-chat',
      pinned: false,
      target: { kind: 'url', url: 'https://example.com', source: '', label: '' }
    }
  ])
  const view = render(<PreviewBackgroundSwitch tabId="url:switch" />)
  const toggle = screen.getByRole('switch', { name: 'Allow background browser work for this chat (beta)' })
  expect(toggle.getAttribute('aria-checked')).toBe('false')
  fireEvent.click(toggle)
  expect($backgroundPreviewGrants.get()).toHaveLength(1)
  expect(toggle.getAttribute('aria-checked')).toBe('true')
  fireEvent.click(toggle)
  expect($backgroundPreviewGrants.get()).toHaveLength(0)
  view.unmount()
  revokeBackgroundPreview('url:switch')
})
