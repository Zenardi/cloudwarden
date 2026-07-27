# CloudWarden brand guidelines (M15.2)

The CloudWarden identity is a **cloud knocked out of a shield** — "Cloud" + "Warden" —
paired with a **"CloudWarden" wordmark**. Both are pure `currentColor` SVG: no raster,
no emoji, and no installed font. They inherit the surrounding text colour, so they
theme for free (M15.6) and stay crisp from a 16 px favicon to a hero lockup.

Everything ships as one component — [`frontend/app/components/Brand.tsx`](../frontend/app/components/Brand.tsx) —
with the raw geometry in [`brandArt.ts`](../frontend/app/components/brandArt.ts) and standalone
assets in [`frontend/public/brand/`](../frontend/public/brand/).

## Anatomy

- **Mark** — a geometric shield (the *warden*: guardian, governance, protection) with a
  three-lobe cloud (the *cloud*: multi-cloud spend and posture) knocked out of its upper
  face. Drawn on a `0 0 24 24` grid so it lines up with the 24 px nav icon system and is
  favicon-ready (M15.3). The cloud is a true negative space (a mask), so a single fill
  paints the whole mark.
- **Wordmark** — "CloudWarden" set in **Inter** (SIL OFL 1.1) and flattened to outline
  paths. Because it is outlines, not `<text>`, it renders identically on every OS and
  never depends on a font being installed.
- **Lockup** — mark + wordmark, horizontally, with the mark leading. This is the default
  form and what the app shows in the sidebar and mobile bar.

## Variants (`<Brand variant=…>`)

| Variant    | Use                                                        |
| ---------- | ---------------------------------------------------------- |
| `lockup`   | Default. Mark + wordmark. Sidebar (expanded), mobile bar.  |
| `mark`     | Square, standalone. Collapsed rail, favicon, avatars, badges. |
| `wordmark` | Text-only. Docs headers, footers, dense horizontal spaces. |

```tsx
import Brand, { Logo, Wordmark } from "@/app/components/Brand";

<Brand variant="lockup" />          // mark + wordmark, one accessible name "CloudWarden"
<Brand variant="mark" size={32} />  // the shield/cloud on its own
<Logo decorative />                 // aria-hidden — next to a visible "CloudWarden" label
```

## Clear space & minimum sizes

- **Clear space** — keep a margin of at least the **mark's cap-height ÷ 2** (≈ half the
  mark height) around the lockup. Nothing crowds it.
- **Minimum sizes** — mark **16 px** (favicon floor); lockup **wordmark ≥ 12 px** tall
  (below this the outlines lose their counters). In the app the sidebar lockup is a 22 px
  mark with a ~14 px wordmark; the collapsed rail shows the 22 px mark alone.

## Colour

The brand is monochrome by construction — one `currentColor` fill — so it works on any
background and in any theme:

- **On dark** (the app default) — mark tinted `--accent` (`#4f8cff`), wordmark `--text-strong`
  (`#fff`). The accent mark is the single splash of brand colour in an otherwise restrained,
  monochrome operator UI.
- **On light** (M15.6) — the same tokens flip automatically; the mark stays accent, the
  wordmark becomes near-black. Verified by rendering the mark on a white chip.
- **One-colour** — set `color` on any ancestor and the whole lockup follows (e.g. all-white
  on a coloured banner, all-`currentColor` in body copy).

Never hard-code a hex on the SVG; drive it with `color` / a token so theming keeps working.

## Misuse

Do **not**:

- re-introduce the `🛡️` emoji or any raster PNG/JPG as the mark;
- recolour the mark and wordmark to two unrelated hues, add gradients, shadows, or bevels;
- stretch, rotate, or skew the mark, or change the cloud/shield proportions;
- set the wordmark in a different font, or re-typeset "CloudWarden" as live `<text>`;
- place the lockup on a busy image without a solid backing, or below the minimum sizes;
- rename it — it is one word, "CloudWarden", camel-cased (not "Cloud Warden" / "Cloudwarden").

## Voice hook

CloudWarden is the **warden** of your clouds: calm, precise, and on your side. Copy is
plain and operator-first — it states cost and posture, explains its reasoning, and never
hypes. The mark says the same thing without words: a shield doing quiet, dependable work.

## Regenerating the wordmark

The wordmark outlines in `brandArt.ts` (and `public/brand/wordmark.svg`) are generated from
Inter with [`fontTools`](https://github.com/fonttools/fonttools):

1. Fetch Inter (variable TTF) from the [Google Fonts repo](https://github.com/google/fonts/tree/main/ofl/inter) (OFL).
2. Instantiate the UI optical size / weight (`opsz=14`, `wght=660`).
3. Lay out "CloudWarden", flatten each glyph to an SVG path (y-flipped, tight bounds),
   round coordinates to 1 dp.

The mark is hand-authored geometry (shield path + cloud discs) and edited directly in
`brandArt.ts`. Inter is used only to *derive* the outlines; no font file is committed or
shipped.
