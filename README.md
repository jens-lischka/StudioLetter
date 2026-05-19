# Lettre

**Lettre** is an Outlook task-pane add-in for building Outlook-safe HTML
newsletters. You assemble a newsletter from blocks — header, headings, text,
images, buttons, two-column layouts, a static gallery, a styled Q&A — and
then insert it straight into the message you are composing.

## Why a task pane

Pasting newsletter HTML into Outlook on the web mangles fonts and colours
(a known OWA limitation). The add-in's **Insert into email** button avoids
the clipboard entirely: it calls `Office.context.mailbox.item.body.setAsync`
with an `Html` coercion type, which preserves styling far better.

The generator still produces "bulletproof", table-based, inline-CSS HTML with
MSO/VML fallbacks so it also renders correctly in Outlook desktop and Apple
Mail. Copy and download paths are kept as alternatives.

## Project layout

```
manifest.xml              Outlook add-in manifest (message-compose surface)
src/taskpane/index.tsx    Office.onReady bootstrap — renders in Outlook only
src/taskpane/components/  App.tsx — the newsletter builder
src/commands/             FunctionFile stub required by the manifest
assets/                   Ribbon and store icons
```

## Develop

```
npm install
npm run typecheck     # tsc --noEmit
npm run build         # production webpack build -> dist/
npm start             # sideload into Outlook with a dev server on :3000
```

Styling uses the Tailwind Play CDN, loaded in `taskpane.html` — no build-time
CSS pipeline.
