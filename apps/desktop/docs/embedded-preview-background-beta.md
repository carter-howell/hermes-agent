# Embedded browser background beta

This beta keeps the **existing in-window side browser** usable by its chat while another chat is selected. Desktop must stay running. It does not add a browser engine, backend browser, screenshot viewer, upload implementation or login implementation.

1. Open/resume a saved Desktop chat, then open its normal Browser page.
2. In the Browser address toolbar enable **Background (beta)** (accessible name: **Allow background browser work for this chat (beta)**). It is off by default and never persisted.
3. Switch chats. The first chat's `drive_preview` / `desktop_preview read` requests use that exact retained private page. They do not select it or bring it to the foreground.
4. Repeat for another chat. Up to **four chats**, **one granted existing URL page per chat**, can be granted concurrently. Other ordinary hidden pages retain the existing eight-page LRU cache. Capacity refusal appears beside the switch; no granted page is silently LRU-evicted.
5. Turn the switch off to abort pending granted work and release its reserved retention. Already-completed website effects cannot be undone. The ordinary hidden-page cache may still keep the guest until its normal eviction.

## Explicit limits

- Pinned/shared tabs, draft/unbound chats and pop-out windows cannot receive background permission. Popping out or pinning a granted page revokes the grant. There is no background pop-out forwarding/fallback in this beta.
- Closing the tab, disposing its runtime, changing profile/gateway, rotating its durable identity, restarting or closing Desktop revokes permission. Re-enable explicitly in the new context. Cross-profile background retention is not supported in this first beta.
- Vault binding/fill remains foreground-only. Password, card and OTP protections and existing secure-input machinery are unchanged. This feature does not make an unattended credential flow possible.
- Existing page rendering, per-profile cookie partition, and driver functions are reused unchanged; no personal browser profile import is required. Tests should use a harmless loopback fixture and a disposable Hermes home/userData, not personal accounts.
- This is a locally built unsigned test package, not an official release. Do not install it over a running production app without approval and a rollback package.

## Focused verification

From `apps/desktop`, using the cached supported Node and existing workspace dependencies:

```
pnpm exec vitest run --project ui src/store/preview-background.test.ts src/app/session/hooks/use-message-stream/gateway-event/preview-background.test.ts src/app/session/hooks/use-message-stream/gateway-event/server-requests.test.ts src/app/chat/preview-tile-live-body.test.tsx src/app/chat/right-rail/preview-background-switch.test.tsx src/app/chat/right-rail/preview-drive-channels.test.ts src/app/chat/right-rail/preview-vault.test.ts src/store/preview-tabs-scope.test.ts --maxWorkers 2
pnpm run typecheck
pnpm run build
```

Unit/component evidence is distinct from packaged Electron acceptance. See the release handoff for commands actually completed, exact artifact identity, and any unverified gates.
