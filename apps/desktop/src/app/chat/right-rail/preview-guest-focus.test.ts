import { afterEach, expect, it } from 'vitest'

import { guardHiddenPreviewFocus } from './preview-guest-focus'
const cleanups: (() => void)[] = []
afterEach(() => {
  cleanups.splice(0).forEach(cleanup => cleanup())
  document.body.replaceChildren()
})
function fixture() {
  const composer = document.createElement('textarea')
  const other = document.createElement('input')
  const pane = document.createElement('div')
  pane.setAttribute('data-pane-hidden', '')
  const guest = document.createElement('webview')
  guest.tabIndex = 0
  pane.append(guest)
  document.body.append(composer, other, pane)
  cleanups.push(guardHiddenPreviewFocus(guest))
  return { composer, other, guest, pane }
}
it('guards hidden native guest focus synchronously before ancestor handlers', () => {
  const { composer, guest } = fixture()
  composer.focus()
  let observed = false
  guest.addEventListener('focus', () => {
    observed = true
  })
  guest.focus()
  expect(document.activeElement).toBe(composer)
  expect(observed).toBe(false)
})
it('preserves the latest foreground choice instead of taking back earlier focus', () => {
  const { composer, other, guest } = fixture()
  composer.focus()
  other.focus()
  guest.focus()
  expect(document.activeElement).toBe(other)
})
it('leaves visible guest focus and ordinary foreground behavior unchanged', () => {
  const { composer, guest, pane } = fixture()
  composer.focus()
  pane.removeAttribute('data-pane-hidden')
  guest.focus()
  expect(document.activeElement).toBe(guest)
})
it('removes the guard on disposal', () => {
  const { composer, guest } = fixture()
  cleanups.splice(0).forEach(cleanup => cleanup())
  composer.focus()
  guest.focus()
  expect(document.activeElement).toBe(guest)
})
