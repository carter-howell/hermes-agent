import { isElementInHiddenPane } from '@/components/pane-shell/pane-visibility'

/** Native guest mouse-down can focus its tag even inside an inert hidden pane.
 * Intercept that focus synchronously, before ancestor handlers or painting; the
 * guest still receives its ordinary trusted input, never a synthetic DOM click. */
export function guardHiddenPreviewFocus(guest: HTMLElement): () => void {
  let foreground = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const onFocus = (event: FocusEvent) => {
    const target = event.target
    if (target === guest && isElementInHiddenPane(guest)) {
      event.stopPropagation()
      if (foreground?.isConnected && !isElementInHiddenPane(foreground)) {
        foreground.focus({ preventScroll: true })
      }
      return
    }
    if (target instanceof HTMLElement && target !== guest && !isElementInHiddenPane(target)) {
      foreground = target
    }
  }
  document.addEventListener('focus', onFocus, true)
  // Chromium's cross-process guest-focus notification can trail an owner frame.
  // While an activity lease is held, guard that frame before it paints too.
  let frame: number | undefined
  const guardFrame = () => {
    if (document.activeElement === guest && isElementInHiddenPane(guest)) {
      if (foreground?.isConnected && !isElementInHiddenPane(foreground)) {
        foreground.focus({ preventScroll: true })
      }
    }
    frame = requestAnimationFrame(guardFrame)
  }
  if (isElementInHiddenPane(guest)) {
    frame = requestAnimationFrame(guardFrame)
  }
  return () => {
    document.removeEventListener('focus', onFocus, true)
    if (frame !== undefined) {
      cancelAnimationFrame(frame)
    }
  }
}
