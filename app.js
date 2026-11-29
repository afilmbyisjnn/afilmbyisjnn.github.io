(function () {
  const CATS = ["All", "MV", "Live Clip", "Shorts", "Contents", "Personal"];
  const who = (w) => (w.cat === "Personal" ? "" : w.artist);
  const works = (window.WORKS || []).map((w) => ({ ...w, id: w.yt || w.ig })).sort((a, b) => b.date.localeCompare(a.date));
  let cat = "All";
  let current = works;

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (d) => d.slice(0, 7).replace("-", ".");
  const thumb = (w) => w.thumb || (w.ig ? `ig-${w.ig}.jpg` : `https://i.ytimg.com/vi/${w.yt}/maxresdefault.jpg`);
  // 제목 속 (괄호) 부분은 작게
  const tt = (s) => esc(s).replace(/(\([^)]*\))/g, '<span class="pa">$1</span>');
  const fdate = (d) => d.slice(2).replaceAll("-", ".");  // yy.mm.dd
  // maxres가 없으면 유튜브가 120x90 회색 이미지를 주므로 hqdefault로 교체
  const fb = (w) => (w.yt && !w.thumb ? `onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${w.yt}/hqdefault.jpg'" onload="if(this.naturalWidth<=120){this.onload=null;this.src='https://i.ytimg.com/vi/${w.yt}/hqdefault.jpg'}"` : "");

  function thumbBox(w, lazy) {
    return `<button type="button" class="thumb" data-id="${w.id}" aria-label="${esc(w.title)} 영상 보기">
        <img src="${thumb(w)}" alt="" ${lazy ? 'loading="lazy"' : ""} ${fb(w)}>
        <span class="shade"></span>
        <span class="info"><span class="desc">${esc(w.desc)}</span>${w.role ? `<span class="role">${esc(w.role)}</span>` : ""}</span>
      </button>`;
  }

  // 표기: 좌측 제목 / 아티스트, 우측 카테고리 / 날짜 (Personal은 아티스트 생략)
  function caption(w) {
    const ar = who(w);
    return `<div class="cap"><div class="l"><span class="t">${tt(w.title)}</span>${ar ? `<span class="ar">${esc(ar)}</span>` : ""}</div><div class="r"><span class="c">${esc(w.cat)}</span><span class="d">${fdate(w.date)}</span></div></div>`;
  }

  function card(w) {
    return `<div class="card" data-id="${w.id}">
      ${thumbBox(w, true)}
      ${caption(w)}
    </div>`;
  }

  function featured(w) {
    if (!w) return "";
    return `<div class="card" data-id="${w.id}">
      ${thumbBox(w, false)}
      ${caption(w)}
    </div>`;
  }

  // PC: 마우스 올림 → 클릭하면 팝업 / 모바일(터치): 첫 탭 = 어둡게+설명, 두 번째 탭 = 팝업
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
  document.addEventListener("click", (e) => {
    const t = e.target.closest(".thumb");
    const c = t && t.closest(".card");
    document.querySelectorAll(".card.active").forEach((x) => { if (x !== c) x.classList.remove("active"); });
    if (!t) return;
    if (canHover.matches || c.classList.contains("active")) {
      c.classList.remove("active");
      location.hash = "w=" + t.dataset.id;
    } else {
      c.classList.add("active");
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
    const top = current.find((w) => !w.noFeature) || current[0];
    $("featured").innerHTML = featured(top);
    $("grid").innerHTML = current.filter((w) => w !== top).map(card).join("");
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
    const i = current.findIndex((w) => w.id === id);
    const w = i >= 0 ? current[i] : works.find((x) => x.id === id);
    if (!w) return close();
    const p = $("m-player");
    p.className = "player" + (w.ig ? " ig" : w.vertical ? " vertical" : "");
    p.innerHTML = w.ig
      ? `<iframe src="https://www.instagram.com/p/${w.ig}/embed" title="${esc(w.title)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen scrolling="no"></iframe>`
      : `<iframe src="https://www.youtube-nocookie.com/embed/${w.yt}?autoplay=1&rel=0&playsinline=1" title="${esc(w.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    $("m-meta").textContent = `${w.cat} · ${fdate(w.date)}`;
    $("m-title").innerHTML = tt(w.title);
    $("m-artist").textContent = who(w);
    $("m-desc").textContent = w.desc || "";
    const facts = [["ROLE", w.role], ["CLIENT", w.client], ["RELEASED", fdate(w.date)]].filter((f) => f[1]);
    $("m-facts").innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("");
    $("m-yt").href = w.ig ? `https://www.instagram.com/p/${w.ig}/` : `https://youtu.be/${w.yt}`;
    $("m-yt").textContent = w.ig ? "Instagram에서 보기 ↗" : "YouTube에서 보기 ↗";
    const list = i >= 0 ? current : works;
    const j = list.indexOf(w);
    $("m-prev").dataset.id = list[(j - 1 + list.length) % list.length].id;
    $("m-next").dataset.id = list[(j + 1) % list.length].id;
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
    const m = location.hash.match(/^#w=([\w-]+)$/);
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
