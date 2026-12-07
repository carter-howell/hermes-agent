import assert from 'node:assert/strict'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { app, BrowserWindow, session } from 'electron'
import { build } from 'esbuild'
import {
  applyPreviewGuestAttachPrefs,
  beginPreviewGuestActivity,
  endPreviewGuestActivity,
  executePreviewGuestScript
} from './preview-guest-throttle.ts'
import { notePreviewGuestHidden } from './preview-guest-offscreen.ts'
const home = mkdtempSync(join(tmpdir(), 'hermes-hidden-focus-'))
app.setPath('userData', home)
const watchdog = setTimeout(() => app.exit(2), 30_000)
async function run() {
  const win = new BrowserWindow({
    show: true,
    width: 800,
    height: 600,
    webPreferences: { webviewTag: true, backgroundThrottling: false }
  })
  win.webContents.on('will-attach-webview', (_e, p, params) =>
    applyPreviewGuestAttachPrefs(p, params.partition, join(process.cwd(), 'dist/preview-guest-preload.js'), p =>
      session.fromPartition(p)
    )
  )
  try {
    const attached = once(win.webContents, 'did-attach-webview')
    const target =
      'data:text/html,' +
      encodeURIComponent(
        '<button style="position:absolute;left:10px;top:10px;width:200px;height:80px" onclick="window.clicks=(window.clicks||0)+1;window.trusted=event.isTrusted">A click</button>'
      )
    await win.loadURL(
      'data:text/html,' +
        encodeURIComponent(
          `<textarea id="composer">C composer</textarea><div data-pane-hidden inert style="visibility:hidden"><webview partition="persist:hermes-preview" src="${target}" style="width:600px;height:400px"></webview></div><script>window.trace=[];document.addEventListener('focusin',e=>trace.push(e.target.tagName+':'+e.target.id));document.addEventListener('focus',e=>trace.push('capture:'+e.target.tagName),true);</script>`
        )
    )
    const [, guest] = await attached
    if (!guest.getURL() || guest.isLoadingMainFrame()) await once(guest, 'did-stop-loading')
    notePreviewGuestHidden(win.webContents, guest, true)
    const bundle = await build({
      entryPoints: ['src/app/chat/right-rail/preview-guest-focus.ts'],
      bundle: true,
      write: false,
      format: 'iife',
      globalName: 'previewFocus'
    })
    if (!process.argv.includes('--without-guard'))
      await win.webContents.executeJavaScript(
        bundle.outputFiles[0].text +
          ';window.releaseFocusGuard=previewFocus.guardHiddenPreviewFocus(document.querySelector("webview"));true'
      )
    await win.webContents.executeJavaScript("document.querySelector('#composer').focus()")
    const focused = () =>
      win.webContents.executeJavaScript('({tag:document.activeElement.tagName,id:document.activeElement.id,trace})')
    assert.equal((await focused()).id, 'composer')
    await win.webContents.executeJavaScript(
      'window.samples=[];window.sampling=true;function sample(){samples.push(document.activeElement.id);if(sampling)requestAnimationFrame(sample)};requestAnimationFrame(sample)'
    )
    const token = beginPreviewGuestActivity(win.webContents, guest, () => () => {})
    console.log('after begin', await focused())
    await executePreviewGuestScript(
      win.webContents,
      token,
      'document.querySelector("button").getBoundingClientRect().x'
    )
    console.log('after script', await focused())
    const input = beginPreviewGuestActivity(win.webContents, guest, () => () => {})
    for (const e of [
      { type: 'mouseMove', x: 80, y: 40 },
      { type: 'mouseDown', x: 80, y: 40, button: 'left', clickCount: 1 },
      { type: 'mouseUp', x: 80, y: 40, button: 'left', clickCount: 1 }
    ])
      guest.sendInputEvent(e)
    await new Promise(r => setTimeout(r, 100))
    endPreviewGuestActivity(win.webContents, input)
    const effect = await guest.executeJavaScript('({clicks:window.clicks,trusted:window.trusted})')
    console.log('after trusted input', await focused(), effect)
    assert.deepEqual(effect, { clicks: 1, trusted: true })
    assert.equal((await focused()).id, 'composer', 'Hidden native A click must leave C composer selected')
    const samples = await win.webContents.executeJavaScript('window.sampling=false;samples')
    assert(samples.length > 0, 'Must observe painted foreground frames')
    assert(
      samples.every(id => id === 'composer'),
      'No frame may paint with a hidden guest focused'
    )
    console.log('C composer focus preserved across', samples.length, 'paint frames; native click remains trusted')
  } finally {
    win.destroy()
  }
}
app
  .whenReady()
  .then(run)
  .then(() => {
    clearTimeout(watchdog)
    app.exit(0)
  })
  .catch(e => {
    console.error(e)
    app.exit(1)
  })
