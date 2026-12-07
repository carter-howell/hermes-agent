# Existing embedded browser: background beta verification

## Accepted v1 beta — final result

The final sequential gate completed with exit 0 for focused regressions, full typecheck, build, packaging and canonical packaged acceptance. The isolated final package let hidden A and B click their own pages once each while C's visible composer kept focus (`a=1`, `b=1`, `c=0`). All original documents and the `persist:hermes-preview` partition survived. Opt-out settled in 102 ms without a page change. Its error wording remains generic; polished permission-specific text is deferred.

Accepted unsigned artifact: `Hermes-embedded-preview-background-focus-fixed-beta-win-x64.zip`, 241,668,698 bytes, 1,204 entries.

- ZIP SHA-256: `1d3a3cc78cbc61cb20cd52e6fd9fefbdd604ae36e46c188083d502abc2ce4ff7`
- EXE SHA-256: `342bd0034ec09e04c80459b87427495dff6b805a9eff7398669a2f1b0e8d4cdf`
- ASAR SHA-256: `6927c88c5a8acb8504d869dbf64984a96c47918d68014911128cbd5800b0812d`

Parent verified extracted package hashes and the accepted executable running for local user beta testing. No deployed-server acceptance or full upstream CI is claimed. This final receipt supersedes the historical build/blocker sections below. Five unrelated pin-fix files remain excluded from the browser-feature commit. This documentation correction does not represent a new binary rebuild.

## Historical second-pass state (retained debugging evidence)

- Focus defect reproduced RED in a real Electron native fixture: hidden A trusted click changed host `document.activeElement` from C's textarea to `WEBVIEW`; website `event.isTrusted` was true.
- Small source correction is now GREEN: `preview-guest-focus.ts` captures hidden native focus, preserves the latest foreground control, and guards pre-paint frames only during the existing guest activity lease. `preview-drive-channels.ts` owns and disposes that guard with the lease. No input transport, browser engine, credential gate or ownership check changed. Native fixture passed with C composer selected across **105 observed paint frames**, and the original native click remained trusted.
- Focus/driver tests: **2 files / 15 tests passed** (80.54 seconds). Visible-guest focus, latest foreground choice and disposal covered.
- The opt-out timeout was a **legacy fixture capability mismatch**, not a reproduced canonical timeout. Actual production `JsonRpcRequestChannel` + WS `_dispatch_request` + `AuthorityConnection` + canonical `ask_viewer` settled turn cancellation in **328 ms** and declined opt-out in **1 ms**, leaving `open_requests=[]`. The previously built real app also settled opt-out through that actual canonical route in **114 ms** while reproducing the old focus bug. No backend routing or ownership weakening was needed.
- Final revised-source regression/typecheck/build/package and same packaged A/B-hidden/C-composer gate have **not completed yet**. Do not promote the older rejected ZIP below as a release. Final artifact creation must be conditional on the packaged canonical gate passing; no live installation authorized.
- Minimal reproducible source fixture: `apps/desktop/electron/preview-background-focus-native.test.mjs` (`--without-guard` reproduces RED). Canonical fixture/scripts/results are preserved under `embedded-preview-beta-evidence`.


## Durable state

Worktree: `C:/Users/carte/Documents/Hermes/embedded-preview-background`
Branch: `feature/embedded-preview-background`; base `a6d60eda2aa6`.
Scope: existing Electron webview, unchanged cookie partition and ordinary controls; no replacement backend browser, cookie migration or remote-engine manager. Desktop must remain open and connected.

The resumed implementation adds window-lifetime, default-off per-chat consent for up to four private existing URL tabs. Grants bind connection, profile, runtime and stored chat identity. Reserved retained guests do not compete with the ordinary eight-page hidden cache. Requests select the exact granted tab and combine grant cancellation with action cancellation; Vault remains foreground-only. Shared/pinned tabs and pop-outs are not eligible. Profile/gateway/runtime changes revoke consent. See `apps/desktop/docs/embedded-preview-background-beta.md` for instructions and limits.

## Verified in this resumed run

- Supported cached Node `v26.12.1`; existing pinned dependency links, no installs.
- Focused Vitest run: **8 files, 78 tests passed**, exit 0, 274.62 seconds. Included permission/identity/capacity, two inactive chats, wrong gateway, Vault foreground restriction, revoke-in-flight read, retained guests, driver channels, Vault and existing tab scope tests.
- `git diff --check` passed.
- All five pin-fix files match the preserved `live-pin-files` snapshots after ignoring only trailing whitespace/newline. Their base/live evidence remains under `Documents/Hermes/embedded-preview-beta-evidence`; exclude these five files from a browser-only PR, but retain them in the user's beta.

## Build and artifact

- Full `pnpm run typecheck` passed, exit 0, on the final source after dependency-link repairs. Renderer, Electron, E2E and builder-config checks all completed.
- `pnpm run build && pnpm run builder --dir --publish never -c.directories.output=C:/Users/carte/Documents/Hermes/embedded-preview-beta-evidence/stage` passed, exit 0. Dirty source is intentional and captured, not represented as a clean release commit.
- Staged unpacked executable: `C:/Users/carte/Documents/Hermes/embedded-preview-beta-evidence/stage/win-unpacked/Hermes.exe`.
- Unsigned ZIP: `C:/Users/carte/Documents/Hermes/embedded-preview-beta-evidence/Hermes-embedded-preview-background-beta-win-x64.zip`, 241668779 bytes, 1204 files.
- ZIP SHA-256: `8a6c279417b1d19ead296c3cdb4f2c69d73b84685fde9a7e812f1fed04202c2e`.
- EXE SHA-256: `e0308833f82b3f62258b2ac2ceedf3aa11aedb25e29c6e8ac40952e1a2c4e097`.
- ASAR SHA-256: `a89839d66ee4d9170ee8dfba2292e37190dff30b4eb4a32f441c9fe176b9bc66`.
- Artifact/source receipt, tracked patch, untracked source copies and preserved pin snapshots are in the same durable evidence directory.

## Additional regression and execution evidence

The updated routing test file passed **5 tests**, exit 0, covering explicit local (`local`) and remote (`gateway-a`) descriptors plus Vault, revoke-in-flight read and durable-id rotation. This is not acceptance against actual deployed local/remote gateways. A newly added durable-id rotation test first failed (the old grant stayed retained); the minimal fix prunes mismatched consent at `publishSessionState`, then the complete updated file passed.

An expanded broad rerun during concurrent build/typecheck reached 53 passing tests but four worker startup timeouts, at observed 96% machine RAM. Do not describe that rerun as passing. The original full focused 78-test run and later five-test routing run are separate results. Initial build freshness correctly refused inputs changed during compilation; the later frozen-source build/package succeeded.

## Packaged acceptance: BLOCKED — do not install this artifact yet

The real packaged Electron app was exercised with public SDK `host.openSession` fixture buttons and real loopback WebSocket `preview.act` requests, without paid inference or personal credentials. A and B were separately opted in, C was foreground. Both hidden native clicks reached their own real loopback documents exactly once (`a=1`, `b=1`, `c=0`); all three original documents remained loaded once and retained `persist:hermes-preview`.

**The no-focus-stealing gate failed:** after hidden clicks, host `document.activeElement` was the hidden A `WEBVIEW` (`closest('[data-pane-hidden]')` true), rather than the foreground fixture control. This is an observed packaged regression, not a speculative routing failure. The existing input channel already suppresses explicit host `.focus()` for hidden panes, so simply repeating that guard is not a proven fix. Investigate native trusted-click/guest-focus propagation before approving installation. No replacement engine or weakened credential boundary was added to work around it.

Fixture and exact results: `embedded-preview-beta-evidence/packaged-acceptance.mjs`, `packaged-result.json`, `protocol-before.json`, `protocol-after.json`. Playwright actionability waits and compositor screenshots stalled after a guest mounted; fixture UI clicks used `force:true` with checked-state readback, and screenshots were bounded. Do not claim a successful visual screenshot gate. Every completed staged launch restored and read back the exact original `hermes://` registry command. No personal profile was imported.

The final fixture also reached UI opt-out (checked-state readback succeeded), but the subsequent inactive request did not settle within 20 seconds on this loopback legacy transport. Do not claim packaged actionable-refusal acceptance from that run; source/unit revoke coverage passed. Focus remained failed independently (`focusPreserved:false`).

## Handoff / install boundary

Do not install or relaunch the user's live app on this result. Fix and re-run the focus gate first, then parent reviews a freshly hashed artifact. After approval, preserve a rollback copy of the current installed package, extract the **entire** ZIP (never just Hermes.exe), close/relaunch at an agreed safe point, and follow the toolbar instructions above. Existing production app, chats/projects and independent gateways were not replaced/restarted. No commit, push or deployment performed.
