import { atom } from 'nanostores'

import { $poppedBrowserTabIds, $previewTabs } from './preview'
import { isBrowserWindow } from './windows'

// Window-lifetime consent, one existing URL tab per chat. No browser is created.
export const BACKGROUND_PREVIEW_LIMIT = 4

function validTab(owner: BackgroundPreviewOwner, tabId: string): boolean {
  const tab = $previewTabs.get().find(tab => tab.id === tabId)
  return (
    !isBrowserWindow() &&
    Boolean(
      owner.profile &&
      owner.runtimeId &&
      owner.sessionId &&
      tab &&
      tab.target.kind === 'url' &&
      tab.pinned === false &&
      tab.sessionId === owner.sessionId &&
      !$poppedBrowserTabIds.get().has(tabId)
    )
  )
}

export interface BackgroundPreviewOwner {
  connectionId: null | string
  profile: string
  runtimeId: string
  sessionId: string
}
export interface BackgroundPreviewGrant extends BackgroundPreviewOwner {
  tabId: string
  signal: AbortSignal
}
export const $backgroundPreviewGrants = atom<readonly BackgroundPreviewGrant[]>([])
const controllers = new Map<string, AbortController>()
const sameOwner = (a: BackgroundPreviewOwner, b: BackgroundPreviewOwner) =>
  a.connectionId === b.connectionId &&
  a.profile === b.profile &&
  a.runtimeId === b.runtimeId &&
  a.sessionId === b.sessionId

export function grantBackgroundPreview(owner: BackgroundPreviewOwner, tabId: string): boolean {
  const grants = $backgroundPreviewGrants.get()
  if (!validTab(owner, tabId) || grants.some(grant => grant.tabId === tabId && !sameOwner(grant, owner))) {
    return false
  }
  const previous = grants.find(grant => sameOwner(grant, owner))
  if (previous?.tabId === tabId) {
    return true
  }
  if (!previous && grants.length >= BACKGROUND_PREVIEW_LIMIT) {
    return false
  }
  if (previous) {
    revokeBackgroundPreview(previous.tabId)
  }
  const controller = new AbortController()
  controllers.set(tabId, controller)
  $backgroundPreviewGrants.set([...$backgroundPreviewGrants.get(), { ...owner, tabId, signal: controller.signal }])
  return true
}

export function backgroundPreviewGrant(owner: BackgroundPreviewOwner): BackgroundPreviewGrant | null {
  return $backgroundPreviewGrants.get().find(grant => sameOwner(grant, owner) && validTab(grant, grant.tabId)) ?? null
}

export function revokeBackgroundPreview(tabId: string): void {
  controllers.get(tabId)?.abort(new DOMException('Background browser permission revoked', 'AbortError'))
  controllers.delete(tabId)
  const grants = $backgroundPreviewGrants.get()
  if (grants.some(grant => grant.tabId === tabId)) {
    $backgroundPreviewGrants.set(grants.filter(grant => grant.tabId !== tabId))
  }
}

export function pruneBackgroundPreviews(runtimeExists: (runtimeId: string, sessionId: string) => boolean): void {
  for (const grant of $backgroundPreviewGrants.get()) {
    if (!validTab(grant, grant.tabId) || !runtimeExists(grant.runtimeId, grant.sessionId)) {
      revokeBackgroundPreview(grant.tabId)
    }
  }
}
