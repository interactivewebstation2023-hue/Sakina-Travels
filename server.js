/* =========================================================
   SAKINA TRAVELS — SECURE NODE.JS CMS & STATIC SERVER
   - Zero external dependencies (Node >= 18 built-ins only)
   - Server-side scrypt Pattern Lock + HttpOnly HMAC session
   - Full SEO, Content Sections, FAQs, Catalog (Activities/Packages/Hotels),
     Block Blog Publisher, Header/Footer, Careers, Leads/Excel Export,
     Tracking Tags, robots.txt & sitemap.xml
   ========================================================= */
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const IS_VERCEL = Boolean(process.env.VERCEL);
const ROOT = __dirname;
const PORT = Number(process.env.PORT || 4173);
const DATA_DIR = IS_VERCEL ? "/tmp/sakina-data" : path.join(ROOT, "data");
const UPLOAD_DIR = IS_VERCEL ? "/tmp/sakina-uploads" : path.join(ROOT, "assets", "uploads");
const AUTH_FILE = path.join(DATA_DIR, "admin-auth.json");
const SUBMISSIONS_FILE = path.join(DATA_DIR, "submissions.json");
const TRACKING_FILE = path.join(DATA_DIR, "tracking.json");
const CAREERS_FILE = path.join(DATA_DIR, "careers.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2"
};

const loginAttempts = new Map(); // ip -> { count, lockedUntil }

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  if (!fs.existsSync(AUTH_FILE)) {
    const salt = crypto.randomBytes(16).toString("hex");
    const secret = crypto.randomBytes(32).toString("hex");
    const hash = crypto.scryptSync("1-2-3-6-9", salt, 64).toString("hex");
    fs.writeFileSync(AUTH_FILE, JSON.stringify({ salt, hash, secret, updatedAt: new Date().toISOString() }, null, 2));
  }
  if (!fs.existsSync(SUBMISSIONS_FILE)) {
    fs.writeFileSync(SUBMISSIONS_FILE, "[]");
  }
  if (!fs.existsSync(TRACKING_FILE)) {
    fs.writeFileSync(TRACKING_FILE, JSON.stringify({ headScripts: "", bodyScripts: "" }, null, 2));
  }
  if (!fs.existsSync(CAREERS_FILE)) {
    fs.writeFileSync(CAREERS_FILE, JSON.stringify([
      {
        id: "career-1",
        title: "Senior Travel Consultant (UAE & Outbound)",
        location: "Abu Dhabi / Dubai",
        type: "Full-Time",
        summary: "Craft bespoke halal-friendly itineraries, manage GDS flight ticketing, and deliver 5-star concierge care."
      },
      {
        id: "career-2",
        title: "Visa & Documentation Specialist",
        location: "Abu Dhabi",
        type: "Full-Time",
        summary: "Audit Schengen, UK, USA, and Japan tourist visa files for UAE residents with zero-error precision."
      }
    ], null, 2));
  }
}

function safeWriteFile(filePath, content) {
  try {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, "utf8");
    return true;
  } catch (e) {
    if (IS_VERCEL) {
      const rel = path.relative(ROOT, filePath);
      const tmpTarget = path.join("/tmp/sakina-overrides", rel);
      fs.mkdirSync(path.dirname(tmpTarget), { recursive: true });
      fs.writeFileSync(tmpTarget, content, "utf8");
      return true;
    }
    throw e;
  }
}

function safeReadFile(filePath) {
  if (IS_VERCEL) {
    const rel = path.relative(ROOT, filePath);
    const tmpTarget = path.join("/tmp/sakina-overrides", rel);
    if (fs.existsSync(tmpTarget)) return fs.readFileSync(tmpTarget, "utf8");
  }
  return fs.readFileSync(filePath, "utf8");
}
function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return out;
}

function signToken(payloadObj, secret) {
  const payload = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function verifyToken(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [payload, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function verifyPattern(patternStr, auth) {
  if (typeof patternStr !== "string" || patternStr.length < 7) return false;
  const derived = crypto.scryptSync(patternStr, auth.salt, 64);
  const stored = Buffer.from(auth.hash, "hex");
  return derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
}

function isAuthenticated(req) {
  const auth = readJson(AUTH_FILE, null);
  if (!auth) return false;
  const cookies = parseCookies(req);
  return Boolean(verifyToken(cookies.sakina_admin_sid, auth.secret));
}

function sendJson(res, status, obj, extraHeaders = {}) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...extraHeaders
  });
  res.end(body);
}

function readBody(req, maxBytes = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function slugify(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/&amp;|&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
}

function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function unescHtml(s) {
  return String(s || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"');
}

function stripTags(s) {
  return unescHtml(String(s || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function resolvePageFile(urlPath) {
  let clean = String(urlPath || "/").split("?")[0].trim();
  if (!clean.startsWith("/")) clean = "/" + clean;
  if (clean.includes("..")) return null;
  if (clean === "/") return path.join(ROOT, "index.html");
  const trimmed = clean.replace(/^\/+|\/+$/g, "");
  if (trimmed.startsWith("admin") || trimmed.startsWith("data") || trimmed.startsWith("partials")) return null;
  const candidate = path.join(ROOT, trimmed, "index.html");
  if (fs.existsSync(candidate)) return candidate;
  const direct = path.join(ROOT, trimmed);
  if (direct.endsWith(".html") && fs.existsSync(direct)) return direct;
  return null;
}

function listAllHtmlPages() {
  const pages = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || ["node_modules", "admin", "data", "partials", "assets", "css", "js"].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name === "index.html") {
        const rel = path.relative(ROOT, dir).replace(/\\/g, "/");
        pages.push(rel ? `/${rel}/` : "/");
      }
    }
  }
  walk(ROOT);
  return pages.sort();
}

function parsePageSeoAndSections(html) {
  const getMeta = (attr, name) => {
    const re = new RegExp(`<meta\\s+[^>]*${attr}=["']${name}["'][^>]*content=["']([^"']*)["']`, "i");
    const m = html.match(re);
    if (m) return unescHtml(m[1]);
    const re2 = new RegExp(`<meta\\s+[^>]*content=["']([^"']*)["'][^>]*${attr}=["']${name}["']`, "i");
    const m2 = html.match(re2);
    return m2 ? unescHtml(m2[1]) : "";
  };
  const titleM = html.match(/<title>([\s\S]*?)<\/title>/i);
  const canonM = html.match(/<link\s+rel=["']canonical["']\s+href=["']([^"']*)["']/i);
  const ldM = html.match(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);

  const sections = [];
  const secRe = /<(section|main|article)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
  let m;
  let idx = 0;
  while ((m = secRe.exec(html)) !== null) {
    const inner = m[3];
    const hM = inner.match(/<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/i);
    const pM = inner.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const imgM = inner.match(/<img\s+[^>]*src=["']([^"']*)["'][^>]*>/i);
    const altM = imgM ? imgM[0].match(/alt=["']([^"']*)["']/i) : null;
    sections.push({
      index: idx++,
      tag: m[1].toLowerCase(),
      headingTag: hM ? hM[1].toLowerCase() : "h2",
      heading: hM ? stripTags(hM[3]) : "",
      text: pM ? stripTags(pM[1]) : "",
      image: imgM ? imgM[1] : "",
      imageAlt: altM ? unescHtml(altM[1]) : ""
    });
    if (idx >= 30) break;
  }

  const images = [];
  const allImgRe = /<img\s+[^>]*>/gi;
  let im;
  let imgIdx = 0;
  while ((im = allImgRe.exec(html)) !== null) {
    const srcM = im[0].match(/src=["']([^"']*)["']/i);
    const altM2 = im[0].match(/alt=["']([^"']*)["']/i);
    if (srcM) {
      images.push({ index: imgIdx++, src: srcM[1], alt: altM2 ? unescHtml(altM2[1]) : "" });
    }
    if (imgIdx >= 60) break;
  }

  return {
    title: titleM ? unescHtml(titleM[1]) : "",
    description: getMeta("name", "description"),
    canonical: canonM ? canonM[1] : "",
    robots: getMeta("name", "robots") || "index, follow",
    ogTitle: getMeta("property", "og:title"),
    ogDescription: getMeta("property", "og:description"),
    ogImage: getMeta("property", "og:image"),
    schemaJson: ldM ? ldM[1].trim() : "",
    sections,
    images
  };
}

function upsertMeta(html, attr, key, value) {
  const safeVal = escHtml(value);
  const re = new RegExp(`(<meta\\s+[^>]*${attr}=["']${key}["'][^>]*content=["'])([^"']*)(["'][^>]*>)`, "i");
  if (re.test(html)) {
    return html.replace(re, `$1${safeVal}$3`);
  }
  return html.replace("</head>", `  <meta ${attr}="${key}" content="${safeVal}" />\n</head>`);
}

function updatePageHtml(html, payload) {
  let out = html;
  if (typeof payload.title === "string") {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escHtml(payload.title)}</title>`);
  }
  if (typeof payload.description === "string") out = upsertMeta(out, "name", "description", payload.description);
  if (typeof payload.robots === "string") out = upsertMeta(out, "name", "robots", payload.robots);
  if (typeof payload.ogTitle === "string") out = upsertMeta(out, "property", "og:title", payload.ogTitle);
  if (typeof payload.ogDescription === "string") out = upsertMeta(out, "property", "og:description", payload.ogDescription);
  if (typeof payload.ogImage === "string") out = upsertMeta(out, "property", "og:image", payload.ogImage);

  if (typeof payload.canonical === "string") {
    const cre = /(<link\s+rel=["']canonical["']\s+href=["'])([^"']*)(["'][^>]*>)/i;
    if (cre.test(out)) {
      out = out.replace(cre, `$1${escHtml(payload.canonical)}$3`);
    } else {
      out = out.replace("</head>", `  <link rel="canonical" href="${escHtml(payload.canonical)}" />\n</head>`);
    }
  }

  if (typeof payload.schemaJson === "string" && payload.schemaJson.trim()) {
    const lre = /(<script\s+type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/i;
    if (lre.test(out)) {
      out = out.replace(lre, `$1${payload.schemaJson.trim()}$3`);
    } else {
      out = out.replace("</head>", `  <script type="application/ld+json">${payload.schemaJson.trim()}</script>\n</head>`);
    }
  }

  // Apply section edits, deletions, and additions
  if (Array.isArray(payload.sections)) {
    const deleteSet = new Set(payload.deletedIndices || []);
    const editMap = new Map();
    payload.sections.forEach((s) => {
      if (typeof s.index === "number" && s.index >= 0) editMap.set(s.index, s);
    });

    let curIdx = 0;
    out = out.replace(/<(section|main|article)\b([^>]*)>([\s\S]*?)<\/\1>/gi, (full, tag, attrs, inner) => {
      const myIdx = curIdx++;
      if (deleteSet.has(myIdx)) return "";
      const ed = editMap.get(myIdx);
      if (!ed) return full;
      let nextInner = inner;
      if (typeof ed.heading === "string" && ed.heading.trim()) {
        const nextTag = /^h[1-6]$/i.test(ed.headingTag || "") ? ed.headingTag.toLowerCase() : null;
        nextInner = nextInner.replace(/<(h[1-6])([^>]*)>([\s\S]*?)<\/\1>/i, (hf, oldT, hAttrs) => {
          const t = nextTag || oldT.toLowerCase();
          return `<${t}${hAttrs}>${escHtml(ed.heading)}</${t}>`;
        });
      }
      if (typeof ed.text === "string" && ed.text.trim()) {
        nextInner = nextInner.replace(/(<p[^>]*>)([\s\S]*?)(<\/p>)/i, `$1${escHtml(ed.text)}$3`);
      }
      if (typeof ed.image === "string" && ed.image.trim()) {
        nextInner = nextInner.replace(/(<img\s+[^>]*src=["'])([^"']*)(["'])/i, `$1${escHtml(ed.image)}$3`);
      }
      if (typeof ed.imageAlt === "string") {
        nextInner = nextInner.replace(/<img\s+[^>]*>/i, (imgTag) => {
          if (/alt=["'][^"']*["']/i.test(imgTag)) {
            return imgTag.replace(/alt=["'][^"']*["']/i, `alt="${escHtml(ed.imageAlt)}"`);
          }
          return imgTag.replace(/<img\s+/i, `<img alt="${escHtml(ed.imageAlt)}" `);
        });
      }
      return `<${tag}${attrs}>${nextInner}</${tag}>`;
    });

    // New sections appended before global footer
    const newSecs = payload.sections.filter((s) => s.isNew && (s.heading || s.text));
    if (newSecs.length) {
      const newHtml = newSecs.map((s) => {
        const hTag = /^h[1-6]$/i.test(s.headingTag || "") ? s.headingTag.toLowerCase() : "h2";
        const imgTag = s.image ? `<img src="${escHtml(s.image)}" alt="${escHtml(s.imageAlt || s.heading || "Sakina Travels")}" style="width:100%;max-height:360px;object-fit:cover;border-radius:18px;margin-bottom:18px;" loading="lazy" />` : "";
        return `\n  <section class="section">\n    <div class="container">\n      <div class="detail-box">\n        ${imgTag}\n        <${hTag}>${escHtml(s.heading || "")}</${hTag}>\n        <p>${escHtml(s.text || "")}</p>\n      </div>\n    </div>\n  </section>`;
      }).join("\n");
      if (out.includes('<div id="global-footer"></div>')) {
        out = out.replace('<div id="global-footer"></div>', `${newHtml}\n  <div id="global-footer"></div>`);
      }
    }
  }

  // Apply page-wide image src & alt text updates
  if (Array.isArray(payload.images) && payload.images.length) {
    const imgMap = new Map();
    payload.images.forEach((im) => {
      if (typeof im.index === "number") imgMap.set(im.index, im);
    });
    let curImgIdx = 0;
    out = out.replace(/<img\s+[^>]*>/gi, (imgTag) => {
      const ed = imgMap.get(curImgIdx++);
      if (!ed) return imgTag;
      let nextTag = imgTag;
      if (typeof ed.src === "string" && ed.src.trim()) {
        nextTag = nextTag.replace(/(src=["'])([^"']*)(["'])/i, `$1${escHtml(ed.src)}$3`);
      }
      if (typeof ed.alt === "string") {
        if (/alt=["'][^"']*["']/i.test(nextTag)) {
          nextTag = nextTag.replace(/alt=["'][^"']*["']/i, `alt="${escHtml(ed.alt)}"`);
        } else {
          nextTag = nextTag.replace(/<img\s+/i, `<img alt="${escHtml(ed.alt)}" `);
        }
      }
      return nextTag;
    });
  }
  return out;
}

function renderCareersHtml(jobs) {
  const cards = jobs.map((j) => `        <article class="service-card">
          <span class="service-badge">${escHtml(j.type)} • ${escHtml(j.location)}</span>
          <h2>${escHtml(j.title)}</h2>
          <p>${escHtml(j.summary)}</p>
          <a href="#apply-career" class="card-link" onclick="document.getElementById('careerRole').value='${escHtml(j.title)}'">Apply for Role →</a>
        </article>`).join("\n");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Careers at Sakina Travels — Abu Dhabi &amp; Dubai</title>
  <meta name="description" content="Join Sakina Travel LLC in Abu Dhabi &amp; Dubai. Explore open roles in travel consulting, visa documentation, and luxury hospitality." />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://www.sakinatravel.ae/careers/" />
  <link rel="icon" type="image/png" href="/assets/favicon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="Careers at Sakina Travels — Abu Dhabi &amp; Dubai" />
  <meta property="og:description" content="Join Sakina Travel LLC in Abu Dhabi &amp; Dubai." />
  <meta property="og:image" content="https://www.sakinatravel.ae/assets/logo-icon.webp" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body>
  <div id="global-header"></div>
  <section class="page-hero">
    <div class="container">
      <div class="breadcrumb"><a href="/">Home</a> / <span>Careers</span></div>
      <h1>Careers at Sakina Travels</h1>
      <p>Help travellers across the UAE turn stressful checklists into unforgettable memories.</p>
    </div>
  </section>
  <section class="section">
    <div class="container">
      <div class="services-grid" style="margin-bottom:48px;">
${cards}
      </div>
      <div class="legal-doc-card" id="apply-career" style="max-width:760px;margin:0 auto;">
        <h2>Apply Now</h2>
        <p style="margin-bottom:20px;">Submit your details below and our Abu Dhabi HR team will reach out.</p>
        <form id="careerApplyForm" class="contact-form" style="padding:0;box-shadow:none;border:none;">
          <div class="form-row">
            <div class="form-field"><label>Full Name</label><input id="cName" type="text" required placeholder="Your full name" /></div>
            <div class="form-field"><label>Email Address</label><input id="cEmail" type="email" required placeholder="you@example.com" /></div>
          </div>
          <div class="form-row">
            <div class="form-field"><label>Phone / WhatsApp</label><input id="cPhone" type="tel" required placeholder="+971 5X XXX XXXX" /></div>
            <div class="form-field"><label>Role Applying For</label><input id="careerRole" type="text" required placeholder="e.g. Travel Consultant" /></div>
          </div>
          <div class="form-field"><label>Experience / Portfolio Link</label><textarea id="cNotes" rows="3" placeholder="Tell us about your UAE travel/visa experience..."></textarea></div>
          <button type="submit" class="btn-primary" style="margin-top:12px;">Submit Application →</button>
          <p id="careerMsg" style="margin-top:12px;font-weight:600;color:var(--brand-deep);"></p>
        </form>
      </div>
    </div>
  </section>
  <div id="global-footer"></div>
  <script src="/js/subpage.js"></script>
  <script src="/js/layout.js"></script>
  <script>
    document.getElementById("careerApplyForm")?.addEventListener("submit", async function (e) {
      e.preventDefault();
      const msg = document.getElementById("careerMsg");
      try {
        const r = await fetch("/api/careers/apply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: document.getElementById("cName").value,
            email: document.getElementById("cEmail").value,
            phone: document.getElementById("cPhone").value,
            role: document.getElementById("careerRole").value,
            message: document.getElementById("cNotes").value
          })
        });
        if (r.ok) {
          msg.textContent = "Application received! Our Abu Dhabi team will contact you shortly.";
          e.target.reset();
        } else {
          msg.textContent = "Unable to submit right now. Please email info@sakinatravel.ae.";
        }
      } catch {
        msg.textContent = "Server offline. Please email info@sakinatravel.ae.";
      }
    });
  </script>
</body>
</html>`;
}

function buildBlogPostHtml({ title, slug, category, readTime, image, metaTitle, metaDesc, blocks }) {
  const dateStr = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const tocItems = [];
  const bodyBlocks = (blocks || []).map((b, i) => {
    const id = `sec-${i + 1}`;
    if (b.type === "heading") {
      tocItems.push(`<li><a href="#${id}">${escHtml(b.content)}</a></li>`);
      return `<div class="article-section-block" id="${id}"><h2>${escHtml(b.content)}</h2></div>`;
    }
    if (b.type === "paragraph") {
      return `<div class="article-section-block"><p>${escHtml(b.content)}</p></div>`;
    }
    if (b.type === "list") {
      const items = String(b.content || "").split("\n").filter(Boolean).map((x) => `<li>${escHtml(x)}</li>`).join("");
      return `<div class="article-takeaways"><ul>${items}</ul></div>`;
    }
    if (b.type === "image") {
      return `<div style="margin:20px 0;border-radius:18px;overflow:hidden;"><img src="${escHtml(b.content)}" alt="${escHtml(title)}" style="width:100%;max-height:420px;object-fit:cover;" loading="lazy" /></div>`;
    }
    if (b.type === "css") return `<style>${b.content}</style>`;
    if (b.type === "script") return `<script>${b.content}</script>`;
    if (b.type === "iframe") return `<div style="margin:20px 0;">${b.content}</div>`;
    if (b.type === "html") return `<div class="article-section-block">${b.content}</div>`;
    return "";
  }).join("\n        ");

  const tocHtml = tocItems.length
    ? `<nav class="article-toc" aria-label="Table of Contents"><div class="article-toc-title">Table of Contents</div><ol class="article-toc-list">${tocItems.join("")}</ol></nav>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(metaTitle || title)} — Sakina Travels Blog</title>
  <meta name="description" content="${escHtml(metaDesc || title)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://www.sakinatravel.ae/blog/${escHtml(slug)}/" />
  <link rel="icon" type="image/png" href="/assets/favicon.png" />
  <meta property="og:type" content="article" />
  <meta property="og:title" content="${escHtml(metaTitle || title)}" />
  <meta property="og:description" content="${escHtml(metaDesc || title)}" />
  <meta property="og:image" content="https://www.sakinatravel.ae${escHtml(image || "/assets/dubai-sunset.webp")}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body>
  <div id="global-header"></div>
  <section class="article-hero">
    <div class="container">
      <div class="article-hero-inner">
        <div class="breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / <span>${escHtml(category || "Travel Guide")}</span></div>
        <h1>${escHtml(title)}</h1>
        <div class="article-meta-bar">
          <span class="blog-cat-badge">${escHtml(category || "Travel Guide")}</span>
          <span>By Sakina Travel Editorial</span>
          <span>•</span>
          <span>${dateStr}</span>
          <span>•</span>
          <span>${escHtml(readTime || "4 min read")}</span>
        </div>
      </div>
      <div class="article-cover-wrap">
        <img src="${escHtml(image || "/assets/dubai-sunset.webp")}" alt="${escHtml(title)}" />
      </div>
    </div>
  </section>
  <section class="section" style="padding-top:28px;">
    <div class="container article-layout">
      <article class="article-body">
        ${tocHtml}
        ${bodyBlocks}
      </article>
      <aside class="sidebar-cta">
        <h3>Plan This With Sakina</h3>
        <p>Speak with our 24/7 Abu Dhabi &amp; Dubai travel concierge to book this experience.</p>
        <a href="/packages/" class="btn-primary" style="width:100%;justify-content:center;margin-bottom:12px;">Explore Packages</a>
        <a href="/contact/" class="btn-ghost" style="width:100%;justify-content:center;">Contact Our UAE Desk</a>
      </aside>
    </div>
  </section>
  <div id="global-footer"></div>
  <script src="/js/subpage.js"></script>
  <script src="/js/layout.js"></script>
</body>
</html>`;
}

function buildCatalogItemHtml({ type, title, slug, price, duration, location, image, description, highlights }) {
  const folder = type === "activity" ? "activities" : type === "package" ? "packages" : "hotels";
  const steps = (highlights || ["Instant Confirmation & Official Support", "Private UAE Transfers Available", "24/7 Concierge Care"]).map((h, i) =>
    `      <li><b>${i + 1}</b><h3>Highlight ${String(i + 1).padStart(2, "0")}</h3><p>${escHtml(h)}</p></li>`
  ).join("\n");
  const numPrice = Number(String(price || "150").replace(/[^0-9.]/g, "")) || 150;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escHtml(title)} — Sakina Travels</title>
  <meta name="description" content="${escHtml(description)}" />
  <meta name="robots" content="index, follow" />
  <link rel="canonical" href="https://www.sakinatravel.ae/${folder}/${escHtml(slug)}/" />
  <link rel="icon" type="image/png" href="/assets/favicon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${escHtml(title)} — Sakina Travels" />
  <meta property="og:description" content="${escHtml(description)}" />
  <meta property="og:image" content="https://www.sakinatravel.ae${escHtml(image || "/assets/dubai-sunset.webp")}" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css" />
</head>
<body>
  <div id="global-header"></div>
  <section class="beach-coastal-hero">
    <img src="${escHtml(image || "/assets/dubai-sunset.webp")}" alt="${escHtml(title)}" class="beach-hero-img" />
    <div class="beach-hero-scrim" aria-hidden="true"></div>
    <div class="container">
      <div class="beach-hero-content">
        <span class="beach-dash"></span>
        <h1>${escHtml(title)}</h1>
        <p>${escHtml(duration || location || "UAE")} • ${escHtml(price || "Custom Quote")} — ${escHtml(description)}</p>
        <a href="#activity-details" class="btn-beach-pill">Get the inside track <span>+</span></a>
      </div>
    </div>
    <svg class="beach-watercolor-edge" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#e7d6ba" opacity="0.72" d="M0,120 Q180,65 360,108 T720,92 T1080,115 T1440,75 L1440,160 L0,160 Z" />
      <path fill="#ffffff" d="M0,138 Q220,88 440,126 T880,108 T1260,132 T1440,102 L1440,160 L0,160 Z" />
    </svg>
  </section>
  <main id="activity-details" class="container detail-grid-wrap">
    <div class="detail-main">
      <h2>Highlights &amp; Experience</h2>
      <ol class="route-timeline" id="routeTimeline">
        <span class="route-line-fill" id="routeLine"></span>
${steps}
      </ol>
      <h2>What’s Included</h2>
      <ul class="inclusion-chips">
        <li>Official Confirmation</li>
        <li>Halal-Friendly Service</li>
        <li>24/7 UAE Concierge</li>
      </ul>
    </div>
    <aside class="booking-arch" id="book">
      <div class="booking-price">${escHtml(price || "Custom Quote")}<small>${escHtml(duration || location || "Sakina Travel LLC")}</small></div>
      <form id="bookingForm" data-price="${numPrice}" data-title="${escHtml(title)}">
        <label>Your name<input id="bookName" type="text" required placeholder="Full name" /></label>
        <label>Travel date<input id="bookDate" type="date" required /></label>
        <div class="booking-two">
          <label>Adults<input id="bookAdults" type="number" min="1" value="2" /></label>
          <label>Children<input id="bookChildren" type="number" min="0" value="0" /></label>
        </div>
        <div class="booking-total"><span>Total</span><strong id="bookTotal"></strong></div>
        <button type="submit" class="booking-btn">Send enquiry on WhatsApp</button>
        <p class="booking-msg" id="bookMsg" role="alert"></p>
      </form>
    </aside>
  </main>
  <div id="global-footer"></div>
  <script src="/js/subpage.js"></script>
  <script src="/js/detail-page.js"></script>
  <script src="/js/layout.js"></script>
</body>
</html>`;
}

function buildSpreadsheetXml(rows) {
  const cols = ["ID", "Type", "Date", "Name", "Phone", "Email", "Service/Role", "Message"];
  const headerCells = cols.map((c) => `<Cell ss:StyleID="hdr"><Data ss:Type="String">${escHtml(c)}</Data></Cell>`).join("");
  const dataRows = rows.map((r) => {
    const vals = [r.id || "", r.type || "lead", r.createdAt || "", r.name || "", r.phone || "", r.email || "", r.service || r.role || "", r.message || ""];
    return "<Row>" + vals.map((v) => `<Cell><Data ss:Type="String">${escHtml(v)}</Data></Cell>`).join("") + "</Row>";
  }).join("\n");

  return `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="hdr"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#261147" ss:Pattern="Solid"/></Style>
 </Styles>
 <Worksheet ss:Name="Sakina Submissions">
  <Table>
   <Row>${headerCells}</Row>
   ${dataRows}
  </Table>
 </Worksheet>
</Workbook>`;
}

function generateSitemapXml() {
  const pages = listAllHtmlPages();
  const urls = pages.map((p) => {
    const prio = p === "/" ? "1.0" : p.split("/").filter(Boolean).length === 1 ? "0.85" : "0.7";
    return `  <url>\n    <loc>https://www.sakinatravel.ae${p}</loc>\n    <priority>${prio}</priority>\n  </url>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

async function handleRequest(req, res) {
  ensureDirs();
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);
  const ip = (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "local").split(",")[0].trim();

  // Security headers for Admin
  const adminHeaders = (pathname.startsWith("/admin") || pathname.startsWith("/api/admin"))
    ? { "X-Robots-Tag": "noindex, nofollow" }
    : {};

  // Block sensitive server/data paths
  if (pathname.startsWith("/data") || pathname === "/server.js" || pathname === "/package.json") {
    res.writeHead(403, { "Content-Type": "text/plain" });
    return res.end("Forbidden");
  }

  // Public Health & Tracking
  if (pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, { ok: true, status: "online", env: IS_VERCEL ? "Vercel" : `Port ${PORT}`, port: PORT, time: new Date().toISOString() });
  }
  if (pathname === "/api/tracking" && req.method === "GET") {
    return sendJson(res, 200, readJson(TRACKING_FILE, { headScripts: "", bodyScripts: "" }));
  }

  // Public Lead & Career Submissions
  if ((pathname === "/api/leads" || pathname === "/api/careers/apply") && req.method === "POST") {
    try {
      const body = await readBody(req);
      const entry = {
        id: "SUB-" + Date.now(),
        type: pathname.includes("careers") ? "career" : "lead",
        name: String(body.name || "").slice(0, 120),
        email: String(body.email || "").slice(0, 120),
        phone: String(body.phone || "").slice(0, 60),
        service: String(body.service || "").slice(0, 120),
        role: String(body.role || "").slice(0, 120),
        message: String(body.message || "").slice(0, 2500),
        createdAt: new Date().toISOString()
      };
      const list = readJson(SUBMISSIONS_FILE, []);
      list.unshift(entry);
      writeJson(SUBMISSIONS_FILE, list);

      const targetEmail = process.env.ENQUIRY_EMAIL || "info@sakinatravel.ae";
      let emailDispatched = false;
      if (process.env.RESEND_API_KEY && typeof fetch === "function") {
        try {
          const mailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              from: process.env.RESEND_FROM || "Sakina Travels Website <onboarding@resend.dev>",
              to: [targetEmail],
              reply_to: entry.email || undefined,
              subject: `[Sakina Travels] New ${entry.service || entry.type} from ${entry.name || "Website Guest"}`,
              text: [
                `Reference: ${entry.id}`,
                `Name: ${entry.name}`,
                `Email: ${entry.email}`,
                `Phone / WhatsApp: ${entry.phone}`,
                `Service / Package: ${entry.service || entry.role}`,
                `Details / Requirements:\n${entry.message}`,
                `Submitted At: ${entry.createdAt}`
              ].join("\n\n")
            })
          });
          emailDispatched = mailRes.ok;
        } catch {
          emailDispatched = false;
        }
      }
      return sendJson(res, 201, { ok: true, id: entry.id, targetEmail, emailDispatched });
    } catch (e) {
      return sendJson(res, 400, { error: e.message });
    }
  }

  // Admin Auth Routes
  if (pathname === "/api/admin/session" && req.method === "GET") {
    return sendJson(res, 200, { authenticated: isAuthenticated(req) }, adminHeaders);
  }

  if (pathname === "/api/admin/login" && req.method === "POST") {
    const rec = loginAttempts.get(ip) || { count: 0, lockedUntil: 0 };
    if (Date.now() < rec.lockedUntil) {
      const waitSec = Math.ceil((rec.lockedUntil - Date.now()) / 1000);
      return sendJson(res, 429, { error: `Too many failed patterns. Locked for ${waitSec}s.` }, adminHeaders);
    }
    try {
      const { pattern } = await readBody(req);
      const auth = readJson(AUTH_FILE, null);
      if (!auth || !verifyPattern(pattern, auth)) {
        rec.count += 1;
        if (rec.count >= 5) {
          rec.lockedUntil = Date.now() + 5 * 60 * 1000;
          rec.count = 0;
        }
        loginAttempts.set(ip, rec);
        return sendJson(res, 401, { error: "Invalid pattern. Please try again." }, adminHeaders);
      }
      loginAttempts.delete(ip);
      const token = signToken({ role: "admin", exp: Date.now() + 12 * 60 * 60 * 1000 }, auth.secret);
      return sendJson(res, 200, { ok: true }, {
        ...adminHeaders,
        "Set-Cookie": `sakina_admin_sid=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=43200`
      });
    } catch (e) {
      return sendJson(res, 400, { error: e.message }, adminHeaders);
    }
  }

  if (pathname === "/api/admin/logout" && req.method === "POST") {
    return sendJson(res, 200, { ok: true }, {
      ...adminHeaders,
      "Set-Cookie": "sakina_admin_sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"
    });
  }

  // Protected /api/admin/* Gate
  if (pathname.startsWith("/api/admin/")) {
    if (!isAuthenticated(req)) {
      return sendJson(res, 401, { error: "Unauthorized — Pattern Lock required" }, adminHeaders);
    }

    try {
      if (pathname === "/api/admin/change-pattern" && req.method === "POST") {
        const { currentPattern, newPattern } = await readBody(req);
        const auth = readJson(AUTH_FILE, null);
        if (!verifyPattern(currentPattern, auth)) return sendJson(res, 400, { error: "Current pattern incorrect" }, adminHeaders);
        if (typeof newPattern !== "string" || newPattern.split("-").length < 4) return sendJson(res, 400, { error: "New pattern must connect at least 4 dots" }, adminHeaders);
        const salt = crypto.randomBytes(16).toString("hex");
        const hash = crypto.scryptSync(newPattern, salt, 64).toString("hex");
        writeJson(AUTH_FILE, { ...auth, salt, hash, updatedAt: new Date().toISOString() });
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/pages" && req.method === "GET") {
        return sendJson(res, 200, { pages: listAllHtmlPages() }, adminHeaders);
      }

      if (pathname === "/api/admin/page" && req.method === "GET") {
        const file = resolvePageFile(urlObj.searchParams.get("path"));
        if (!file) return sendJson(res, 404, { error: "Page not found" }, adminHeaders);
        const html = fs.readFileSync(file, "utf8");
        return sendJson(res, 200, parsePageSeoAndSections(html), adminHeaders);
      }

      if (pathname === "/api/admin/page" && req.method === "POST") {
        const body = await readBody(req);
        const file = resolvePageFile(body.path);
        if (!file) return sendJson(res, 404, { error: "Page not found" }, adminHeaders);
        const updated = updatePageHtml(fs.readFileSync(file, "utf8"), body);
        safeWriteFile(file, updated);
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/upload" && req.method === "POST") {
        const { filename, dataUrl } = await readBody(req);
        const m = String(dataUrl || "").match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
        if (!m) return sendJson(res, 400, { error: "Invalid image format (PNG/JPG/WEBP only)" }, adminHeaders);
        const ext = m[1].toLowerCase() === "jpeg" ? "jpg" : m[1].toLowerCase();
        const safe = slugify(path.basename(filename || "image", path.extname(filename || "")));
        const outName = `${Date.now()}-${safe}.${ext}`;
        fs.writeFileSync(path.join(UPLOAD_DIR, outName), Buffer.from(m[2], "base64"));
        return sendJson(res, 200, { url: `/assets/uploads/${outName}` }, adminHeaders);
      }

      if (pathname === "/api/admin/faqs" && req.method === "GET") {
        const file = resolvePageFile(urlObj.searchParams.get("path") || "/");
        if (!file) return sendJson(res, 404, { error: "Page not found" }, adminHeaders);
        const html = fs.readFileSync(file, "utf8");
        const faqs = [];
        const re = /<article\s+class=["'](?:faq-card|faq-phys-card)["'][^>]*>[\s\S]*?<h3[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<p[^>]*>([\s\S]*?)<\/p>[\s\S]*?<\/article>/gi;
        let m;
        while ((m = re.exec(html)) !== null) {
          faqs.push({ q: stripTags(m[1]), a: stripTags(m[2]) });
        }
        return sendJson(res, 200, { faqs }, adminHeaders);
      }

      if (pathname === "/api/admin/faqs" && req.method === "POST") {
        const { path: pagePath, faqs } = await readBody(req);
        const file = resolvePageFile(pagePath || "/");
        if (!file) return sendJson(res, 404, { error: "Page not found" }, adminHeaders);
        let html = fs.readFileSync(file, "utf8");
        const physRe = /(<div\s+class=["']faq-physics-hint["'][\s\S]*?<\/div>)([\s\S]*?)(<\/div>\s*<\/section>)/i;
        const gridRe = /(<div\s+class=["']faq-grid["'][^>]*>)([\s\S]*?)(<\/div>\s*<\/div>\s*<\/section>)/i;
        if (physRe.test(html)) {
          const physCards = (faqs || []).map((f) => `        <article class="faq-phys-card">\n          <h3>${escHtml(f.q)}</h3>\n          <p>${escHtml(f.a)}</p>\n        </article>`).join("\n\n");
          html = html.replace(physRe, `$1\n\n${physCards}\n      $3`);
          safeWriteFile(file, html);
          return sendJson(res, 200, { ok: true }, adminHeaders);
        }
        if (gridRe.test(html)) {
          const cards = (faqs || []).map((f) => `          <article class="faq-card">\n            <h3>${escHtml(f.q)}</h3>\n            <p>${escHtml(f.a)}</p>\n          </article>`).join("\n");
          html = html.replace(gridRe, `$1\n${cards}\n        $3`);
          safeWriteFile(file, html);
          return sendJson(res, 200, { ok: true }, adminHeaders);
        }
        return sendJson(res, 400, { error: "Selected page does not have an FAQ section" }, adminHeaders);
      }

      if (pathname === "/api/admin/catalog" && req.method === "GET") {
        const items = [];
        for (const [type, folder] of [["activity", "activities"], ["package", "packages"], ["hotel", "hotels"]]) {
          const dir = path.join(ROOT, folder);
          if (!fs.existsSync(dir)) continue;
          for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
            if (!d.isDirectory()) continue;
            const idx = path.join(dir, d.name, "index.html");
            if (!fs.existsSync(idx)) continue;
            const h = fs.readFileSync(idx, "utf8");
            const h1 = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
            items.push({ type, slug: d.name, url: `/${folder}/${d.name}/`, title: h1 ? stripTags(h1[1]) : d.name });
          }
        }
        return sendJson(res, 200, { items }, adminHeaders);
      }

      if (pathname === "/api/admin/catalog" && req.method === "POST") {
        const body = await readBody(req);
        const folder = body.type === "activity" ? "activities" : body.type === "package" ? "packages" : "hotels";
        const slug = slugify(body.slug || body.title);
        const dir = path.join(ROOT, folder, slug);
        safeWriteFile(path.join(dir, "index.html"), buildCatalogItemHtml({ ...body, slug }));
        return sendJson(res, 201, { ok: true, url: `/${folder}/${slug}/` }, adminHeaders);
      }

      if (pathname === "/api/admin/catalog" && req.method === "DELETE") {
        const { type, slug } = await readBody(req);
        const folder = type === "activity" ? "activities" : type === "package" ? "packages" : "hotels";
        const dir = path.join(ROOT, folder, slugify(slug));
        if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/blog" && req.method === "GET") {
        const slug = slugify(urlObj.searchParams.get("slug") || "");
        const idx = path.join(ROOT, "blog", slug, "index.html");
        if (!fs.existsSync(idx)) return sendJson(res, 404, { error: "Blog not found" }, adminHeaders);
        const h = fs.readFileSync(idx, "utf8");
        const titleM = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
        const metaTM = h.match(/<title>([\s\S]*?)<\/title>/i);
        const metaDM = h.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
        const catM = h.match(/<span\s+class=["']blog-cat-badge["'][^>]*>([\s\S]*?)<\/span>/i);
        const imgM = h.match(/<div\s+class=["']article-cover-wrap["'][^>]*>[\s\S]*?<img\s+[^>]*src=["']([^"']*)["']/i);
        const blocks = [];
        const artM = h.match(/<article\s+class=["']article-body["'][^>]*>([\s\S]*?)<\/article>/i);
        const artHtml = artM ? artM[1] : h;
        const secRe = /<div\s+class=["']article-section-block["'][^>]*>([\s\S]*?)<\/div>/gi;
        let sm;
        while ((sm = secRe.exec(artHtml)) !== null) {
          const inner = sm[1];
          const hm = inner.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
          const pm = inner.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
          if (hm) blocks.push({ type: "heading", content: stripTags(hm[1]) });
          if (pm) blocks.push({ type: "paragraph", content: stripTags(pm[1]) });
          if (!hm && !pm && inner.trim()) blocks.push({ type: "html", content: inner.trim() });
        }
        return sendJson(res, 200, {
          slug,
          title: titleM ? stripTags(titleM[1]) : slug,
          category: catM ? stripTags(catM[1]) : "Dubai Guide",
          readTime: "4 min read",
          image: imgM ? imgM[1] : "/assets/dubai-sunset.webp",
          metaTitle: metaTM ? unescHtml(metaTM[1]).replace(/\s*—\s*Sakina Travels Blog$/i, "") : "",
          metaDesc: metaDM ? unescHtml(metaDM[1]) : "",
          blocks
        }, adminHeaders);
      }

      if (pathname === "/api/admin/blogs" && req.method === "GET") {
        const dir = path.join(ROOT, "blog");
        const blogs = [];
        for (const d of fs.readdirSync(dir, { withFileTypes: true })) {
          if (!d.isDirectory()) continue;
          const idx = path.join(dir, d.name, "index.html");
          if (!fs.existsSync(idx)) continue;
          const h = fs.readFileSync(idx, "utf8");
          const h1 = h.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
          blogs.push({ slug: d.name, url: `/blog/${d.name}/`, title: h1 ? stripTags(h1[1]) : d.name });
        }
        return sendJson(res, 200, { blogs }, adminHeaders);
      }

      if (pathname === "/api/admin/blogs" && req.method === "POST") {
        const body = await readBody(req);
        const slug = slugify(body.slug || body.title);
        const dir = path.join(ROOT, "blog", slug);
        safeWriteFile(path.join(dir, "index.html"), buildBlogPostHtml({ ...body, slug }));

        // Prepend card to /blog/index.html if not already present
        const blogIdx = path.join(ROOT, "blog", "index.html");
        if (fs.existsSync(blogIdx)) {
          let bHtml = fs.readFileSync(blogIdx, "utf8");
          if (!bHtml.includes(`/blog/${slug}/`)) {
            const card = `\n        <article class="blog-journal-card" data-cat="${escHtml(body.category || "Travel Guide")}">\n          <div class="blog-journal-media">\n            <img src="${escHtml(body.image || "/assets/dubai-sunset.webp")}" alt="${escHtml(body.title)}" loading="lazy" />\n            <span class="blog-cat-badge">${escHtml(body.category || "Travel Guide")}</span>\n          </div>\n          <div class="blog-journal-body">\n            <span class="blog-journal-meta">New • ${escHtml(body.readTime || "4 min read")}</span>\n            <h3>${escHtml(body.title)}</h3>\n            <p>${escHtml(body.metaDesc || body.title)}</p>\n            <a href="/blog/${slug}/" class="card-link">Read Full Article →</a>\n          </div>\n        </article>`;
            bHtml = bHtml.replace('<div class="blog-journal-grid" id="blogJournalGrid">', `<div class="blog-journal-grid" id="blogJournalGrid">${card}`);
            safeWriteFile(blogIdx, bHtml);
          }
        }
        return sendJson(res, 201, { ok: true, url: `/blog/${slug}/` }, adminHeaders);
      }

      if (pathname === "/api/admin/blogs" && req.method === "DELETE") {
        const { slug } = await readBody(req);
        const safeSlug = slugify(slug);
        const dir = path.join(ROOT, "blog", safeSlug);
        if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
        const blogIdx = path.join(ROOT, "blog", "index.html");
        if (fs.existsSync(blogIdx)) {
          let bHtml = fs.readFileSync(blogIdx, "utf8");
          const cardRe = new RegExp(`\\s*<article[^>]*>[\\s\\S]*?/blog/${safeSlug}/[\\s\\S]*?</article>`, "gi");
          bHtml = bHtml.replace(cardRe, "");
          safeWriteFile(blogIdx, bHtml);
        }
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/partials" && req.method === "GET") {
        return sendJson(res, 200, {
          header: fs.readFileSync(path.join(ROOT, "partials", "header.html"), "utf8"),
          footer: fs.readFileSync(path.join(ROOT, "partials", "footer.html"), "utf8")
        }, adminHeaders);
      }

      if (pathname === "/api/admin/partials" && req.method === "POST") {
        const { header, footer } = await readBody(req);
        if (typeof header === "string") safeWriteFile(path.join(ROOT, "partials", "header.html"), header);
        if (typeof footer === "string") safeWriteFile(path.join(ROOT, "partials", "footer.html"), footer);
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/careers" && req.method === "GET") {
        return sendJson(res, 200, { jobs: readJson(CAREERS_FILE, []) }, adminHeaders);
      }

      if (pathname === "/api/admin/careers" && req.method === "POST") {
        const { jobs } = await readBody(req);
        writeJson(CAREERS_FILE, jobs || []);
        const cDir = path.join(ROOT, "careers");
        safeWriteFile(path.join(cDir, "index.html"), renderCareersHtml(jobs || []));
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/submissions" && req.method === "GET") {
        return sendJson(res, 200, { submissions: readJson(SUBMISSIONS_FILE, []) }, adminHeaders);
      }

      if (pathname === "/api/admin/submissions" && req.method === "DELETE") {
        const { id } = await readBody(req);
        const list = readJson(SUBMISSIONS_FILE, []).filter((s) => s.id !== id);
        writeJson(SUBMISSIONS_FILE, list);
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/submissions/export" && req.method === "GET") {
        const type = urlObj.searchParams.get("type") || "all";
        let list = readJson(SUBMISSIONS_FILE, []);
        if (type === "lead" || type === "career") list = list.filter((s) => s.type === type);
        const xml = buildSpreadsheetXml(list);
        res.writeHead(200, {
          ...adminHeaders,
          "Content-Type": "application/vnd.ms-excel; charset=utf-8",
          "Content-Disposition": `attachment; filename="sakina-${type}-submissions.xls"`
        });
        return res.end(xml);
      }

      if (pathname === "/api/admin/seo-files" && req.method === "GET") {
        return sendJson(res, 200, {
          tracking: readJson(TRACKING_FILE, { headScripts: "", bodyScripts: "" }),
          robots: fs.existsSync(path.join(ROOT, "robots.txt")) ? fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8") : "",
          sitemap: fs.existsSync(path.join(ROOT, "sitemap.xml")) ? fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8") : ""
        }, adminHeaders);
      }

      if (pathname === "/api/admin/seo-files" && req.method === "POST") {
        const body = await readBody(req);
        if (body.tracking) writeJson(TRACKING_FILE, body.tracking);
        if (typeof body.robots === "string") safeWriteFile(path.join(ROOT, "robots.txt"), body.robots);
        if (typeof body.sitemap === "string") safeWriteFile(path.join(ROOT, "sitemap.xml"), body.sitemap);
        return sendJson(res, 200, { ok: true }, adminHeaders);
      }

      if (pathname === "/api/admin/sitemap/generate" && req.method === "POST") {
        const xml = generateSitemapXml();
        safeWriteFile(path.join(ROOT, "sitemap.xml"), xml);
        return sendJson(res, 200, { ok: true, sitemap: xml }, adminHeaders);
      }

      return sendJson(res, 404, { error: "API route not found" }, adminHeaders);
    } catch (err) {
      return sendJson(res, 500, { error: err.message }, adminHeaders);
    }
  }

  // Static File Serving (Clean Slugs)
  let filePath = path.join(ROOT, pathname === "/" ? "index.html" : pathname);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, "index.html");
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    return res.end("<h1>404 — Page Not Found</h1><p><a href='/'>Return to Sakina Travels</a></p>");
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    ...adminHeaders
  });
  fs.createReadStream(filePath).pipe(res);
}

if (require.main === module) {
  http.createServer(handleRequest).listen(PORT, () => {
    console.log(`Sakina Travels Secure CMS running at http://localhost:${PORT}`);
  });
}

module.exports = handleRequest;
