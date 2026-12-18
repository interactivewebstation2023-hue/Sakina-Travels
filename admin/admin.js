/* =========================================================
   SAKINA TRAVELS — ADMIN CMS & 3x3 PATTERN LOCK CLIENT
   - Zero secrets stored client-side; all auth verified by server
   ========================================================= */
(function () {
  const lockGate = document.getElementById("lockGate");
  const adminApp = document.getElementById("adminApp");
  const lockStatus = document.getElementById("lockStatus");
  const patternWrap = document.getElementById("patternWrap");
  const canvas = document.getElementById("patternCanvas");
  const ctx = canvas.getContext("2d");
  const toastEl = document.getElementById("toast");

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    setTimeout(() => toastEl.classList.remove("show"), 3000);
  }

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      ...opts
    });
    if (res.status === 401 && url !== "/api/admin/login") {
      showLock();
      throw new Error("Session expired. Please unlock again.");
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }

  // Server Health Poller
  async function checkHealth() {
    const dots = [document.getElementById("gateServerDot"), document.getElementById("serverDot")];
    const texts = [document.getElementById("gateServerText"), document.getElementById("serverText")];
    try {
      const h = await fetch("/api/health").then((r) => r.json());
      dots.forEach((d) => { if (d) { d.className = "status-dot online"; } });
      texts.forEach((t) => { if (t) t.textContent = `Server Online (${h.env || "Port " + h.port})`; });
    } catch {
      dots.forEach((d) => { if (d) { d.className = "status-dot offline"; } });
      texts.forEach((t) => { if (t) t.textContent = "Server Offline — Run npm start"; });
    }
  }
  checkHealth();
  setInterval(checkHealth, 15000);

  // 3x3 Pattern Lock Canvas
  const dots = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      dots.push({ id: r * 3 + c + 1, x: 56 + c * 84, y: 56 + r * 84 });
    }
  }
  let drawing = false;
  let seq = [];
  let pointerPos = null;

  function drawPattern(errorMode = false) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (seq.length > 0) {
      ctx.beginPath();
      seq.forEach((id, i) => {
        const d = dots[id - 1];
        if (i === 0) ctx.moveTo(d.x, d.y);
        else ctx.lineTo(d.x, d.y);
      });
      if (drawing && pointerPos) ctx.lineTo(pointerPos.x, pointerPos.y);
      ctx.strokeStyle = errorMode ? "#dc2626" : "#5a2d9c";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    dots.forEach((d) => {
      const active = seq.includes(d.id);
      ctx.beginPath();
      ctx.arc(d.x, d.y, active ? 18 : 13, 0, Math.PI * 2);
      ctx.fillStyle = active ? (errorMode ? "rgba(220,38,38,0.16)" : "rgba(90,45,156,0.16)") : "#ffffff";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = active ? (errorMode ? "#dc2626" : "#5a2d9c") : "rgba(90,45,156,0.28)";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = active ? (errorMode ? "#dc2626" : "#d14d9b") : "#261147";
      ctx.fill();
    });
  }
  drawPattern();

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  }

  function hitTest(pos) {
    for (const d of dots) {
      if (Math.hypot(pos.x - d.x, pos.y - d.y) < 26 && !seq.includes(d.id)) {
        seq.push(d.id);
      }
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    drawing = true;
    seq = [];
    lockStatus.textContent = "";
    pointerPos = getCanvasCoords(e);
    hitTest(pointerPos);
    drawPattern();
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!drawing) return;
    pointerPos = getCanvasCoords(e);
    hitTest(pointerPos);
    drawPattern();
  });

  async function finishPattern() {
    if (!drawing) return;
    drawing = false;
    pointerPos = null;
    if (seq.length < 4) {
      lockStatus.textContent = "Connect at least 4 dots.";
      seq = [];
      drawPattern();
      return;
    }
    const patternStr = seq.join("-");
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify({ pattern: patternStr }) });
      seq = [];
      drawPattern();
      showAdmin();
    } catch (err) {
      lockStatus.textContent = err.message;
      drawPattern(true);
      patternWrap.classList.add("shake");
      setTimeout(() => {
        patternWrap.classList.remove("shake");
        seq = [];
        drawPattern();
      }, 450);
    }
  }

  window.addEventListener("pointerup", finishPattern);

  function showLock() {
    lockGate.hidden = false;
    lockGate.style.display = "grid";
    adminApp.hidden = true;
    adminApp.style.display = "none";
  }

  async function showAdmin() {
    lockGate.hidden = true;
    lockGate.style.display = "none";
    adminApp.hidden = false;
    adminApp.style.display = "block";
    await initDashboard();
  }

  // Strict Lock Policy: ALWAYS lock on page load / refresh, and clear server session on leave
  showLock();
  fetch("/api/admin/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});

  window.addEventListener("pagehide", () => {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/admin/logout");
    } else {
      fetch("/api/admin/logout", { method: "POST", credentials: "same-origin", keepalive: true }).catch(() => {});
    }
  });

  // Logout
  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await api("/api/admin/logout", { method: "POST" });
    showLock();
    toast("Logged out securely");
  });

  // Tab switching
  document.getElementById("adminTabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab-btn");
    if (!btn) return;
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("is-active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("is-active"));
    btn.classList.add("is-active");
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add("is-active");
  });

  // Pattern Change Modal
  const pModal = document.getElementById("patternModal");
  document.getElementById("openPatternModalBtn").onclick = () => { pModal.hidden = false; };
  document.getElementById("closePatternModalBtn").onclick = () => { pModal.hidden = true; };
  document.getElementById("savePatternBtn").onclick = async () => {
    try {
      await api("/api/admin/change-pattern", {
        method: "POST",
        body: JSON.stringify({
          currentPattern: document.getElementById("curPatternInput").value.trim(),
          newPattern: document.getElementById("newPatternInput").value.trim()
        })
      });
      pModal.hidden = true;
      toast("Pattern Lock updated!");
    } catch (e) {
      toast(e.message);
    }
  };

  // Upload helper
  async function uploadFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const r = await api("/api/admin/upload", {
            method: "POST",
            body: JSON.stringify({ filename: file.name, dataUrl: reader.result })
          });
          resolve(r.url);
        } catch (err) { reject(err); }
      };
      reader.readAsDataURL(file);
    });
  }

  // State
  let currentSections = [];
  let currentPageImages = [];
  let deletedIndices = [];
  let currentFaqs = [];
  let blogBlocks = [];
  let editingBlogSlug = null;
  let currentJobs = [];

  async function initDashboard() {
    await Promise.allSettled([loadPages(), loadCatalog(), loadFaqs("/"), loadBlogs(), loadPartials(), loadCareers(), loadSubmissions(), loadSeoFiles()]);
  }

  // 1. SEO & CONTENT
  async function loadPages() {
    const { pages } = await api("/api/admin/pages");
    const sel = document.getElementById("seoPageSelect");
    sel.innerHTML = pages.map((p) => `<option value="${p}">${p}</option>`).join("");
    await loadPageData(sel.value);
  }

  async function loadPageData(pagePath) {
    const data = await api(`/api/admin/page?path=${encodeURIComponent(pagePath)}`);
    document.getElementById("seoTitle").value = data.title || "";
    document.getElementById("seoDesc").value = data.description || "";
    updateDescCounter();
    document.getElementById("seoCanonical").value = data.canonical || "";
    document.getElementById("seoRobots").value = data.robots || "index, follow";
    document.getElementById("seoOgTitle").value = data.ogTitle || "";
    document.getElementById("seoOgDesc").value = data.ogDescription || "";
    document.getElementById("seoOgImage").value = data.ogImage || "";
    document.getElementById("seoSchema").value = data.schemaJson || "";
    currentSections = data.sections || [];
    currentPageImages = data.images || [];
    deletedIndices = [];
    renderSections();
    renderPageImages();
  }

  function updateDescCounter() {
    const len = document.getElementById("seoDesc").value.length;
    const el = document.getElementById("descCounter");
    el.textContent = `${len} / 160`;
    el.style.color = len > 160 ? "#dc2626" : len >= 120 ? "#16a34a" : "#5a2d9c";
  }
  document.getElementById("seoDesc").addEventListener("input", updateDescCounter);
  document.getElementById("seoPageSelect").addEventListener("change", (e) => loadPageData(e.target.value));

  document.getElementById("formatSchemaBtn").addEventListener("click", () => {
    const el = document.getElementById("seoSchema");
    try {
      el.value = JSON.stringify(JSON.parse(el.value), null, 2);
      toast("JSON-LD formatted");
    } catch {
      toast("Invalid JSON in Schema editor");
    }
  });

  function renderSections() {
    const wrap = document.getElementById("sectionsList");
    wrap.innerHTML = currentSections.map((s, i) => `
      <div class="sub-card" data-i="${i}">
        <div class="sub-card-head">
          <strong>${s.isNew ? "New Section" : `Section #${s.index + 1} (&lt;${s.tag}&gt;)`}</strong>
          <button type="button" class="btn-danger btn-sm del-sec-btn">Delete Section</button>
        </div>
        <div class="grid-2-tight">
          <label>Heading Tag
            <select class="sec-htag">
              ${["h1", "h2", "h3", "h4", "h5", "h6"].map((t) => `<option value="${t}" ${(s.headingTag || "h2") === t ? "selected" : ""}>&lt;${t.toUpperCase()}&gt;</option>`).join("")}
            </select>
          </label>
          <label>Heading Text<input type="text" class="sec-h" value="${(s.heading || "").replace(/"/g, "&quot;")}" /></label>
        </div>
        <label>Text / Paragraph<textarea rows="2" class="sec-p">${s.text || ""}</textarea></label>
        <div class="grid-2-tight">
          <label>Image URL or Upload
            <div class="upload-row">
              <input type="text" class="sec-img" value="${(s.image || "").replace(/"/g, "&quot;")}" />
              <input type="file" accept="image/*" class="sec-file" />
            </div>
          </label>
          <label>Image Alt Text<input type="text" class="sec-alt" value="${(s.imageAlt || "").replace(/"/g, "&quot;")}" placeholder="Describe image for SEO" /></label>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll(".sub-card").forEach((card, i) => {
      card.querySelector(".sec-htag").onchange = (e) => { currentSections[i].headingTag = e.target.value; };
      card.querySelector(".sec-h").oninput = (e) => { currentSections[i].heading = e.target.value; };
      card.querySelector(".sec-p").oninput = (e) => { currentSections[i].text = e.target.value; };
      card.querySelector(".sec-img").oninput = (e) => { currentSections[i].image = e.target.value; };
      card.querySelector(".sec-alt").oninput = (e) => { currentSections[i].imageAlt = e.target.value; };
      card.querySelector(".sec-file").onchange = async (e) => {
        if (!e.target.files[0]) return;
        const url = await uploadFile(e.target.files[0]);
        currentSections[i].image = url;
        card.querySelector(".sec-img").value = url;
        toast("Image uploaded!");
      };
      card.querySelector(".del-sec-btn").onclick = () => {
        if (typeof currentSections[i].index === "number" && !currentSections[i].isNew) {
          deletedIndices.push(currentSections[i].index);
        }
        currentSections.splice(i, 1);
        renderSections();
      };
    });
  }

  function renderPageImages() {
    const wrap = document.getElementById("pageImagesList");
    if (!wrap) return;
    if (!currentPageImages.length) {
      wrap.innerHTML = "<p style='color:var(--muted);font-size:0.88rem;'>No &lt;img&gt; elements found on this page.</p>";
      return;
    }
    wrap.innerHTML = currentPageImages.map((im, i) => `
      <div class="sub-card" data-im="${i}">
        <div class="sub-card-head">
          <strong>Image #${im.index + 1}</strong>
          <img src="${im.src}" alt="" style="width:64px;height:40px;object-fit:cover;border-radius:8px;border:1px solid var(--border);" />
        </div>
        <div class="grid-2-tight">
          <label>Image URL or Upload
            <div class="upload-row">
              <input type="text" class="pi-src" value="${(im.src || "").replace(/"/g, "&quot;")}" />
              <input type="file" accept="image/*" class="pi-file" />
            </div>
          </label>
          <label>Alt Text (SEO)<input type="text" class="pi-alt" value="${(im.alt || "").replace(/"/g, "&quot;")}" placeholder="Descriptive alt text" /></label>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll(".sub-card").forEach((card, i) => {
      card.querySelector(".pi-src").oninput = (e) => { currentPageImages[i].src = e.target.value; };
      card.querySelector(".pi-alt").oninput = (e) => { currentPageImages[i].alt = e.target.value; };
      card.querySelector(".pi-file").onchange = async (e) => {
        if (!e.target.files[0]) return;
        const url = await uploadFile(e.target.files[0]);
        currentPageImages[i].src = url;
        card.querySelector(".pi-src").value = url;
        toast("Image uploaded!");
      };
    });
  }

  document.getElementById("addSectionBtn").onclick = () => {
    currentSections.push({ isNew: true, tag: "section", headingTag: "h2", heading: "", text: "", image: "", imageAlt: "" });
    renderSections();
  };

  document.getElementById("savePageBtn").onclick = async () => {
    try {
      await api("/api/admin/page", {
        method: "POST",
        body: JSON.stringify({
          path: document.getElementById("seoPageSelect").value,
          title: document.getElementById("seoTitle").value,
          description: document.getElementById("seoDesc").value,
          canonical: document.getElementById("seoCanonical").value,
          robots: document.getElementById("seoRobots").value,
          ogTitle: document.getElementById("seoOgTitle").value,
          ogDescription: document.getElementById("seoOgDesc").value,
          ogImage: document.getElementById("seoOgImage").value,
          schemaJson: document.getElementById("seoSchema").value,
          sections: currentSections,
          images: currentPageImages,
          deletedIndices
        })
      });
      toast("Page SEO, Headings, Images & Content saved!");
    } catch (e) { toast(e.message); }
  };

  // 2. CATALOG (HOTELS / ACTIVITIES / PACKAGES)
  document.getElementById("catTitle").addEventListener("input", (e) => {
    document.getElementById("catSlug").value = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  });
  document.getElementById("catFile").addEventListener("change", async (e) => {
    if (!e.target.files[0]) return;
    const url = await uploadFile(e.target.files[0]);
    document.getElementById("catImage").value = url;
    toast("Image uploaded!");
  });
  document.getElementById("saveCatalogBtn").onclick = async () => {
    try {
      const r = await api("/api/admin/catalog", {
        method: "POST",
        body: JSON.stringify({
          type: document.getElementById("catType").value,
          title: document.getElementById("catTitle").value,
          slug: document.getElementById("catSlug").value,
          price: document.getElementById("catPrice").value,
          duration: document.getElementById("catDuration").value,
          image: document.getElementById("catImage").value,
          description: document.getElementById("catDesc").value,
          highlights: document.getElementById("catHighlights").value.split("\n").filter(Boolean)
        })
      });
      toast(`Published ${r.url}`);
      loadCatalog();
    } catch (e) { toast(e.message); }
  };

  async function loadCatalog() {
    const { items } = await api("/api/admin/catalog");
    document.getElementById("catalogCount").textContent = items.length;
    const wrap = document.getElementById("catalogList");
    wrap.innerHTML = items.map((it) => `
      <div class="item-row">
        <div><strong>${it.title}</strong><small>${it.type.toUpperCase()} • ${it.url}</small></div>
        <div class="panel-actions">
          <a href="${it.url}" target="_blank" class="btn-outline btn-sm">View</a>
          <button type="button" class="btn-danger btn-sm del-cat-btn" data-type="${it.type}" data-slug="${it.slug}">Delete</button>
        </div>
      </div>
    `).join("");
    wrap.querySelectorAll(".del-cat-btn").forEach((b) => {
      b.onclick = async () => {
        if (!confirm(`Delete ${b.dataset.slug}?`)) return;
        await api("/api/admin/catalog", { method: "DELETE", body: JSON.stringify({ type: b.dataset.type, slug: b.dataset.slug }) });
        toast("Deleted!");
        loadCatalog();
      };
    });
  }

  // 3. FAQS
  async function loadFaqs(pagePath) {
    const { faqs } = await api(`/api/admin/faqs?path=${encodeURIComponent(pagePath)}`);
    currentFaqs = faqs || [];
    renderFaqs();
  }
  function renderFaqs() {
    const wrap = document.getElementById("faqsList");
    wrap.innerHTML = currentFaqs.map((f, i) => `
      <div class="sub-card">
        <div class="sub-card-head">
          <strong>FAQ #${i + 1}</strong>
          <div class="panel-actions">
            <button type="button" class="btn-outline btn-sm up-faq">↑</button>
            <button type="button" class="btn-outline btn-sm dn-faq">↓</button>
            <button type="button" class="btn-danger btn-sm del-faq">Delete</button>
          </div>
        </div>
        <label>Question<input type="text" class="faq-q" value="${(f.q || "").replace(/"/g, "&quot;")}" /></label>
        <label>Answer<textarea rows="2" class="faq-a">${f.a || ""}</textarea></label>
      </div>
    `).join("");
    wrap.querySelectorAll(".sub-card").forEach((c, i) => {
      c.querySelector(".faq-q").oninput = (e) => { currentFaqs[i].q = e.target.value; };
      c.querySelector(".faq-a").oninput = (e) => { currentFaqs[i].a = e.target.value; };
      c.querySelector(".up-faq").onclick = () => { if (i > 0) { [currentFaqs[i - 1], currentFaqs[i]] = [currentFaqs[i], currentFaqs[i - 1]]; renderFaqs(); } };
      c.querySelector(".dn-faq").onclick = () => { if (i < currentFaqs.length - 1) { [currentFaqs[i + 1], currentFaqs[i]] = [currentFaqs[i], currentFaqs[i + 1]]; renderFaqs(); } };
      c.querySelector(".del-faq").onclick = () => { currentFaqs.splice(i, 1); renderFaqs(); };
    });
  }
  document.getElementById("addFaqBtn").onclick = () => { currentFaqs.push({ q: "", a: "" }); renderFaqs(); };
  document.getElementById("saveFaqsBtn").onclick = async () => {
    await api("/api/admin/faqs", { method: "POST", body: JSON.stringify({ path: document.getElementById("faqPageSelect").value, faqs: currentFaqs }) });
    toast("FAQs saved!");
  };

  // 4. BLOGS
  document.getElementById("blogTitle").addEventListener("input", (e) => {
    document.getElementById("blogSlug").value = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  });
  document.getElementById("blogFile").addEventListener("change", async (e) => {
    if (!e.target.files[0]) return;
    const url = await uploadFile(e.target.files[0]);
    document.getElementById("blogImage").value = url;
    toast("Blog image uploaded!");
  });

  function renderBlogBlocks() {
    const wrap = document.getElementById("blogBlocks");
    wrap.innerHTML = blogBlocks.map((b, i) => `
      <div class="sub-card">
        <div class="sub-card-head">
          <strong>${b.type.toUpperCase()} Block</strong>
          <button type="button" class="btn-danger btn-sm del-blk">Remove</button>
        </div>
        <textarea rows="3" class="blk-val code-area">${b.content || ""}</textarea>
      </div>
    `).join("");
    wrap.querySelectorAll(".sub-card").forEach((c, i) => {
      c.querySelector(".blk-val").oninput = (e) => { blogBlocks[i].content = e.target.value; };
      c.querySelector(".del-blk").onclick = () => { blogBlocks.splice(i, 1); renderBlogBlocks(); };
    });
  }
  document.querySelector(".block-toolbar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-block]");
    if (!btn) return;
    blogBlocks.push({ type: btn.dataset.block, content: "" });
    renderBlogBlocks();
  });

  function resetBlogForm() {
    editingBlogSlug = null;
    document.getElementById("blogTitle").value = "";
    document.getElementById("blogSlug").value = "";
    document.getElementById("blogMetaTitle").value = "";
    document.getElementById("blogMetaDesc").value = "";
    blogBlocks = [];
    renderBlogBlocks();
    document.getElementById("publishBlogBtn").textContent = "Publish Blog Post →";
    document.getElementById("cancelEditBlogBtn").hidden = true;
  }
  document.getElementById("cancelEditBlogBtn").onclick = resetBlogForm;

  document.getElementById("publishBlogBtn").onclick = async () => {
    try {
      const r = await api("/api/admin/blogs", {
        method: "POST",
        body: JSON.stringify({
          title: document.getElementById("blogTitle").value,
          slug: editingBlogSlug || document.getElementById("blogSlug").value,
          category: document.getElementById("blogCat").value,
          readTime: document.getElementById("blogRead").value,
          image: document.getElementById("blogImage").value,
          metaTitle: document.getElementById("blogMetaTitle").value,
          metaDesc: document.getElementById("blogMetaDesc").value,
          blocks: blogBlocks
        })
      });
      toast(editingBlogSlug ? `Updated ${r.url}` : `Published ${r.url}`);
      resetBlogForm();
      loadBlogs();
    } catch (e) { toast(e.message); }
  };

  async function loadBlogs() {
    const { blogs } = await api("/api/admin/blogs");
    document.getElementById("blogCount").textContent = blogs.length;
    const wrap = document.getElementById("blogsList");
    wrap.innerHTML = blogs.map((b) => `
      <div class="item-row">
        <div><strong>${b.title}</strong><small>${b.url}</small></div>
        <div class="panel-actions">
          <button type="button" class="btn-outline btn-sm edit-blog-btn" data-slug="${b.slug}">Edit</button>
          <a href="${b.url}" target="_blank" class="btn-outline btn-sm">Read</a>
          <button type="button" class="btn-danger btn-sm del-blog-btn" data-slug="${b.slug}">Delete</button>
        </div>
      </div>
    `).join("");
    wrap.querySelectorAll(".edit-blog-btn").forEach((btn) => {
      btn.onclick = async () => {
        try {
          const d = await api(`/api/admin/blog?slug=${encodeURIComponent(btn.dataset.slug)}`);
          editingBlogSlug = d.slug;
          document.getElementById("blogTitle").value = d.title || "";
          document.getElementById("blogSlug").value = d.slug || "";
          document.getElementById("blogCat").value = d.category || "Dubai Guide";
          document.getElementById("blogRead").value = d.readTime || "4 min read";
          document.getElementById("blogImage").value = d.image || "/assets/dubai-sunset.webp";
          document.getElementById("blogMetaTitle").value = d.metaTitle || "";
          document.getElementById("blogMetaDesc").value = d.metaDesc || "";
          blogBlocks = d.blocks || [];
          renderBlogBlocks();
          document.getElementById("publishBlogBtn").textContent = "Update Blog Post →";
          document.getElementById("cancelEditBlogBtn").hidden = false;
          toast(`Loaded "${d.title}" for editing`);
        } catch (e) { toast(e.message); }
      };
    });
    wrap.querySelectorAll(".del-blog-btn").forEach((btn) => {
      btn.onclick = async () => {
        if (!confirm(`Delete blog ${btn.dataset.slug}?`)) return;
        await api("/api/admin/blogs", { method: "DELETE", body: JSON.stringify({ slug: btn.dataset.slug }) });
        toast("Blog deleted!");
        loadBlogs();
      };
    });
  }

  // 5. PARTIALS
  async function loadPartials() {
    const p = await api("/api/admin/partials");
    document.getElementById("headerCode").value = p.header || "";
    document.getElementById("footerCode").value = p.footer || "";
  }
  document.getElementById("savePartialsBtn").onclick = async () => {
    await api("/api/admin/partials", {
      method: "POST",
      body: JSON.stringify({
        header: document.getElementById("headerCode").value,
        footer: document.getElementById("footerCode").value
      })
    });
    toast("Global Header & Footer updated!");
  };

  // 6. CAREERS
  async function loadCareers() {
    const { jobs } = await api("/api/admin/careers");
    currentJobs = jobs || [];
    renderCareers();
  }
  function renderCareers() {
    const wrap = document.getElementById("careersList");
    wrap.innerHTML = currentJobs.map((j, i) => `
      <div class="sub-card">
        <div class="sub-card-head">
          <strong>Job #${i + 1}</strong>
          <button type="button" class="btn-danger btn-sm del-job">Delete</button>
        </div>
        <div class="grid-2-tight">
          <label>Job Title<input type="text" class="j-title" value="${(j.title || "").replace(/"/g, "&quot;")}" /></label>
          <label>Location<input type="text" class="j-loc" value="${(j.location || "").replace(/"/g, "&quot;")}" /></label>
        </div>
        <label>Type<input type="text" class="j-type" value="${(j.type || "Full-Time").replace(/"/g, "&quot;")}" /></label>
        <label>Summary<textarea rows="2" class="j-sum">${j.summary || ""}</textarea></label>
      </div>
    `).join("");
    wrap.querySelectorAll(".sub-card").forEach((c, i) => {
      c.querySelector(".j-title").oninput = (e) => { currentJobs[i].title = e.target.value; };
      c.querySelector(".j-loc").oninput = (e) => { currentJobs[i].location = e.target.value; };
      c.querySelector(".j-type").oninput = (e) => { currentJobs[i].type = e.target.value; };
      c.querySelector(".j-sum").oninput = (e) => { currentJobs[i].summary = e.target.value; };
      c.querySelector(".del-job").onclick = () => { currentJobs.splice(i, 1); renderCareers(); };
    });
  }
  document.getElementById("addJobBtn").onclick = () => {
    currentJobs.push({ id: "career-" + Date.now(), title: "", location: "Abu Dhabi / Dubai", type: "Full-Time", summary: "" });
    renderCareers();
  };
  document.getElementById("saveCareersBtn").onclick = async () => {
    await api("/api/admin/careers", { method: "POST", body: JSON.stringify({ jobs: currentJobs }) });
    toast("Careers page updated!");
  };

  // 7. SUBMISSIONS
  async function loadSubmissions() {
    const { submissions } = await api("/api/admin/submissions");
    const wrap = document.getElementById("submissionsTableWrap");
    if (!submissions.length) {
      wrap.innerHTML = "<p>No leads or career applications yet.</p>";
      return;
    }
    wrap.innerHTML = `<table>
      <thead><tr><th>Type</th><th>Date</th><th>Name</th><th>Phone / Email</th><th>Service / Role</th><th>Message</th><th>Action</th></tr></thead>
      <tbody>
        ${submissions.map((s) => `<tr>
          <td><strong>${s.type.toUpperCase()}</strong></td>
          <td>${(s.createdAt || "").slice(0, 10)}</td>
          <td>${s.name}</td>
          <td>${s.phone}<br/><small>${s.email}</small></td>
          <td>${s.service || s.role || "-"}</td>
          <td>${s.message || "-"}</td>
          <td><button type="button" class="btn-danger btn-sm del-sub-btn" data-id="${s.id}">Delete</button></td>
        </tr>`).join("")}
      </tbody>
    </table>`;
    wrap.querySelectorAll(".del-sub-btn").forEach((b) => {
      b.onclick = async () => {
        await api("/api/admin/submissions", { method: "DELETE", body: JSON.stringify({ id: b.dataset.id }) });
        toast("Submission deleted");
        loadSubmissions();
      };
    });
  }

  // 8. TRACKING & SEO FILES
  async function loadSeoFiles() {
    const data = await api("/api/admin/seo-files");
    document.getElementById("trackHead").value = data.tracking?.headScripts || "";
    document.getElementById("trackBody").value = data.tracking?.bodyScripts || "";
    document.getElementById("robotsTxt").value = data.robots || "";
    document.getElementById("sitemapXml").value = data.sitemap || "";
  }
  document.getElementById("saveSeoFilesBtn").onclick = async () => {
    await api("/api/admin/seo-files", {
      method: "POST",
      body: JSON.stringify({
        tracking: {
          headScripts: document.getElementById("trackHead").value,
          bodyScripts: document.getElementById("trackBody").value
        },
        robots: document.getElementById("robotsTxt").value,
        sitemap: document.getElementById("sitemapXml").value
      })
    });
    toast("Tracking tags, robots.txt & sitemap.xml saved!");
  };
  document.getElementById("autoSitemapBtn").onclick = async () => {
    const r = await api("/api/admin/sitemap/generate", { method: "POST" });
    document.getElementById("sitemapXml").value = r.sitemap;
    toast("Sitemap auto-generated from all live pages!");
  };
})();
