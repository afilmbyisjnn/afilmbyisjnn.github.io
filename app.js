(function () {
  const CATS = ["All", "Music Video", "Live Clip", "Lyric Video", "Short-form", "Contents", "Personal Film"];
  const works = (window.WORKS || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  let cat = "All";
  let current = works;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (d) => d.slice(0, 7).replace("-", ".");
  const thumb = (id) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const playIcon = '<svg viewBox="0 0 56 56" aria-hidden="true"><path fill="#fff" fill-rule="evenodd" d="M0 0h56v56H0z M22 17v22l18-11z"/></svg>';
  const fb = (id) => `onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${id}/hqdefault.jpg'"`;

  function thumbBox(w, lazy) {
    return `<button type="button" class="thumb" data-id="${w.yt}" aria-label="${esc(w.artist)} - ${esc(w.title)} 설명 보기">
        <img src="${thumb(w.yt)}" alt="" ${lazy ? 'loading="lazy"' : ""} ${fb(w.yt)}>
        <span class="shade"></span>
        <span class="play">${playIcon}</span>
        <span class="info"><span class="desc">${esc(w.desc)}</span>${w.role ? `<span class="role">${esc(w.role)}</span>` : ""}<span class="go">▶ 영상 보기</span></span>
      </button>`;
  }

  function card(w) {
    return `<div class="card" data-id="${w.yt}">
      ${thumbBox(w, true)}
      <div class="cap">
        <div class="row"><span class="t">${esc(w.title)}</span><span class="d">${fmt(w.date)}</span></div>
        <span class="a">${esc(w.artist)} · ${esc(w.cat)}</span>
      </div>
    </div>`;
  }

  function featured(w) {
    if (!w) return "";
    return `<div class="card" data-id="${w.yt}">
      ${thumbBox(w, false)}
      <div class="cap">
        <span class="meta">Latest · ${esc(w.cat)} · ${fmt(w.date)}</span>
        <span class="t">${esc(w.title)}</span>
        <span class="a">${esc(w.artist)}</span>
      </div>
    </div>`;
  }

  // 1st click: darken 50% + show description / 2nd click (or "영상 보기"): open video
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    const cardEl = t && t.closest(".card");
    document.querySelectorAll(".card.active").forEach((c) => { if (c !== cardEl) { c.classList.remove("active"); c.querySelector(".thumb").setAttribute("aria-expanded", "false"); } });
    if (!t) return;
    if (cardEl.classList.contains("active") || e.target.closest(".go")) {
      cardEl.classList.remove("active");
      location.hash = "w=" + t.dataset.id;
    } else {
      cardEl.classList.add("active");
      t.setAttribute("aria-expanded", "true");
    }
  });

  function renderFilters() {
    $("filters").innerHTML = CATS.map((c) => {
      const n = c === "All" ? works.length : works.filter((w) => w.cat === c).length;
      if (!n) return "";
      return `<button type="button" class="chip" role="tab" aria-selected="${c === cat}" data-cat="${c}">${c}<span class="n">${n}</span></button>`;
    }).join("");
  }

  function render() {
    current = cat === "All" ? works : works.filter((w) => w.cat === cat);
    $("featured").innerHTML = featured(current[0]);
    $("grid").innerHTML = current.slice(1).map(card).join("");
    renderFilters();
  }

  $("filters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    render();
  });

  // detail modal (hash: #w=VIDEO_ID)
  const modal = $("modal");
  function open(id) {
    const i = current.findIndex((w) => w.yt === id);
    const w = i >= 0 ? current[i] : works.find((x) => x.yt === id);
    if (!w) return close();
    const p = $("m-player");
    p.className = "player" + (w.vertical ? " vertical" : "");
    p.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${w.yt}?autoplay=1&rel=0&playsinline=1" title="${esc(w.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    $("m-meta").textContent = `${w.cat} · ${w.date.replaceAll("-", ".")}`;
    $("m-title").textContent = w.title;
    $("m-artist").textContent = w.artist;
    $("m-desc").textContent = w.desc || "";
    const facts = [["ROLE", w.role], ["CLIENT", w.client], ["RELEASED", w.date.replaceAll("-", ".")]].filter((f) => f[1]);
    $("m-facts").innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("m-yt").href = `https://youtu.be/${w.yt}`;
    const list = i >= 0 ? current : works;
    const j = list.indexOf(w);
    $("m-prev").dataset.id = list[(j - 1 + list.length) % list.length].yt;
    $("m-next").dataset.id = list[(j + 1) % list.length].yt;
    modal.hidden = false;
    modal.scrollTop = 0;
    document.body.classList.add("lock");
    $("m-close").focus({ preventScroll: true });
  }
  function close() {
    modal.hidden = true;
    $("m-player").innerHTML = "";
    document.body.classList.remove("lock");
    if (location.hash.startsWith("#w=")) history.replaceState(null, "", location.pathname + location.search);
  }
  function route() {
    const m = location.hash.match(/^#w=([\w-]{11})$/);
    if (m) open(m[1]); else if (!modal.hidden) close();
  }
  $("m-close").addEventListener("click", close);
  $("m-prev").addEventListener("click", (e) => { location.hash = "w=" + e.currentTarget.dataset.id; });
  $("m-next").addEventListener("click", (e) => { location.hash = "w=" + e.currentTarget.dataset.id; });
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowLeft") $("m-prev").click();
    if (e.key === "ArrowRight") $("m-next").click();
  });
  window.addEventListener("hashchange", route);

  $("yr").textContent = new Date().getFullYear();
  render();
  route();
})();
