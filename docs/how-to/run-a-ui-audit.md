# Run a UI audit

Run a UI audit before a launch, after a layout change, or when [docs/ui-audit.md](../ui-audit.md) has open rows. Start from those open rows.

## 1. Serve the production build

```bash
npm run build
npx next start -p 3100
```

The dev server hides some faults, so audit the production build.

## 2. Check every route at every width

Check each route in [Routes](../reference/routes.md), including a missing page for the 404, at these widths:

| Width | Stands for |
|---|---|
| 390 | phone |
| 640 | a 1280 laptop at 200% zoom |
| 768 | tablet, portrait |
| 1024 | tablet held sideways; the menu switches here |
| 1440 | desktop |

At each one, look for:

- a page wider than the window (horizontal scroll)
- links and buttons smaller than 24 × 24 px
- text below contrast 4.5:1, or 3:1 for large text
- a page without exactly one `h1`
- a link or button with no name
- the menu: open it, Tab through it, close it with Escape

`docs/audit/audit.js` measures most of this. Paste it into the browser console on a page from the server above, then run `auditPage()`.

## 3. Take screenshots that prove something

Save each before and after pair in `docs/audit/<date>/`. Open every screenshot before you commit it. A page that failed to load still saves as a PNG: an earlier phone and tablet set was 18 copies of an error page.

## 4. Record the result

Update [docs/ui-audit.md](../ui-audit.md): accepted changes with their commits, open rows, anything the owner called intended and why, and what you could not check.
