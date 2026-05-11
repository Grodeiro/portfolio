(function () {
  "use strict";

  const jsonFile = new URL("projects.json", window.location.href).href;

  async function loadProjects() {
    const res = await fetch(jsonFile);
    if (!res.ok) throw new Error("Failed to load projects.json");
    return res.json();
  }

  function getQueryId() {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get("id");
    if (raw == null || raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }

  function escapeHtml(s) {
    if (s == null) return "";
    const div = document.createElement("div");
    div.textContent = s;
    return div.innerHTML;
  }

  function projectDetailHref(id) {
    const u = new URL("details.html", window.location.href);
    u.searchParams.set("id", String(id));
    return u.pathname + u.search + u.hash;
  }

  /* ---------- index.html ---------- */
  function initIndex() {
    const grid = document.getElementById("project-grid");
    const filterWrap = document.getElementById("filter-chips");
    const emptyState = document.getElementById("projects-empty");
    if (!grid || !filterWrap) return;

    let allProjects = [];
    let activeCategory = "all";

    function categoriesFrom(projects) {
      const set = new Set();
      projects.forEach((p) => {
        if (p.category) set.add(p.category);
      });
      return ["all", ...Array.from(set).sort()];
    }

    function filtered() {
      if (activeCategory === "all") return allProjects;
      return allProjects.filter((p) => p.category === activeCategory);
    }

    function renderChips() {
      const cats = categoriesFrom(allProjects);
      filterWrap.innerHTML = cats
        .map((c) => {
          const label = c === "all" ? "All" : c;
          const active = c === activeCategory;
          return `<button type="button" data-cat="${escapeHtml(
            c
          )}" class="filter-chip shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition ${
            active
              ? "border-cyan-400/80 bg-cyan-500/15 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.25)]"
              : "border-white/10 bg-white/5 text-zinc-400 hover:border-white/20 hover:text-zinc-200"
          }">${escapeHtml(label)}</button>`;
        })
        .join("");

      filterWrap.querySelectorAll(".filter-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          activeCategory = btn.getAttribute("data-cat") || "all";
          renderChips();
          renderGrid();
        });
      });
    }

    function cardHtml(p) {
      const tagSpans = (p.tags || [])
        .slice(0, 4)
        .map(
          (t) =>
            `<span class="px-2 py-0.5 rounded-md bg-white/5 text-[11px] text-zinc-400 border border-white/10">${escapeHtml(
              t
            )}</span>`
        )
        .join("");

      const href = projectDetailHref(p.id);
      const thumb = p.thumbnail_url
        ? `<img src="${escapeHtml(p.thumbnail_url)}" alt="" class="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-100 transition duration-500 scale-105 group-hover:scale-110" loading="lazy" />`
        : `<div class="absolute inset-0 bg-gradient-to-br from-violet-900/40 to-cyan-900/30"></div>`;

      const iframePreview =
        p.dashboard_url && p.use_iframe_card
          ? `<iframe src="${escapeHtml(
              p.dashboard_url
            )}" title="Preview" class="absolute inset-0 w-full h-full border-0 opacity-80 pointer-events-none scale-[0.5] origin-top-left w-[200%] h-[200%]" loading="lazy"></iframe>`
          : "";

      return `
        <a href="${href}" class="project-card group block rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-sm overflow-hidden hover:border-cyan-500/40 hover:shadow-[0_0_40px_rgba(6,182,212,0.12)] transition duration-300" data-aos="fade-up">
          <div class="relative aspect-[16/10] overflow-hidden bg-zinc-950">
            ${thumb}
            ${iframePreview}
            <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/20 to-transparent"></div>
            <span class="absolute top-3 left-3 px-2 py-1 rounded-md text-[10px] uppercase tracking-wider font-semibold bg-black/50 text-cyan-300 border border-cyan-500/30">${escapeHtml(
              p.category || "Project"
            )}</span>
          </div>
          <div class="p-5">
            <h3 class="text-lg font-semibold text-white group-hover:text-cyan-200 transition">${escapeHtml(
              p.title
            )}</h3>
            <p class="mt-2 text-sm text-zinc-400 line-clamp-2">${escapeHtml(
              p.short_description || ""
            )}</p>
            <div class="mt-3 flex flex-wrap gap-2">${tagSpans}</div>
          </div>
        </a>`;
    }

    function renderGrid() {
      const list = filtered();
      if (list.length === 0) {
        grid.innerHTML = "";
        if (emptyState) emptyState.classList.remove("hidden");
        return;
      }
      if (emptyState) emptyState.classList.add("hidden");
      grid.innerHTML = list.map(cardHtml).join("");
      if (typeof AOS !== "undefined") AOS.refresh();
    }

    loadProjects()
      .then((data) => {
        allProjects = Array.isArray(data) ? data : [];
        allProjects.sort((a, b) => (a.id || 0) - (b.id || 0));
        renderChips();
        renderGrid();
        document.dispatchEvent(new CustomEvent("portfolio:ready"));
      })
      .catch((err) => {
        console.error(err);
        grid.innerHTML = `<p class="text-red-400 col-span-full">Could not load projects. Ensure projects.json is deployed alongside this page.</p>`;
      });
  }

  /* ---------- details.html ---------- */
  function initDetails() {
    const root = document.getElementById("detail-root");
    const errEl = document.getElementById("detail-error");
    if (!root) return;

    const id = getQueryId();
    if (id == null) {
      if (errEl) {
        errEl.classList.remove("hidden");
        errEl.textContent = "Missing project id. Use details.html?id=1";
      }
      return;
    }

    loadProjects()
      .then((data) => {
        const projects = Array.isArray(data) ? data : [];
        const project = projects.find((p) => Number(p.id) === id);
        if (!project) {
          if (errEl) {
            errEl.classList.remove("hidden");
            errEl.textContent = `No project found with id ${id}.`;
          }
          return;
        }

        document.title = `${project.title} · Portfolio`;

        const dash = project.dashboard_url
          ? `<section class="rounded-2xl border border-white/10 overflow-hidden bg-black/40 shadow-[0_0_60px_rgba(34,211,238,0.08)]" data-aos="fade-up">
              <div class="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-zinc-900/80">
                <h2 class="text-sm font-medium text-zinc-300">Interactive dashboard</h2>
                <div class="flex gap-2">
                  <button type="button" id="btn-fullscreen" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/15 border border-white/10">Full screen</button>
                  ${
                    project.demo_url
                      ? `<a href="${escapeHtml(project.demo_url)}" target="_blank" rel="noopener noreferrer" class="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 hover:bg-cyan-500/30">Open live</a>`
                      : ""
                  }
                </div>
              </div>
              <div class="relative w-full bg-zinc-950" style="min-height:70vh">
                <iframe id="dashboard-frame" src="${escapeHtml(
                  project.dashboard_url
                )}" title="Dashboard" class="absolute inset-0 w-full h-full min-h-[70vh] border-0" loading="lazy" allowfullscreen></iframe>
              </div>
            </section>`
          : "";

        const gh =
          project.github_url
            ? `<a href="${escapeHtml(project.github_url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-sm transition">GitHub</a>`
            : "";
        const demo =
          project.demo_url
            ? `<a href="${escapeHtml(project.demo_url)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-200 text-sm transition">Live demo</a>`
            : "";

        const tags = (project.tags || [])
          .map(
            (t) =>
              `<span class="px-2 py-1 rounded-md text-xs bg-white/5 border border-white/10 text-zinc-400">${escapeHtml(
                t
              )}</span>`
          )
          .join("");

        root.innerHTML = `
          <header class="mb-10" data-aos="fade-down">
            <p class="text-xs uppercase tracking-[0.2em] text-cyan-400/90 mb-2">${escapeHtml(
              project.category || ""
            )}</p>
            <h1 class="text-3xl sm:text-4xl font-bold text-white tracking-tight">${escapeHtml(
              project.title
            )}</h1>
            <div class="mt-4 flex flex-wrap gap-2">${tags}</div>
            <div class="mt-6 flex flex-wrap gap-3">${gh}${demo}</div>
          </header>

          ${dash}

          <section class="mt-12 grid gap-10 lg:grid-cols-3" data-aos="fade-up">
            <article class="lg:col-span-2 space-y-6 text-zinc-300 leading-relaxed">
              ${
                project.full_text
                  ? `<div class="prose prose-invert prose-zinc max-w-none">
                      <h2 class="text-lg font-semibold text-white">Overview</h2>
                      <p>${escapeHtml(project.full_text)}</p>
                    </div>`
                  : ""
              }
              ${
                project.problem
                  ? `<div>
                      <h2 class="text-lg font-semibold text-white mb-2">Problem</h2>
                      <p class="text-zinc-400">${escapeHtml(project.problem)}</p>
                    </div>`
                  : ""
              }
              ${
                project.solution
                  ? `<div>
                      <h2 class="text-lg font-semibold text-white mb-2">Solution</h2>
                      <p class="text-zinc-400">${escapeHtml(project.solution)}</p>
                    </div>`
                  : ""
              }
              ${
                project.results
                  ? `<div>
                      <h2 class="text-lg font-semibold text-white mb-2">Results</h2>
                      <p class="text-zinc-400">${escapeHtml(project.results)}</p>
                    </div>`
                  : ""
              }
            </article>
            <aside class="rounded-2xl border border-white/10 bg-zinc-900/30 p-6 h-fit sticky top-24">
              <h3 class="text-sm font-semibold text-white mb-3">Quick facts</h3>
              <dl class="space-y-3 text-sm">
                <div><dt class="text-zinc-500">Category</dt><dd class="text-zinc-200">${escapeHtml(
                  project.category || "—"
                )}</dd></div>
                <div><dt class="text-zinc-500">Stack</dt><dd class="text-zinc-200">${escapeHtml(
                  (project.tags || []).join(", ") || "—"
                )}</dd></div>
              </dl>
            </aside>
          </section>
        `;

        const btn = document.getElementById("btn-fullscreen");
        const frame = document.getElementById("dashboard-frame");
        if (btn && frame) {
          btn.addEventListener("click", () => {
            if (frame.requestFullscreen) frame.requestFullscreen();
          });
        }

        if (typeof AOS !== "undefined") AOS.refresh();
        document.dispatchEvent(new CustomEvent("portfolio:ready"));
      })
      .catch((e) => {
        console.error(e);
        if (errEl) {
          errEl.classList.remove("hidden");
          errEl.textContent = "Failed to load project data.";
        }
      });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.page === "index") initIndex();
    else if (document.body.dataset.page === "details") initDetails();
  });
})();
