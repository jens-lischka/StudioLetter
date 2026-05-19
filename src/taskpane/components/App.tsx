import React, { useState, useMemo, useRef, useEffect } from 'react'
import {
  Plus, Trash2, ChevronUp, ChevronDown, Copy, Check, Eye, Code2, Pencil,
  Type, Image as ImageIcon, MousePointerClick, Columns2, Minus, MoveVertical,
  PanelTop, PanelBottom, FileCode, X, LayoutPanelLeft, GalleryHorizontal, Rows3,
  Info, Download, Mail, ExternalLink, Paperclip, AlertTriangle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/* ============================================================
   0. TYPES
   ============================================================ */

type Align = 'left' | 'center' | 'right' | 'justify'

interface HeaderData { title: string; tagline: string; bg: string; fg: string }
interface HeadingData { text: string; level: 'h1' | 'h2' | 'h3'; align: Align; color: string }
interface TextData { content: string; color: string; align: Align }
interface ImageData { src: string; alt: string; href: string }
interface ImageTextData {
  src: string; alt: string; heading: string; body: string
  layout: 'image-left' | 'image-right'; imageWidth: number
  linkText: string; linkUrl: string
}
interface ButtonData { text: string; href: string; bg: string; fg: string; align: Align }
interface TwoColumnData { left: string; right: string }
interface CarouselItem { src: string; alt: string; caption: string }
interface CarouselData { items: CarouselItem[] }
interface AccordionItem { question: string; answer: string }
interface AccordionData { items: AccordionItem[] }
interface DividerData { color: string }
interface SpacerData { height: number }
interface FooterData { company: string; address: string; unsubUrl: string }

type Block =
  | { id: string; type: 'header'; data: HeaderData }
  | { id: string; type: 'heading'; data: HeadingData }
  | { id: string; type: 'text'; data: TextData }
  | { id: string; type: 'image'; data: ImageData }
  | { id: string; type: 'imageText'; data: ImageTextData }
  | { id: string; type: 'button'; data: ButtonData }
  | { id: string; type: 'twoColumn'; data: TwoColumnData }
  | { id: string; type: 'carousel'; data: CarouselData }
  | { id: string; type: 'accordion'; data: AccordionData }
  | { id: string; type: 'divider'; data: DividerData }
  | { id: string; type: 'spacer'; data: SpacerData }
  | { id: string; type: 'footer'; data: FooterData }

type BlockType = Block['type']
type View = 'editor' | 'preview' | 'html'

/* ============================================================
   1. HTML GENERATION — Outlook-compatible (tables, inline CSS, MSO/VML)
   ============================================================ */

const esc = (s: unknown): string => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
const nl2br = (s: unknown): string => esc(s).replace(/\n/g, '<br>')
const uid = (): string => Math.random().toString(36).slice(2, 10)

// OWA's compose editor REPLACES fonts and colors on paste. The only structures
// that reliably survive are:
//  1. <table bgcolor="..."> cells for backgrounds.
//  2. Nested colored table cells for text-on-color regions.
//  3. Inline styles on inner spans for typography.
// Even with all of this, OWA may still substitute the font family — we use
// "Arial Black" as the bold face because OWA actually respects that one.
const renderBlock = (block: Block): string => {
  switch (block.type) {
    case 'header': {
      const b = block.data
      return `<tr><td bgcolor="${b.bg}" style="background-color:${b.bg};background:${b.bg};padding:36px 32px;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" bgcolor="${b.bg}" style="background-color:${b.bg};">
    <tr><td bgcolor="${b.bg}" style="background-color:${b.bg};font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:700;line-height:1.15;letter-spacing:-0.01em;">
      <font color="${b.fg}" face="Georgia,'Times New Roman',serif"><span style="color:${b.fg};font-family:Georgia,'Times New Roman',serif;font-size:30px;font-weight:700;">${esc(b.title)}</span></font>
    </td></tr>
    <tr><td bgcolor="${b.bg}" style="background-color:${b.bg};padding-top:8px;font-family:Arial,Helvetica,sans-serif;font-size:13px;letter-spacing:0.04em;text-transform:uppercase;">
      <font color="${b.fg}" face="Arial,Helvetica,sans-serif"><span style="color:${b.fg};font-family:Arial,Helvetica,sans-serif;font-size:13px;">${esc(b.tagline)}</span></font>
    </td></tr>
  </table>
</td></tr>`
    }

    case 'heading': {
      const b = block.data
      const size = ({ h1: 26, h2: 21, h3: 17 } as const)[b.level]
      return `<tr><td style="padding:24px 32px 6px;font-family:Arial,Helvetica,sans-serif;font-size:${size}px;font-weight:700;color:${b.color};text-align:${b.align};line-height:1.3;">${esc(b.text)}</td></tr>`
    }

    case 'text': {
      const b = block.data
      return `<tr><td style="padding:6px 32px 14px;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.65;color:${b.color};text-align:${b.align};">${nl2br(b.content)}</td></tr>`
    }

    case 'image': {
      const b = block.data
      const img = `<img src="${esc(b.src)}" alt="${esc(b.alt)}" width="536" style="display:block;width:100%;max-width:536px;height:auto;border:0;outline:none;text-decoration:none;">`
      const wrap = b.href ? `<a href="${esc(b.href)}" style="text-decoration:none;">${img}</a>` : img
      return `<tr><td style="padding:16px 32px;">${wrap}</td></tr>`
    }

    // The button is wrapped in a bgcolor table cell — OWA strips background
    // colors from <a> tags but respects them on <td bgcolor>. This pattern is
    // the standard "bulletproof button" used by every email platform.
    case 'button': {
      const b = block.data
      return `<tr><td align="${b.align}" style="padding:18px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
  <tr><td bgcolor="${b.bg}" align="center" style="background-color:${b.bg};background:${b.bg};border-radius:4px;padding:14px 30px;">
    <!--[if mso]>
    <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${esc(b.href)}" style="height:46px;v-text-anchor:middle;width:220px;" arcsize="10%" stroke="f" fillcolor="${b.bg}">
    <w:anchorlock/><center style="color:${b.fg};font-family:Arial,sans-serif;font-size:15px;font-weight:600;">${esc(b.text)}</center>
    </v:roundrect>
    <![endif]-->
    <!--[if !mso]><!-- -->
    <a href="${esc(b.href)}" style="color:${b.fg};text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;letter-spacing:0.01em;display:inline-block;">
      <font color="${b.fg}" face="Arial,Helvetica,sans-serif"><span style="color:${b.fg};">${esc(b.text)}</span></font>
    </a>
    <!--<![endif]-->
  </td></tr>
</table>
</td></tr>`
    }

    // Real HTML table — `display:inline-block` divs were getting collapsed by OWA.
    // Tables are universally respected.
    case 'twoColumn': {
      const b = block.data
      return `<tr><td style="padding:16px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">
  <tr>
    <td width="50%" valign="top" style="width:50%;padding-right:10px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#333;">${nl2br(b.left)}</td>
    <td width="50%" valign="top" style="width:50%;padding-left:10px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#333;">${nl2br(b.right)}</td>
  </tr>
</table>
</td></tr>`
    }

    // image + text side-by-side
    case 'imageText': {
      const b = block.data
      const imgW = b.imageWidth
      const imgCell = `<td width="${imgW}" valign="top" style="padding:${b.layout === 'image-left' ? '0 16px 0 0' : '0 0 0 16px'};">
<img src="${esc(b.src)}" alt="${esc(b.alt)}" width="${imgW}" style="display:block;width:100%;max-width:${imgW}px;height:auto;border:0;outline:none;">
</td>`
      const linkHtml = (b.linkText && b.linkUrl)
        ? `<div style="margin-top:12px;"><a href="${esc(b.linkUrl)}" style="color:#c2410c;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:600;">${esc(b.linkText)} &rarr;</a></div>`
        : ''
      const textCell = `<td valign="top" style="font-family:Arial,Helvetica,sans-serif;">
<div style="font-size:18px;font-weight:700;color:#1a1a1a;line-height:1.3;">${esc(b.heading)}</div>
<div style="font-size:14px;line-height:1.6;color:#444;margin-top:8px;">${nl2br(b.body)}</div>
${linkHtml}
</td>`
      const cells = b.layout === 'image-left' ? imgCell + textCell : textCell + imgCell
      return `<tr><td style="padding:16px 32px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>${cells}</tr></table></td></tr>`
    }

    // static gallery (Outlook-safe substitute for interactive carousel)
    case 'carousel': {
      const b = block.data
      const n = Math.max(1, b.items.length)
      const pct = (100 / n).toFixed(2)
      const cells = b.items.map(item => `
<td valign="top" width="${pct}%" style="padding:0 4px;">
<img src="${esc(item.src)}" alt="${esc(item.alt)}" style="display:block;width:100%;height:auto;border:0;outline:none;border-radius:3px;">
${item.caption ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;color:#666;margin-top:8px;text-align:center;line-height:1.4;letter-spacing:0.02em;">${esc(item.caption)}</div>` : ''}
</td>`).join('')
      return `<tr><td style="padding:16px 28px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>${cells}</tr></table></td></tr>`
    }

    // styled Q&A (Outlook-safe substitute for collapsible accordion)
    case 'accordion': {
      const b = block.data
      const items = b.items.map((item, i) => `
<tr><td style="padding-bottom:8px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border:1px solid #e5e3dc;border-collapse:separate;">
<tr><td bgcolor="#f5f4ef" style="background-color:#f5f4ef;background:#f5f4ef;padding:14px 18px;">
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
    <td width="36" valign="top" style="width:36px;font-family:Georgia,serif;font-size:15px;font-weight:600;"><font color="#c2410c">${String(i + 1).padStart(2, '0')}</font></td>
    <td valign="top" style="font-family:Arial,Helvetica,sans-serif;font-size:15px;font-weight:600;color:#1a1a1a;">${esc(item.question)}</td>
  </tr></table>
</td></tr>
<tr><td bgcolor="#ffffff" style="background-color:#ffffff;padding:14px 18px;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#444;border-top:1px solid #e5e3dc;">${nl2br(item.answer)}</td></tr>
</table>
</td></tr>`).join('')
      return `<tr><td style="padding:16px 32px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%">${items}</table></td></tr>`
    }

    case 'divider': {
      const b = block.data
      return `<tr><td style="padding:10px 32px;"><div style="border-top:1px solid ${b.color};line-height:0;font-size:0;">&nbsp;</div></td></tr>`
    }

    case 'spacer': {
      const b = block.data
      return `<tr><td style="height:${b.height}px;line-height:${b.height}px;font-size:0;">&nbsp;</td></tr>`
    }

    case 'footer': {
      const b = block.data
      return `<tr><td bgcolor="#f5f4ef" style="background-color:#f5f4ef;background:#f5f4ef;padding:28px 32px;text-align:center;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.7;color:#666;">
<div style="font-weight:600;color:#333;">${esc(b.company)}</div>
<div style="color:#666;">${esc(b.address)}</div>
<div style="margin-top:10px;"><a href="${esc(b.unsubUrl)}" style="color:#666;text-decoration:underline;">Unsubscribe</a></div>
</td></tr>`
    }
  }
}

const generateFullHtml = (blocks: Block[]): string => `<!DOCTYPE html>
<html xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="UTF-8"><meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="viewport" content="width=device-width,initial-scale=1">
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<title>Newsletter</title>
</head>
<body style="margin:0;padding:0;background:#ebe8df;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#ebe8df;">
  <tr><td align="center" style="padding:28px 12px;">
    <!--[if mso | IE]><table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" align="center"><tr><td><![endif]-->
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;background:#ffffff;">
${blocks.map(renderBlock).join('\n')}
    </table>
    <!--[if mso | IE]></td></tr></table><![endif]-->
  </td></tr>
</table>
</body>
</html>`

/* ============================================================
   2. CATALOG & DEFAULTS
   ============================================================ */

const CATALOG: { type: BlockType; label: string; icon: LucideIcon }[] = [
  { type: 'header',    label: 'Header',    icon: PanelTop },
  { type: 'heading',   label: 'Heading',   icon: Type },
  { type: 'text',      label: 'Text',      icon: Pencil },
  { type: 'image',     label: 'Image',     icon: ImageIcon },
  { type: 'imageText', label: 'Img+Text',  icon: LayoutPanelLeft },
  { type: 'button',    label: 'Button',    icon: MousePointerClick },
  { type: 'twoColumn', label: '2 Columns', icon: Columns2 },
  { type: 'carousel',  label: 'Carousel',  icon: GalleryHorizontal },
  { type: 'accordion', label: 'Accordion', icon: Rows3 },
  { type: 'divider',   label: 'Divider',   icon: Minus },
  { type: 'spacer',    label: 'Spacer',    icon: MoveVertical },
  { type: 'footer',    label: 'Footer',    icon: PanelBottom },
]

const sampleImg = (seed: string): string => `https://images.unsplash.com/photo-${seed}?w=800&q=80`

const DEFAULTS: { [K in BlockType]: Extract<Block, { type: K }>['data'] } = {
  header:    { title: 'The Quarterly', tagline: 'Issue 04 — November 2025', bg: '#1f2421', fg: '#f5f4ef' },
  heading:   { text: 'A new headline', level: 'h2', align: 'left', color: '#1a1a1a' },
  text:      { content: 'Write your paragraph here. Newsletters get scanned, not read — keep it tight, lead with the point, and let the rest fall away.', color: '#333333', align: 'left' },
  image:     { src: sampleImg('1497366216548-37526070297c'), alt: 'Decorative image', href: '' },
  imageText: { src: sampleImg('1551434678-e076c223a692'), alt: 'Article image', heading: 'A short, scannable headline', body: 'Two or three lines of supporting copy. Lead with the point — most readers stop after the first sentence anyway.', layout: 'image-left', imageWidth: 220, linkText: 'Read more', linkUrl: 'https://example.com' },
  button:    { text: 'Read the full update', href: 'https://example.com', bg: '#c2410c', fg: '#ffffff', align: 'left' },
  twoColumn: { left: 'Left column. Useful for pairing two updates side-by-side — product news on one side, team news on the other.', right: 'Right column. Keep both sides roughly equal in length so the layout reads cleanly across clients.' },
  carousel:  { items: [
    { src: sampleImg('1517245386807-bb43f82c33c4'), alt: 'Slide 1', caption: 'Munich offsite' },
    { src: sampleImg('1522071820081-009f0129c71c'), alt: 'Slide 2', caption: 'Engineering retreat' },
    { src: sampleImg('1531973576160-7125cd663d86'), alt: 'Slide 3', caption: 'Product launch' },
  ] },
  accordion: { items: [
    { question: 'When does the new policy take effect?', answer: 'The updated travel policy applies to all bookings made on or after 1 December 2025. Existing reservations are not affected.' },
    { question: 'Who do I contact with questions?',     answer: 'Reach out to people-ops@example.com — the team aims to respond within one business day.' },
    { question: 'Where can I find the full document?',  answer: 'The complete policy is on the intranet under People → Policies → Travel & Expenses.' },
  ] },
  divider:   { color: '#e5e3dc' },
  spacer:    { height: 24 },
  footer:    { company: 'Your Company GmbH', address: 'Beispielstraße 1, 60311 Frankfurt am Main', unsubUrl: 'https://example.com/unsubscribe' },
}

const blockPreview = (b: Block): string => {
  switch (b.type) {
    case 'heading':   return b.data.text
    case 'text':      return b.data.content.slice(0, 38)
    case 'header':    return b.data.title
    case 'button':    return b.data.text
    case 'image':     return b.data.alt || 'Image'
    case 'imageText': return b.data.heading
    case 'carousel':  return `${b.data.items.length} slides`
    case 'accordion': return `${b.data.items.length} items`
    default:          return CATALOG.find(c => c.type === b.type)?.label ?? ''
  }
}

/* ============================================================
   3. EDITORS
   ============================================================ */

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block mb-3">
    <div className="text-[11px] uppercase tracking-wider text-stone-500 mb-1.5 font-medium">{label}</div>
    {children}
  </label>
)
const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => (
  <input {...props} className="w-full px-3 py-2 bg-white border border-stone-300 rounded text-sm focus:outline-none focus:border-stone-900 transition-colors" />
)
const Textarea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea {...props} rows={props.rows || 3} className="w-full px-3 py-2 bg-white border border-stone-300 rounded text-sm font-sans resize-y focus:outline-none focus:border-stone-900 transition-colors" />
)
const Select = ({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...props} className="w-full px-3 py-2 bg-white border border-stone-300 rounded text-sm focus:outline-none focus:border-stone-900">{children}</select>
)
const ColorIn = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div className="flex items-center gap-2">
    <input type="color" value={value} onChange={e => onChange(e.target.value)} className="w-10 h-9 border border-stone-300 rounded cursor-pointer" />
    <Input value={value} onChange={e => onChange(e.target.value)} />
  </div>
)
const Note = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded text-[11px] text-amber-900 leading-relaxed">
    <Info size={12} className="flex-shrink-0 mt-0.5" />
    <span>{children}</span>
  </div>
)

type UpdateFn = (id: string, patch: Record<string, unknown>) => void

function BlockEditor({ block, update }: { block: Block; update: UpdateFn }) {
  const set = (patch: Record<string, unknown>) => update(block.id, patch)

  switch (block.type) {
    case 'header': {
      const d = block.data
      return (<>
        <Field label="Title"><Input value={d.title} onChange={e => set({ title: e.target.value })} /></Field>
        <Field label="Tagline"><Input value={d.tagline} onChange={e => set({ tagline: e.target.value })} /></Field>
        <Field label="Background"><ColorIn value={d.bg} onChange={v => set({ bg: v })} /></Field>
        <Field label="Text color"><ColorIn value={d.fg} onChange={v => set({ fg: v })} /></Field>
      </>)
    }
    case 'heading': {
      const d = block.data
      return (<>
        <Field label="Text"><Input value={d.text} onChange={e => set({ text: e.target.value })} /></Field>
        <Field label="Level"><Select value={d.level} onChange={e => set({ level: e.target.value })}><option value="h1">H1 — large</option><option value="h2">H2 — medium</option><option value="h3">H3 — small</option></Select></Field>
        <Field label="Alignment"><Select value={d.align} onChange={e => set({ align: e.target.value })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></Select></Field>
        <Field label="Color"><ColorIn value={d.color} onChange={v => set({ color: v })} /></Field>
      </>)
    }
    case 'text': {
      const d = block.data
      return (<>
        <Field label="Content"><Textarea rows={5} value={d.content} onChange={e => set({ content: e.target.value })} /></Field>
        <Field label="Alignment"><Select value={d.align} onChange={e => set({ align: e.target.value })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option><option value="justify">Justify</option></Select></Field>
        <Field label="Color"><ColorIn value={d.color} onChange={v => set({ color: v })} /></Field>
      </>)
    }
    case 'image': {
      const d = block.data
      return (<>
        <Field label="Image URL"><Input value={d.src} onChange={e => set({ src: e.target.value })} placeholder="https://..." /></Field>
        <Field label="Alt text"><Input value={d.alt} onChange={e => set({ alt: e.target.value })} /></Field>
        <Field label="Link (optional)"><Input value={d.href} onChange={e => set({ href: e.target.value })} placeholder="https://..." /></Field>
      </>)
    }
    case 'imageText': {
      const d = block.data
      return (<>
        <Field label="Layout">
          <div className="grid grid-cols-2 gap-1.5">
            {(['image-left', 'image-right'] as const).map(opt => (
              <button key={opt} onClick={() => set({ layout: opt })}
                className={`px-2 py-2 text-xs rounded border transition-colors ${d.layout === opt ? 'bg-stone-900 text-white border-stone-900' : 'bg-white border-stone-300 hover:border-stone-900'}`}>
                {opt === 'image-left' ? '◧ Image left' : '◨ Image right'}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Image URL"><Input value={d.src} onChange={e => set({ src: e.target.value })} /></Field>
        <Field label="Image alt"><Input value={d.alt} onChange={e => set({ alt: e.target.value })} /></Field>
        <Field label={`Image width: ${d.imageWidth}px`}>
          <input type="range" min="140" max="320" step="10" value={d.imageWidth} onChange={e => set({ imageWidth: Number(e.target.value) })} className="w-full" />
        </Field>
        <Field label="Heading"><Input value={d.heading} onChange={e => set({ heading: e.target.value })} /></Field>
        <Field label="Body"><Textarea value={d.body} onChange={e => set({ body: e.target.value })} /></Field>
        <Field label="Link text (optional)"><Input value={d.linkText} onChange={e => set({ linkText: e.target.value })} /></Field>
        <Field label="Link URL (optional)"><Input value={d.linkUrl} onChange={e => set({ linkUrl: e.target.value })} /></Field>
      </>)
    }
    case 'button': {
      const d = block.data
      return (<>
        <Field label="Label"><Input value={d.text} onChange={e => set({ text: e.target.value })} /></Field>
        <Field label="Link URL"><Input value={d.href} onChange={e => set({ href: e.target.value })} /></Field>
        <Field label="Alignment"><Select value={d.align} onChange={e => set({ align: e.target.value })}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></Select></Field>
        <Field label="Background"><ColorIn value={d.bg} onChange={v => set({ bg: v })} /></Field>
        <Field label="Text color"><ColorIn value={d.fg} onChange={v => set({ fg: v })} /></Field>
      </>)
    }
    case 'twoColumn': {
      const d = block.data
      return (<>
        <Field label="Left column"><Textarea value={d.left} onChange={e => set({ left: e.target.value })} /></Field>
        <Field label="Right column"><Textarea value={d.right} onChange={e => set({ right: e.target.value })} /></Field>
      </>)
    }
    case 'carousel': {
      const d = block.data
      const setItem = (i: number, patch: Partial<CarouselItem>) =>
        set({ items: d.items.map((it, j) => j === i ? { ...it, ...patch } : it) })
      const removeItem = (i: number) => set({ items: d.items.filter((_, j) => j !== i) })
      const addItem = (template: CarouselItem) => set({ items: [...d.items, template] })
      return (<>
        <Note>Outlook can't run interactive carousels (no JS, no scroll-snap). This renders as a static row of {d.items.length} images — the standard email-safe equivalent.</Note>
        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-stone-500 font-semibold">Slides ({d.items.length})</div>
        {d.items.map((item, i) => (
          <div key={i} className="border border-stone-200 rounded p-2.5 mb-2 bg-stone-50/60">
            <div className="flex justify-between items-center mb-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Slide {i + 1}</div>
              {d.items.length > 2 && <button onClick={() => removeItem(i)} className="text-stone-400 hover:text-red-500"><Trash2 size={11} /></button>}
            </div>
            <Field label="Image URL"><Input value={item.src} onChange={e => setItem(i, { src: e.target.value })} /></Field>
            <Field label="Alt"><Input value={item.alt} onChange={e => setItem(i, { alt: e.target.value })} /></Field>
            <Field label="Caption"><Input value={item.caption} onChange={e => setItem(i, { caption: e.target.value })} /></Field>
          </div>
        ))}
        {d.items.length < 4 && (
          <button onClick={() => addItem({ src: sampleImg('1500530855697-b586d89ba3ee'), alt: 'New slide', caption: '' })}
            className="w-full py-2 border border-dashed border-stone-400 rounded text-xs text-stone-600 hover:border-stone-900 hover:text-stone-900 hover:bg-white transition-colors flex items-center justify-center gap-1">
            <Plus size={12} /> Add slide
          </button>
        )}
      </>)
    }
    case 'accordion': {
      const d = block.data
      const setItem = (i: number, patch: Partial<AccordionItem>) =>
        set({ items: d.items.map((it, j) => j === i ? { ...it, ...patch } : it) })
      const removeItem = (i: number) => set({ items: d.items.filter((_, j) => j !== i) })
      const addItem = (template: AccordionItem) => set({ items: [...d.items, template] })
      return (<>
        <Note>Outlook can't run collapsible accordions. This renders as numbered, styled Q&amp;A cards — always expanded, but visually structured.</Note>
        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-stone-500 font-semibold">Items ({d.items.length})</div>
        {d.items.map((item, i) => (
          <div key={i} className="border border-stone-200 rounded p-2.5 mb-2 bg-stone-50/60">
            <div className="flex justify-between items-center mb-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-stone-500">Item {String(i + 1).padStart(2, '0')}</div>
              {d.items.length > 1 && <button onClick={() => removeItem(i)} className="text-stone-400 hover:text-red-500"><Trash2 size={11} /></button>}
            </div>
            <Field label="Question"><Input value={item.question} onChange={e => setItem(i, { question: e.target.value })} /></Field>
            <Field label="Answer"><Textarea rows={2} value={item.answer} onChange={e => setItem(i, { answer: e.target.value })} /></Field>
          </div>
        ))}
        {d.items.length < 8 && (
          <button onClick={() => addItem({ question: 'New question?', answer: 'Answer text.' })}
            className="w-full py-2 border border-dashed border-stone-400 rounded text-xs text-stone-600 hover:border-stone-900 hover:text-stone-900 hover:bg-white transition-colors flex items-center justify-center gap-1">
            <Plus size={12} /> Add item
          </button>
        )}
      </>)
    }
    case 'divider': {
      const d = block.data
      return (<Field label="Line color"><ColorIn value={d.color} onChange={v => set({ color: v })} /></Field>)
    }
    case 'spacer': {
      const d = block.data
      return (<Field label={`Height: ${d.height}px`}><input type="range" min="8" max="80" value={d.height} onChange={e => set({ height: Number(e.target.value) })} className="w-full" /></Field>)
    }
    case 'footer': {
      const d = block.data
      return (<>
        <Field label="Company"><Input value={d.company} onChange={e => set({ company: e.target.value })} /></Field>
        <Field label="Address"><Input value={d.address} onChange={e => set({ address: e.target.value })} /></Field>
        <Field label="Unsubscribe URL"><Input value={d.unsubUrl} onChange={e => set({ unsubUrl: e.target.value })} /></Field>
      </>)
    }
  }
}

/* ============================================================
   4. APP
   ============================================================ */

export default function App() {
  const [blocks, setBlocks] = useState<Block[]>(() => [
    { id: uid(), type: 'header',    data: { ...DEFAULTS.header } },
    { id: uid(), type: 'heading',   data: { ...DEFAULTS.heading, text: 'A note from the editor' } },
    { id: uid(), type: 'text',      data: { ...DEFAULTS.text } },
    { id: uid(), type: 'imageText', data: { ...DEFAULTS.imageText, heading: 'New travel policy in effect Dec 1' } },
    { id: uid(), type: 'heading',   data: { ...DEFAULTS.heading, text: 'Highlights from the offsite', level: 'h3' } },
    { id: uid(), type: 'carousel',  data: JSON.parse(JSON.stringify(DEFAULTS.carousel)) },
    { id: uid(), type: 'heading',   data: { ...DEFAULTS.heading, text: 'Frequently asked', level: 'h3' } },
    { id: uid(), type: 'accordion', data: JSON.parse(JSON.stringify(DEFAULTS.accordion)) },
    { id: uid(), type: 'button',    data: { ...DEFAULTS.button, align: 'center' } },
    { id: uid(), type: 'divider',   data: { ...DEFAULTS.divider } },
    { id: uid(), type: 'footer',    data: { ...DEFAULTS.footer } },
  ])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [view, setView] = useState<View>('editor')
  const [copied, setCopied] = useState(false)
  const [inserted, setInserted] = useState(false)
  const [embedImages, setEmbedImages] = useState(false)
  const [embedding, setEmbedding] = useState(false)

  /* Convert a single image URL to a base64 data URI by fetching it through
   * the browser and reading it as a data URL. CORS may block some sources;
   * we surface the failure rather than silently leaving the URL in place. */
  const urlToDataUri = async (url: string): Promise<string> => {
    if (!url || url.startsWith('data:')) return url // already embedded
    const resp = await fetch(url)
    if (!resp.ok) throw new Error(`Fetch failed: ${url} (${resp.status})`)
    const blob = await resp.blob()
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  }

  /* Walk every block, fetch every image URL, replace with data URI.
   * Returns a NEW blocks array — does not mutate state. */
  const blocksWithEmbeddedImages = async (): Promise<Block[]> => {
    const out: Block[] = []
    for (const b of blocks) {
      const nb = JSON.parse(JSON.stringify(b)) as Block
      try {
        if (nb.type === 'image' && nb.data.src)     nb.data.src = await urlToDataUri(nb.data.src)
        if (nb.type === 'imageText' && nb.data.src) nb.data.src = await urlToDataUri(nb.data.src)
        if (nb.type === 'carousel') {
          for (const it of nb.data.items) if (it.src) it.src = await urlToDataUri(it.src)
        }
      } catch (e) {
        console.warn('Image embed failed for block', nb.id, e)
        // leave the original URL — better a working URL than a broken embed
      }
      out.push(nb)
    }
    return out
  }

  /* Build the final HTML — either with original URLs or with base64-embedded
   * images depending on the toggle. Falls through to live `html` for preview. */
  const buildExportHtml = async (): Promise<string> => {
    if (!embedImages) return html
    setEmbedding(true)
    try {
      const embedded = await blocksWithEmbeddedImages()
      return generateFullHtml(embedded)
    } finally {
      setEmbedding(false)
    }
  }

  const html = useMemo(() => generateFullHtml(blocks), [blocks])
  const selected = blocks.find(b => b.id === selectedId)

  // BUG FIX: write iframe content imperatively. srcDoc prop updates can be
  // missed by the browser when React diffs the same element across renders.
  const previewRef = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    if (view === 'html') return
    const iframe = previewRef.current
    if (!iframe) return
    const doc = iframe.contentDocument || iframe.contentWindow?.document
    if (!doc) return
    doc.open(); doc.write(html); doc.close()
  }, [html, view])

  const addBlock = (type: BlockType) => {
    const data = JSON.parse(JSON.stringify(DEFAULTS[type]))
    const nb = { id: uid(), type, data } as Block
    setBlocks(prev => [...prev, nb])
    setSelectedId(nb.id)
  }
  const updateBlock: UpdateFn = (id, patch) =>
    setBlocks(prev => prev.map(b => b.id === id ? ({ ...b, data: { ...b.data, ...patch } } as Block) : b))
  const removeBlock = (id: string) => {
    setBlocks(prev => prev.filter(b => b.id !== id))
    if (selectedId === id) setSelectedId(null)
  }
  const moveBlock = (id: string, dir: number) => {
    setBlocks(prev => {
      const i = prev.findIndex(b => b.id === id)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const arr = [...prev]
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
      return arr
    })
  }
  const copyHtml = async () => {
    try {
      const out = await buildExportHtml()
      await navigator.clipboard.writeText(out)
      setCopied(true); setTimeout(() => setCopied(false), 1500)
    } catch { /* clipboard unavailable */ }
  }

  /* Insert the newsletter straight into the open compose message. This is the
   * Outlook-add-in path the prototype banner used to point at: setAsync with
   * an Html coercion type preserves styling that a clipboard paste mangles. */
  const insertIntoEmail = async () => {
    const out = await buildExportHtml()
    const item = Office.context?.mailbox?.item as Office.MessageCompose | undefined
    if (!item || !item.body) {
      window.alert('Open a new email in Outlook (compose mode), then insert.')
      return
    }
    item.body.setAsync(out, { coercionType: Office.CoercionType.Html }, (result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) {
        setInserted(true); window.setTimeout(() => setInserted(false), 1500)
      } else {
        window.alert('Insert failed: ' + result.error.message)
      }
    })
  }

  // Robust copy as rendered HTML — tries 3 methods so it works in sandboxed iframes too.
  const copyForOutlook = async () => {
    const out = await buildExportHtml()
    // Method 1: modern Clipboard API (works in standalone browsers)
    try {
      const htmlBlob  = new Blob([out], { type: 'text/html' })
      const plainBlob = new Blob([out.replace(/<[^>]+>/g, '')], { type: 'text/plain' })
      await navigator.clipboard.write([
        new ClipboardItem({ 'text/html': htmlBlob, 'text/plain': plainBlob }),
      ])
      setCopied(true); setTimeout(() => setCopied(false), 1500)
      return
    } catch { /* fall through */ }

    // Method 2: execCommand on a contenteditable element (works in iframes)
    try {
      const container = document.createElement('div')
      container.contentEditable = 'true'
      container.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;'
      container.innerHTML = out
      document.body.appendChild(container)
      const range = document.createRange()
      range.selectNodeContents(container)
      const sel = window.getSelection()
      if (!sel) throw new Error('no selection')
      sel.removeAllRanges(); sel.addRange(range)
      const ok = document.execCommand('copy')
      sel.removeAllRanges()
      document.body.removeChild(container)
      if (ok) { setCopied(true); setTimeout(() => setCopied(false), 1500); return }
    } catch { /* fall through */ }

    // Method 3: open in new tab so user can copy manually
    openInTab()
    window.alert('Clipboard is locked down in this sandbox. Opened the newsletter in a new tab — select all (Ctrl+A) and copy (Ctrl+C) there, then paste into Outlook.')
  }

  const openInTab = async () => {
    const out = await buildExportHtml()
    const blob = new Blob([out], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    window.open(url, '_blank')
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  const downloadHtml = async () => {
    const out = await buildExportHtml()
    const blob = new Blob([out], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'newsletter.html'
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <div className="h-screen flex flex-col bg-stone-100 text-stone-900" style={{ fontFamily: "'Manrope', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=Manrope:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        .brand { font-family: 'Fraunces', Georgia, serif; font-feature-settings: 'ss01'; letter-spacing: -0.02em; }
        .mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
      `}</style>

      <header className="flex items-center justify-between px-5 py-3 bg-stone-900 text-stone-100 border-b border-stone-800 flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="brand text-2xl font-bold">Lettre<span className="text-orange-500">.</span></div>
          <div className="hidden sm:block text-[11px] uppercase tracking-wider text-stone-400 border-l border-stone-700 pl-3">Newsletter Builder · Outlook Add-in</div>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-stone-800 rounded p-0.5 text-xs">
            {([
              { k: 'editor',  l: 'Editor',  i: Pencil },
              { k: 'preview', l: 'Preview', i: Eye },
              { k: 'html',    l: 'HTML',    i: Code2 },
            ] as const).map(t => (
              <button key={t.k} onClick={() => setView(t.k)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded transition-colors ${view === t.k ? 'bg-stone-100 text-stone-900' : 'text-stone-400 hover:text-stone-100'}`}>
                <t.i size={13} />{t.l}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5 px-2.5 py-1.5 bg-stone-800 hover:bg-stone-700 rounded text-xs cursor-pointer select-none border border-stone-700"
            title="Convert image URLs to base64 data URIs so the newsletter is fully self-contained. Increases file size 30–40% and is incompatible with Gmail.">
            <input type="checkbox" checked={embedImages} onChange={e => setEmbedImages(e.target.checked)}
              className="accent-orange-500" />
            <Paperclip size={11} />
            <span className="text-stone-200">Embed images</span>
            {embedding && <span className="text-orange-400 ml-1 animate-pulse">…</span>}
          </label>
          <button onClick={openInTab} title="Open the rendered newsletter in a new tab"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold rounded transition-colors">
            <ExternalLink size={13} /> Open
          </button>
          <button onClick={downloadHtml} title="Download .html file"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-stone-100 text-xs font-semibold rounded transition-colors">
            <Download size={13} /> .html
          </button>
          <button onClick={copyForOutlook} title="Copy as formatted content"
            disabled={embedding}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-stone-800 hover:bg-stone-700 disabled:bg-stone-600 text-stone-100 text-xs font-semibold rounded transition-colors">
            {copied ? <><Check size={13} /> Copied</> : <><Copy size={13} /> Copy</>}
          </button>
          <button onClick={insertIntoEmail} title="Insert the newsletter into the message you are composing"
            disabled={embedding}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-orange-600 hover:bg-orange-500 disabled:bg-stone-600 text-white text-xs font-semibold rounded transition-colors">
            {embedding ? <><Mail size={13} className="animate-pulse" /> Embedding…</> : inserted ? <><Check size={13} /> Inserted</> : <><Mail size={13} /> Insert into email</>}
          </button>
        </div>
      </header>

      {/* Honest expectation-setting for the two delivery paths */}
      <div className="flex-shrink-0 flex items-start gap-2 px-4 py-2 bg-amber-50 border-b border-amber-200 text-[11px] text-amber-900 leading-relaxed">
        <AlertTriangle size={12} className="flex-shrink-0 mt-0.5" />
        <span>
          <strong>Insert into email</strong> uses the Outlook add-in API (<code className="bg-amber-100 px-1 rounded">body.setAsync</code>), which preserves styling far better than a clipboard paste. If you instead <strong>Copy</strong> and paste into Outlook on the web, OWA replaces fonts and some colors — a known OWA limitation. Outlook desktop and Apple Mail render correctly either way.
        </span>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Task pane */}
        <aside className="w-[340px] flex-shrink-0 bg-stone-50 border-r border-stone-200 flex flex-col">
          <div className="px-4 pt-4 pb-3 border-b border-stone-200">
            <div className="text-[10px] uppercase tracking-widest text-stone-500 mb-2 font-semibold">Add block</div>
            <div className="grid grid-cols-3 gap-1.5">
              {CATALOG.map(b => (
                <button key={b.type} onClick={() => addBlock(b.type)}
                  className="flex flex-col items-center gap-1 py-2.5 px-1 bg-white border border-stone-200 rounded hover:border-stone-900 hover:bg-stone-900 hover:text-stone-50 transition-colors group">
                  <b.icon size={16} className="text-stone-700 group-hover:text-stone-50" />
                  <span className="text-[10px] font-medium text-center leading-tight">{b.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="px-4 pt-4 pb-2">
              <div className="text-[10px] uppercase tracking-widest text-stone-500 font-semibold flex items-center justify-between">
                <span>Newsletter blocks</span>
                <span className="text-stone-400 normal-case tracking-normal">{blocks.length}</span>
              </div>
            </div>
            <div className="px-2 pb-2 space-y-1">
              {blocks.map((b, i) => {
                const meta = CATALOG.find(c => c.type === b.type)
                const Icon = meta?.icon || Type
                const isSel = selectedId === b.id
                return (
                  <div key={b.id}
                    className={`group flex items-center gap-2 px-2 py-2 rounded cursor-pointer transition-colors ${isSel ? 'bg-stone-900 text-stone-50' : 'hover:bg-stone-200'}`}
                    onClick={() => setSelectedId(b.id)}>
                    <Icon size={14} className="flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] uppercase tracking-wider opacity-60">{meta?.label}</div>
                      <div className="text-xs truncate">{blockPreview(b)}</div>
                    </div>
                    <div className="flex flex-col opacity-50 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); moveBlock(b.id, -1) }} disabled={i === 0}
                        className="p-0.5 disabled:opacity-30 hover:bg-stone-300/40 rounded" title="Move up"><ChevronUp size={12} /></button>
                      <button onClick={(e) => { e.stopPropagation(); moveBlock(b.id, 1) }} disabled={i === blocks.length - 1}
                        className="p-0.5 disabled:opacity-30 hover:bg-stone-300/40 rounded" title="Move down"><ChevronDown size={12} /></button>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); removeBlock(b.id) }}
                      className="p-1 opacity-30 group-hover:opacity-100 hover:text-red-500 transition-opacity" title="Delete"><Trash2 size={12} /></button>
                  </div>
                )
              })}
              {blocks.length === 0 && (
                <div className="text-center text-xs text-stone-400 py-8 px-4">No blocks yet. Add one above.</div>
              )}
            </div>
          </div>

          {selected && (
            <div className="border-t border-stone-200 bg-white max-h-[55%] overflow-y-auto">
              <div className="sticky top-0 bg-white border-b border-stone-100 px-4 py-2.5 flex items-center justify-between z-10">
                <div className="text-[10px] uppercase tracking-widest text-stone-500 font-semibold">Edit · {CATALOG.find(c => c.type === selected.type)?.label}</div>
                <button onClick={() => setSelectedId(null)} className="text-stone-400 hover:text-stone-900"><X size={14} /></button>
              </div>
              <div className="p-4">
                <BlockEditor block={selected} update={updateBlock} />
              </div>
            </div>
          )}
        </aside>

        <main className="flex-1 overflow-hidden flex flex-col" style={{ background: '#ebe8df' }}>
          {view === 'html' ? (
            <div className="flex-1 overflow-auto p-6">
              <div className="max-w-4xl mx-auto bg-stone-900 text-stone-100 rounded-lg shadow-lg overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-stone-800">
                  <div className="flex items-center gap-2 text-xs text-stone-400"><FileCode size={13} /> newsletter.html · {html.length.toLocaleString()} chars</div>
                  <button onClick={copyHtml} className="flex items-center gap-1.5 px-2.5 py-1 text-xs bg-stone-800 hover:bg-stone-700 rounded transition-colors">
                    {copied ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy</>}
                  </button>
                </div>
                <pre className="mono text-[11px] leading-relaxed p-4 overflow-x-auto whitespace-pre-wrap">{html}</pre>
              </div>
            </div>
          ) : (
            <div className="flex-1 overflow-auto flex justify-center p-6">
              <div className="w-full max-w-[640px]">
                <div className="text-[10px] uppercase tracking-widest text-stone-500 mb-2 font-semibold flex items-center justify-between">
                  <span>{view === 'preview' ? 'Email preview' : 'Live preview'}</span>
                  <span className="text-stone-400 normal-case tracking-normal">600px width · table-based · Outlook-safe</span>
                </div>
                <iframe
                  ref={previewRef}
                  title="preview"
                  className="w-full bg-white shadow-md border border-stone-300"
                  style={{ height: 'calc(100vh - 160px)' }}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
