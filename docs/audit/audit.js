function parseColor(c) {
  const m = (c || "").match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const p = m[1].split(/[ ,/]+/).map(Number);
  return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
}

function lum(c) {
  const v = (x) => {
    x /= 255;
    return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * v(c.r) + 0.7152 * v(c.g) + 0.0722 * v(c.b);
}

function contrast(a, b) {
  const l1 = lum(a);
  const l2 = lum(b);
  return ((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2);
}

function bgOf(el) {
  let n = el;
  while (n && n !== document.documentElement) {
    const b = parseColor(getComputedStyle(n).backgroundColor);
    if (b && b.a > 0.9) return b;
    n = n.parentElement;
  }
  return { r: 5, g: 8, b: 10, a: 1 };
}

function accessibleName(el) {
  return (
    (el.innerText || "").trim().slice(0, 80) ||
    el.getAttribute("aria-label") ||
    el.getAttribute("title") ||
    (el.querySelector("img")?.getAttribute("alt") || "")
  );
}

function auditPage() {
  const q = (s) => [...document.querySelectorAll(s)];
  const rect = (el) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(r.x),
      y: Math.round(r.y + scrollY),
      w: Math.round(r.width),
      h: Math.round(r.height),
      bottom: Math.round(r.bottom + scrollY),
    };
  };

  const textIssues = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walker.nextNode())) {
    const t = n.textContent.trim();
    if (!t || t.length < 2) continue;
    const el = n.parentElement;
    if (!el || el.closest("svg") || el.closest("canvas")) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
    const fs = parseFloat(cs.fontSize);
    const fg = parseColor(cs.color);
    if (!fg) continue;
    const bg = bgOf(el);
    const r = contrast(fg, bg);
    const large = fs >= 24 || (fs >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
    const min = large ? 3 : 4.5;
    if (parseFloat(r) < min) {
      textIssues.push({
        text: t.slice(0, 70),
        ratio: r,
        fs,
        weight: cs.fontWeight,
        tag: el.tagName,
        cls: (el.className || "").toString().slice(0, 50),
        fg: cs.color,
        bg: `rgb(${bg.r},${bg.g},${bg.b})`,
      });
    }
  }

  const targets = q('a[href], button, input, select, textarea, [role="button"], summary')
    .filter((el) => accessibleName(el) !== "Skip to content")
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    })
    .map((el) => ({
      ...rect(el),
      text: accessibleName(el).slice(0, 60),
      tag: el.tagName,
      href: el.getAttribute("href"),
      display: getComputedStyle(el).display,
      fs: parseFloat(getComputedStyle(el).fontSize),
      inline: getComputedStyle(el).display === "inline",
    }))
    .filter((t) => !(t.inline && t.tag === "A"));

  const images = q("img").map((img) => ({
    src: img.currentSrc || img.src,
    alt: img.alt,
    w: img.naturalWidth,
    h: img.naturalHeight,
    complete: img.complete,
  }));

  const headings = q("h1,h2,h3,h4,h5,h6").map((h) => ({
    level: Number(h.tagName[1]),
    text: h.textContent.trim().slice(0, 60),
  }));
  const headingSkips = [];
  let last = 0;
  for (const h of headings) {
    if (last && h.level > last + 1) headingSkips.push({ from: last, to: h.level, text: h.text });
    last = h.level;
  }

  const unnamed = q('a[href], button')
    .filter((el) => !accessibleName(el) && !el.querySelector("img[alt]"))
    .map((el) => ({ tag: el.tagName, cls: (el.className || "").toString().slice(0, 50) }));

  const overflow = q("body *")
    .filter((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return false;
      if (el.closest(".marquee") || el.closest("svg") || el.tagName === "CANVAS") return false;
      return r.right > innerWidth + 1 || r.left < -1;
    })
    .slice(0, 30)
    .map((el) => ({
      tag: el.tagName,
      cls: (el.className || "").toString().slice(0, 60),
      x: Math.round(el.getBoundingClientRect().x),
      right: Math.round(el.getBoundingClientRect().right),
      w: Math.round(el.getBoundingClientRect().width),
    }));

  return {
    viewport: {
      w: innerWidth,
      h: innerHeight,
      scrollW: document.documentElement.scrollWidth,
      scrollH: document.documentElement.scrollHeight,
    },
    textIssues: textIssues
      .sort((a, b) => parseFloat(a.ratio) - parseFloat(b.ratio))
      .slice(0, 200),
    targets: targets.filter((t) => t.w < 44 || t.h < 44),
    tinyTargets: targets.filter((t) => t.w < 24 || t.h < 24),
    imagesMissingAlt: images.filter((i) => i.alt === undefined),
    imagesNotLoaded: images.filter((i) => !i.complete || i.w === 0).length,
    images: images.length,
    headings,
    headingSkips,
    unnamed,
    revealsHidden: q(".reveal:not(.is-visible)").length,
    overflow,
  };
}

async function revealCheck() {
  const items = [...document.querySelectorAll(".reveal")];
  const failures = [];
  for (const el of items) {
    el.scrollIntoView({ block: "center" });
    await new Promise((r) => setTimeout(r, 260));
    if (!el.classList.contains("is-visible")) {
      failures.push({
        text: (el.textContent || "").trim().slice(0, 60),
        cls: (el.className || "").toString().slice(0, 60),
      });
    }
  }
  window.scrollTo(0, 0);
  return failures;
}

async function zoomCheck() {
  const style = document.createElement("style");
  style.textContent = "html { font-size: 32px !important; }";
  document.head.appendChild(style);
  await new Promise((r) => setTimeout(r, 300));
  const overflow = document.documentElement.scrollWidth - innerWidth;
  const clipped = [...document.querySelectorAll("h1,h2,h3,p,a,button")]
    .filter((el) => !el.closest(".sr-only") && accessibleName(el) !== "Skip to content")
    .filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && (r.scrollWidth > r.clientWidth + 2 || el.scrollWidth > el.clientWidth + 2);
    })
    .slice(0, 20)
    .map((el) => ({ tag: el.tagName, text: (el.textContent || "").trim().slice(0, 50) }));
  style.remove();
  return { overflow, clipped, docW: document.documentElement.scrollWidth, vw: innerWidth };
}

async function settle() {
  const h = document.documentElement.scrollHeight;
  for (let y = 0; y < h; y += Math.max(300, innerHeight * 0.6)) {
    window.scrollTo(0, y);
    await new Promise((r) => setTimeout(r, 120));
  }
  window.scrollTo(0, 0);
  await new Promise((r) => setTimeout(r, 500));
  return {
    images: [...document.images].map((img) => ({
      src: img.currentSrc || img.src,
      complete: img.complete,
      nw: img.naturalWidth,
      nh: img.naturalHeight,
    })),
  };
}