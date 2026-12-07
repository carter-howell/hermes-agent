import { useStore } from '@nanostores/react'
import { useState } from 'react'

import { Switch } from '@/components/ui/switch'
import { $previewTabs } from '@/store/preview'
import { $backgroundPreviewGrants, grantBackgroundPreview, revokeBackgroundPreview } from '@/store/preview-background'
import { $activeSessionId } from '@/store/session'
import { $focusedStoredSessionId } from '@/store/session-focus'
import { $sessionStates, $sessionTiles, knownOwnerForSession } from '@/store/session-states'
import { isBrowserWindow } from '@/store/windows'

export function PreviewBackgroundSwitch({ tabId }: { tabId: string }) {
  const grants = useStore($backgroundPreviewGrants)
  const tabs = useStore($previewTabs)
  const focused = useStore($focusedStoredSessionId)
  const active = useStore($activeSessionId)
  const states = useStore($sessionStates)
  const tiles = useStore($sessionTiles)
  const [error, setError] = useState('')
  const tab = tabs.find(tab => tab.id === tabId)
  const runtimeId =
    tiles.find(tile => tile.storedSessionId === focused)?.runtimeId ??
    (active && states[active]?.storedSessionId === focused ? active : null)
  const route = knownOwnerForSession(runtimeId)
  const owner =
    runtimeId && focused && route
      ? {
          connectionId: typeof route === 'string' ? null : route.connectionId,
          profile: typeof route === 'string' ? route : route.profile,
          runtimeId,
          sessionId: focused
        }
      : null
  const enabled = grants.some(grant => grant.tabId === tabId)
  const eligible = owner && tab?.sessionId === focused && tab.pinned === false && !isBrowserWindow()

  return (
    <label
      className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground"
      title={
        error ||
        'Desktop must stay running. One private page per chat, up to four chats. No pinned/shared pages or background pop-outs. Vault requires the foreground. Permission resets on restart, profile or gateway change.'
      }
    >
      <Switch
        aria-label="Allow background browser work for this chat (beta)"
        checked={enabled}
        disabled={!enabled && !eligible}
        onCheckedChange={checked => {
          if (!checked) {
            revokeBackgroundPreview(tabId)
            setError('')
            return
          }
          if (!owner || !grantBackgroundPreview(owner, tabId)) {
            setError('Background browser limit reached or this page is not privately owned. Maximum four chats.')
          }
        }}
        size="xs"
      />
      Background (beta){error ? ' — unavailable' : ''}
    </label>
  )
}
