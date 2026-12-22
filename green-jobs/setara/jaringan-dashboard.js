/* Penyajian tiga panel Jaringan jabatan. Data dan aturan kandidat asli dipertahankan. */
(function () {
  "use strict";

  function makeIndex(nodes, edges) {
    const nodesById = new Map(nodes.map(node => [node.id, node]));
    const incident = new Map(nodes.map(node => [node.id, []]));
    for (const edge of edges) {
      incident.get(edge.source)?.push(edge);
      incident.get(edge.target)?.push(edge);
    }
    return { nodes, nodesById, incident };
  }
  function candidates(index, code, scenario, greenFilter, metric) {
    const origin = index.nodesById.get(code);
    if (!origin) return [];
    return (index.incident.get(code) || []).filter(edge => {
      const target = index.nodesById.get(edge.source === code ? edge.target : edge.source);
      return edge[`count${scenario}`] > 0 && target &&
        Number(target.major_group) <= Number(origin.major_group) &&
        (greenFilter === "all" || target.green_status === greenFilter);
    }).map(edge => ({
      node: index.nodesById.get(edge.source === code ? edge.target : edge.source),
      edge,
      score: Number(edge[`${metric === "ratio" ? "ratio" : "count"}${scenario}`]) || 0,
      count: Number(edge[`count${scenario}`]) || 0,
      ratio: Number(edge[`ratio${scenario}`]) || 0,
    })).sort((a, b) => b.score - a.score || b.count - a.count ||
      b.ratio - a.ratio || (b.edge.max_cosine || 0) - (a.edge.max_cosine || 0) ||
      a.node.id.localeCompare(b.node.id));
  }
  function globalScores(index, scenario, greenFilter, metric) {
    return index.nodes.map(node => {
      const eligible = candidates(index, node.id, scenario, greenFilter, metric);
      const best = eligible.slice(0, 5);
      const count = best.reduce((sum, item) => sum + item.count, 0);
      const score = metric === "ratio"
        ? (best.length ? best.reduce((sum, item) => sum + item.ratio, 0) / best.length : 0)
        : count;
      return { node, score, count, best, eligibleCount: eligible.length };
    });
  }
  function ranked(rows, direction, limit = 10) {
    const sign = direction === "weak" ? 1 : -1;
    return [...rows].sort((a, b) => sign * (a.score - b.score) || a.node.id.localeCompare(b.node.id)).slice(0, limit);
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { makeIndex, candidates, globalScores, ranked };
  }
  if (typeof document === "undefined") return;

  const $ = id => document.getElementById(id);
  const html = value => String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
  const integer = new Intl.NumberFormat("id-ID");
  const percent = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const el = (tag, className, content) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.innerHTML = content;
    return node;
  };
  const main = document.querySelector("main");
  if (!main || !$('network-canvas') || document.body.classList.contains("jaringan-dashboard")) return;
  document.body.classList.add("jaringan-dashboard");
  main.className = "jaringan-layout";
  main.setAttribute("aria-label", "Jaringan jabatan: pengaturan, diagram, dan temuan");
  const oldWorkspace = document.querySelector(".workspace-grid");
  const oldStrip = document.querySelector(".control-strip");
  const visualToolbar = document.querySelector(".visual-toolbar");
  const network = document.querySelector(".network-panel");
  const comparison = document.querySelector(".comparison-panel");
  const iconPaths = {
    job: '<rect x="4" y="8" width="16" height="12" rx="1"/><path d="M9 8V5h6v3M4 13h16M10 13v3h4v-3"/>',
    similarity: '<path d="M10 14l4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0" transform="translate(1 -1) scale(.9)"/>',
    strength: '<path d="M4 20h17M6 17v-5h3v5M12 17V8h3v9M18 17V4h3v13"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
    network: '<circle cx="5" cy="12" r="3"/><circle cx="19" cy="5" r="3"/><circle cx="19" cy="19" r="3"/><path d="M8 11l8-5M8 13l8 5"/>',
    insight: '<path d="M8 14a7 7 0 1 1 8 0l-1 3H9zM9 20h6M11 23h2M12 4v2"/>',
    ranking: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v2a4 4 0 0 0 4 4M16 6h4v2a4 4 0 0 1-4 4M12 13v6M8 21h8M9 19h6"/>',
  };
  const icon = name => `<span class="jaringan-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]}</svg></span>`;
  const left = el("aside", "jaringan-settings komitmen-filter-panel", '<div class="jaringan-panel-title komitmen-filter-heading"><h2>Pengaturan</h2><button type="button" id="jaringan-guide-open">Cara pakai jaringan</button></div>');
  left.setAttribute("aria-label", "Pengaturan jaringan");
  const section = (title, target, note, id) => {
    const block = el("details", "jaringan-setting kelompok-k");
    block.open = true;
    if (id) block.id = id;
    block.append(el("summary", "", `<span class="jaringan-setting-title">${html(title)}</span>`));
    const content = el("div", "jaringan-setting-body isi");
    if (target) content.append(target);
    if (note) content.append(el("p", "jaringan-help", note));
    block.append(content);
    left.append(block);
    return content;
  };
  document.querySelector(".search-control .control-label").textContent = "Kode atau nama KBJI";
  const searchSection = section("Pilih jabatan", document.querySelector(".search-control"), "", "jaringan-search-setting");
  const reset = el("button", "jaringan-reset", "← Seluruh jaringan");
  reset.type = "button";
  reset.id = "jaringan-reset";
  reset.addEventListener("click", () => { $("back-to-global").click(); $("occupation-search").value = ""; });
  searchSection.append(reset);
  document.querySelector(".map-scenario-control > span").textContent = "Ambang kemiripan tugas";
  section("Kemiripan tugas", document.querySelector(".map-scenario-control"), "Top lebih kecil = seleksi lebih ketat.", "jaringan-scenario-setting");
  document.querySelector(".metric-control .control-label").textContent = "Ukuran yang dibandingkan";
  section("Kekuatan hubungan", document.querySelector(".metric-control"), "", "jaringan-metric-setting");
  const filters = $("candidate-filter-panel");
  section("Saring tujuan", filters, '<span id="jaringan-filter-scope">Filter tujuan diterapkan pada ranking.</span>', "jaringan-filter-setting");
  filters.querySelector(".candidate-filter-heading").hidden = true;
  const filterNote = filters.querySelector(".filter-method-note");
  filterNote.innerHTML = "Kelompok utama KBJI dipakai sebagai pendekatan hierarki: digit lebih kecil dianggap lebih tinggi. Ini bukan jenjang karier individual.";
  section("Penyajian diagram", $("branch-view-strip"), "", "jaringan-view-setting").append(document.querySelector(".display-limit-control"), el("p", "jaringan-help", "Batas tampilan tidak mengubah ranking."));
  const reading = el("details", "jaringan-reading kelompok-k", "<summary>Arti warna dan cara membaca</summary>");
  const readingBody = el("div", "isi");
  readingBody.append($("visual-legend"), $("tier-legend"), $("density-notice"));
  reading.append(readingBody);
  left.append(reading);

  network.classList.add("jaringan-center");
  network.prepend(el("h1", "jaringan-page-title", "Jaringan jabatan"));
  const kpiNames = ["Pasangan tugas", "Pasangan jabatan", "Jabatan terhubung", "Median tugas/pasangan"];
  $("global-kpi-grid").querySelectorAll(".kpi-card > span").forEach((label, i) => {
    label.title = label.textContent;
    label.textContent = kpiNames[i];
  });
  const extra = el("details", "jaringan-data-details", "<summary>Tabel pasangan dan metode</summary>");
  const extraBody = el("div", "jaringan-data-body");
  extraBody.append($("tables-grid"), document.querySelector(".methodology-panel"));
  extraBody.append(el("p", "jaringan-help", '<a href="../../metode-jaringan.html" target="_top">Baca metode lengkap: sumber tugas, rumus, filter, ranking, validasi, dan batas interpretasi →</a>'));
  extra.append(extraBody);
  network.append(extra);

  const right = el("aside", "jaringan-insights", `
    <div class="jaringan-panel-title"><h2>Temuan dan ranking</h2><span id="jaringan-context-tag">Seluruh jaringan</span></div>
    <section class="jaringan-findings" aria-labelledby="jaringan-findings-title"><h3 id="jaringan-findings-title">Apa yang terlihat?</h3><div id="jaringan-findings" aria-live="polite">Memuat data jaringan…</div></section>
    <section class="jaringan-ranking" aria-labelledby="jaringan-ranking-title">
      <h3 id="jaringan-ranking-title">Kekuatan pilihan tujuan</h3>
      <div class="jaringan-rank-tabs" role="group" aria-label="Urutan kekuatan">
        <button type="button" data-rank-direction="strong" aria-pressed="true">10 terkuat</button>
        <button type="button" data-rank-direction="weak" aria-pressed="false">10 terlemah</button>
      </div>
      <p id="jaringan-rank-basis" class="jaringan-help"></p>
      <div id="jaringan-podium" class="jaringan-podium"></div>
      <ol id="jaringan-rank-list" class="jaringan-rank-list" start="4"></ol>
      <p id="jaringan-rank-note" class="jaringan-help"></p>
    </section>
    <details class="jaringan-meaning"><summary>Arti temuan dan batas pembacaan</summary><p>Hubungan kuat berarti lebih banyak atau lebih besar proporsi tugas yang mirip, sesuai ukuran yang dipilih. Hubungan lemah berarti kemiripan yang lebih terbatas pada skenario ini.</p><p>Skor ini tidak mengukur peluang diterima kerja, biaya pelatihan, upah, lisensi, maupun jumlah lowongan. Tidak ada hubungan yang lolos bukan berarti seseorang tidak bisa berpindah jabatan.</p><p>Pada seluruh jaringan, skor merangkum maksimal lima tujuan terbaik. Setelah memilih satu jabatan, skor membandingkan setiap tujuan secara langsung. Kedua konteks ini memakai satuan berbeda dan tidak dibandingkan satu sama lain.</p></details>`);
  right.setAttribute("aria-label", "Temuan dan ranking jabatan");
  for (const [id, name] of [["jaringan-findings-title", "insight"], ["jaringan-ranking-title", "ranking"]]) {
    const heading = right.querySelector(`#${id}`);
    const headingRow = el("div", "jaringan-section-heading", icon(name));
    heading.before(headingRow);
    headingRow.append(heading);
  }
  const overview = el("section", "jaringan-overview");
  overview.append($("global-kpi-grid"));
  right.insertBefore(overview, right.querySelector(".jaringan-findings"));
  const changes = el("details", "jaringan-changes", "<summary>Perubahan antarskenario</summary>");
  changes.append(comparison);
  right.append(changes);
  main.prepend(left);
  main.append(network, right);
  oldWorkspace.remove();
  oldStrip.remove();
  visualToolbar.remove();

  const canvasTools = el("div", "jaringan-canvas-tools", '<div><button type="button" id="jaringan-left-toggle" aria-expanded="true">Pengaturan</button><button type="button" id="jaringan-right-toggle" aria-expanded="true">Temuan</button></div><button type="button" id="jaringan-guide-top">Cara pakai jaringan</button>');
  const titleRow = el("div", "jaringan-title-row");
  canvasTools.insertAdjacentHTML("beforeend", '<a class="jaringan-method-link" href="../../metode-jaringan.html" target="_top">Metode</a>');
  network.prepend(titleRow);
  titleRow.append(network.querySelector(".jaringan-page-title"), canvasTools);
  [["jaringan-left-toggle", "tanpa-kiri", left], ["jaringan-right-toggle", "tanpa-kanan", right]].forEach(([id, cls, panel]) => {
    $(id).addEventListener("click", () => {
      const collapsed = main.classList.toggle(cls);
      $(id).setAttribute("aria-expanded", String(!collapsed));
      panel.inert = collapsed;
      renderNetwork();
    });
  });

  let direction = "strong";
  let index;
  let edgesRef;
  let scoreKey;
  let rows = [];
  let cachedGlobal = [];
  let globalKey;
  let queued = false;
  const greenName = () => ({ all: "semua status Green", green: "Green job", potential: "potential green job", non_green: "non-green job" })[state.greenFilter];
  const valueLabel = row => state.metric === "ratio" ? percent.format(row.score) : integer.format(row.score);
  const scoreUnit = () => state.metric === "ratio" ? "proporsi" : "pasangan tugas";

  function refresh() {
    queued = false;
    if (!state.nodes.length || !state.summary) return;
    const ego = state.viewMode === "ego";
    filters.hidden = false;
    $("network-description").hidden = false;
    $("jaringan-reset").hidden = !ego;
    $("visual-legend").hidden = false;
    $("tier-legend").hidden = false;
    // Keterangan lengkap tetap tersedia melalui tooltip dan bagian cara membaca.
    for (const id of ["kpi-task-share", "kpi-edge-share", "kpi-mean-matches"]) {
      const node = $(id);
      const full = node.textContent;
      if (full.includes("dari seluruh") || full.includes("pasangan tugas")) node.title = full;
      const compact = id === "kpi-mean-matches"
        ? full.replace(/ pasangan tugas$/, "")
        : full.replace(/ dari seluruh.*$/, id === "kpi-task-share" ? " dari semua tugas" : " dari pasangan");
      if (compact !== full) node.textContent = compact;
    }
    const filterScope = ego
      ? "Filter berlaku untuk diagram, ranking tujuan, dan perbandingan jabatan ini."
      : "Filter berlaku untuk ranking tujuan di kanan. Diagram dan angka ringkasan tetap mencakup seluruh jaringan.";
    if ($("jaringan-filter-scope").textContent !== filterScope) $("jaringan-filter-scope").textContent = filterScope;
    if (edgesRef !== state.edges) {
      index = makeIndex(state.nodes, state.edges);
      edgesRef = state.edges;
      globalKey = undefined;
      scoreKey = undefined;
    }
    const nextKey = [state.scenario, state.metric, state.greenFilter, state.viewMode, ego ? state.selectedOccupation : ""].join("|");
    if (nextKey === scoreKey) return;
    scoreKey = nextKey;
    const nextGlobal = [state.scenario, state.metric, state.greenFilter].join("|");
    if (!ego && globalKey !== nextGlobal) {
      cachedGlobal = globalScores(index, state.scenario, state.greenFilter, state.metric);
      globalKey = nextGlobal;
    }
    rows = ego ? candidates(index, state.selectedOccupation, state.scenario, state.greenFilter, state.metric) : cachedGlobal;
    $("jaringan-context-tag").textContent = ego ? `KBJI ${state.selectedOccupation}` : "Seluruh jaringan";
    $("jaringan-ranking-title").textContent = ego ? "Kekuatan pasangan tujuan" : "Kekuatan pilihan tujuan";
    const strongest = ranked(rows, "strong", 1)[0];
    if (ego) {
      const activeCount = (index.incident.get(state.selectedOccupation) || []).filter(edge => edge[`count${state.scenario}`] > 0).length;
      $("jaringan-findings-title").textContent = "Temuan jabatan terpilih";
      $("jaringan-findings").innerHTML = `<p><strong>${integer.format(rows.length)} dari ${integer.format(activeCount)} tujuan</strong> memenuhi aturan pada Top ${state.scenario}%.</p>` +
        (strongest ? `<p class="jaringan-artinya"><b>Artinya</b> Tujuan teratas memiliki ${valueLabel(strongest)} ${scoreUnit()}. Bandingkan ranking, lalu klik tujuan untuk memeriksa tugas yang mirip.</p>` : "<p class=\"jaringan-artinya\"><b>Artinya</b> Belum ada tujuan yang lolos. Coba perluas Top atau pilih semua status Green.</p>");
      $("jaringan-rank-basis").textContent = `Top ${state.scenario}% · ${greenName()} · tujuan setara/lebih tinggi. Skor: ${state.metric === "ratio" ? "proporsi pasangan tugas kedua jabatan" : "jumlah pasangan tugas kedua jabatan"}.`;
    } else {
      const hasTargets = rows.filter(row => row.eligibleCount > 0).length;
      const counts = rows.map(row => row.eligibleCount).sort((a, b) => a - b);
      const median = counts[Math.floor(counts.length / 2)] || 0;
      $("jaringan-findings-title").textContent = "Temuan seluruh jaringan";
      $("jaringan-findings").innerHTML = `<p>Setelah filter tujuan: <strong>${integer.format(hasTargets)} jabatan</strong> memiliki pilihan, <strong>${integer.format(rows.length - hasTargets)}</strong> belum memiliki tujuan yang lolos.</p><p>Median <strong>${integer.format(median)} tujuan per jabatan</strong>; rentang ${integer.format(counts[0] || 0)}–${integer.format(counts.at(-1) || 0)} tujuan.</p><p class="jaringan-artinya"><b>Artinya</b> ${median > 0 ? `Setidaknya separuh jabatan memiliki ${integer.format(median)} atau lebih tujuan yang lolos. Jumlah pilihan ini berbeda dari kekuatan kemiripan tugas yang dibandingkan dalam ranking.` : "Setidaknya separuh jabatan belum memiliki tujuan yang memenuhi aturan ini. Perluas skenario atau filter untuk melihat apakah pilihannya bertambah."}</p>`;
      $("jaringan-rank-basis").textContent = `Top ${state.scenario}% · ${greenName()}. Skor: ${state.metric === "ratio" ? "rata-rata proporsi pada maksimal lima tujuan terbaik" : "total pasangan tugas pada maksimal lima tujuan terbaik"}; tujuan setara/lebih tinggi.`;
    }
    renderRanking();
  }
  function schedule() {
    if (!queued) { queued = true; queueMicrotask(refresh); }
  }
  function renderRanking() {
    const ego = state.viewMode === "ego";
    const visible = ranked(rows, direction);
    const maximum = Math.max(...visible.map(row => row.score), 1e-10);
    right.querySelectorAll("[data-rank-direction]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.rankDirection === direction)));
    const card = (row, rank, podium) => {
      const button = el("button", podium ? `jaringan-podium-card place-${rank}` : "jaringan-rank-card");
      button.type = "button";
      button.dataset.rank = String(rank);
      button.title = `${rank}. ${row.node.id} · ${row.node.name}: ${valueLabel(row)} ${scoreUnit()}`;
      button.setAttribute("aria-label", `${button.title}. ${ego ? "Buka pasangan tugas" : "Pilih jabatan"}`);
      const subtitle = ego
        ? `${integer.format(row.count)} pasangan tugas · ${percent.format(row.ratio)}`
        : `${row.best.length} tujuan terbaik · ${integer.format(row.eligibleCount)} lolos`;
      button.title += `; ${subtitle}`;
      const shortSubtitle = podium ? (ego ? (state.metric === "ratio" ? "proporsi tugas" : "pasangan tugas") : `${row.best.length} tujuan`) : subtitle;
      button.innerHTML = `<span class="jaringan-rank-number">${rank}</span><span class="jaringan-rank-name"><small>${html(row.node.id)}</small><b>${html(row.node.name)}</b></span><span class="jaringan-rank-score"><strong>${valueLabel(row)}</strong><small>${html(shortSubtitle)}</small></span>` +
        (!podium ? `<span class="jaringan-rank-meter" aria-hidden="true"><i style="width:${100 * row.score / maximum}%"></i></span>` : "");
      button.addEventListener("click", () => {
        if (ego) openEdgeDetails(row.edge.source, row.edge.target);
        else selectOccupation(row.node.id);
      });
      return button;
    };
    $("jaringan-podium").replaceChildren(...visible.slice(0, 3).map((row, i) => card(row, i + 1, true)));
    $("jaringan-rank-list").replaceChildren(...visible.slice(3).map((row, i) => {
      const item = el("li");
      item.append(card(row, i + 4, false));
      return item;
    }));
    $("jaringan-rank-note").textContent = visible.length
      ? `#1 adalah ${direction === "strong" ? "skor tertinggi" : "skor terendah"}. Menampilkan ${visible.length} dari ${integer.format(rows.length)} ${ego ? "tujuan yang lolos" : "jabatan asal"}. Skor sama diurutkan menurut kode KBJI. ${ego ? "Daftar terkuat dan terlemah dapat beririsan jika tujuan kurang dari 20." : "Skor 0 berarti belum ada tujuan yang lolos, bukan tidak bisa berpindah kerja."}`
      : "Tidak ada tujuan yang memenuhi pengaturan ini.";
  }
  right.querySelectorAll("[data-rank-direction]").forEach(button => button.addEventListener("click", () => {
    direction = button.dataset.rankDirection;
    renderRanking();
  }));
  // Semua pemanggil lama (pencarian, titik, filter, dan reset) tetap memakai kontrol asli.
  // Refresh ranking dicache; gerakan kursor/zoom tidak menghitung ulang semua jabatan.
  for (const name of ["renderNetwork", "renderComparisonPanel"]) {
    const original = window[name];
    window[name] = function (...args) { const result = original.apply(this, args); schedule(); return result; };
  }
  window.renderReskillingPriority = schedule;
  const observer = new ResizeObserver(() => {
    if (state.nodes.length && !$("network-chart").hidden) requestAnimationFrame(() => renderNetwork());
  });
  observer.observe($("network-chart"));

  const guideSteps = [
    ["Mulai dari gambaran seluruh jaringan", "Setiap titik adalah satu jabatan KBJI. Pilih kode atau nama jabatan di kiri, atau klik titik, untuk memusatkan diagram pada satu jabatan. Tombol Seluruh jaringan mengembalikan gambaran umum.", "jaringan-search-setting"],
    ["Pilih seberapa ketat hubungan tugas", "Top 1% memakai pasangan tugas dengan kemiripan tertinggi. Top 5%, 10%, dan 15% menambahkan pasangan tugas secara bertahap. Angka Top bukan persentase pekerja dan bukan peluang pindah kerja.", "jaringan-scenario-setting"],
    ["Tentukan ukuran kekuatan", "Jumlah pasangan tugas menunjukkan banyaknya tugas yang mirip. Proporsi membaginya dengan seluruh kemungkinan pasangan tugas dua jabatan, sehingga menjadi pembanding ketika jumlah tugas jabatan berbeda. Pilihan ini juga mengubah dasar ranking.", "jaringan-metric-setting"],
    ["Periksa aturan tujuan", "Tujuan otomatis dibatasi pada kelompok utama KBJI yang setara atau lebih tinggi. Pilih status Green tujuan jika diperlukan. Dalam gambaran umum, filter ini mengubah ranking kanan; setelah memilih jabatan, filter juga berlaku pada diagram tujuan.", "jaringan-filter-setting"],
    ["Atur penyajian diagram", "Dalam gambaran umum, jumlah hubungan menentukan berapa garis terkuat yang muncul saat satu titik disorot. Setelah memilih jabatan, atur jumlah tujuan yang ditampilkan atau pilih Diagram batang. Batas tampilan tidak mengubah ranking kanan.", "jaringan-view-setting"],
    ["Baca hubungan tugas", "Pada gambaran umum, arahkan kursor ke titik untuk menyorot hubungan terkuat, lalu klik jabatan. Dalam tampilan fokus, asal berada di kiri dan tujuan di kanan, dari yang terkuat. Ketebalan cabang dan angka menunjukkan kekuatan tugas. Ini bukan arus perpindahan pekerja yang teramati.", "network-chart"],
    ["Bandingkan temuan dan ranking", "Di kanan, pilih 10 terkuat atau 10 terlemah; podium menampilkan urutan 1–3, diikuti urutan 4–10. Dalam gambaran umum, klik jabatan untuk memusatkan diagram. Setelah memilih jabatan, klik tujuan untuk membaca pasangan tugasnya. Kemiripan tugas membantu eksplorasi, bukan jaminan transisi kerja.", "jaringan-ranking-title"],
  ];
  const guide = el("aside", "jaringan-tour", '<p id="jaringan-guide-progress" class="jaringan-tour-progress"></p><h2 id="jaringan-guide-title"></h2><p id="jaringan-guide-text"></p><div class="jaringan-guide-actions"><button type="button" id="jaringan-guide-close">Tutup</button><span></span><button type="button" id="jaringan-guide-prev">Kembali</button><button type="button" id="jaringan-guide-next">Lanjut</button></div>');
  guide.id = "jaringan-guide";
  guide.hidden = true;
  guide.setAttribute("role", "dialog");
  guide.setAttribute("aria-modal", "false");
  guide.setAttribute("aria-labelledby", "jaringan-guide-title");
  guide.setAttribute("aria-describedby", "jaringan-guide-text");
  document.body.append(guide);
  let step = 0, guideTrigger;
  function guideAnchor() {
    const id = guideSteps[step][2];
    return id === "network-chart" && $(id).hidden ? $("bar-chart-panel") : $(id);
  }
  function positionGuide() {
    if (guide.hidden) return;
    const anchor = guideAnchor();
    const rect = anchor.getBoundingClientRect();
    const width = guide.offsetWidth || 350, height = guide.offsetHeight || 240;
    const padding = 12;
    const viewportWidth = window.innerWidth, viewportHeight = window.innerHeight;
    let x, y;
    guide.dataset.side = "none";
    if (rect.right + width + 24 <= viewportWidth) {
      x = rect.right + 12; y = rect.top; guide.dataset.side = "left";
    } else if (rect.left - width - 12 >= padding) {
      x = rect.left - width - 12; y = rect.top; guide.dataset.side = "right";
    } else {
      x = Math.max(padding, rect.right - width - 12);
      y = rect.bottom - height - 12;
    }
    x = Math.max(padding, Math.min(viewportWidth - width - padding, x));
    y = Math.max(padding, Math.min(viewportHeight - height - padding, y));
    guide.style.left = `${x}px`; guide.style.top = `${y}px`;
    guide.style.setProperty("--tour-pointer", `${Math.max(18, Math.min(height - 22, rect.top + Math.min(rect.height / 2, 32) - y))}px`);
  }
  function showStep(reveal = false) {
    document.querySelectorAll(".jaringan-guide-highlight").forEach(node => node.classList.remove("jaringan-guide-highlight"));
    const [title, text] = guideSteps[step];
    const anchor = guideAnchor();
    $("jaringan-guide-progress").textContent = `Jaringan · langkah ${step + 1} dari ${guideSteps.length}`;
    $("jaringan-guide-title").textContent = title;
    $("jaringan-guide-text").textContent = anchor.id === "bar-chart-panel" ? "Setiap batang mewakili satu tujuan yang lolos. Panjang batang memperlihatkan jumlah pasangan tugas; warna bagiannya menunjukkan pertambahan pada setiap skenario. Klik batang untuk memeriksa tugas yang mirip. Ini bukan peluang diterima kerja." : text;
    $("jaringan-guide-prev").disabled = step === 0;
    $("jaringan-guide-next").textContent = step === guideSteps.length - 1 ? "Selesai" : "Lanjut";
    if (!guide.hidden) anchor.classList.add("jaringan-guide-highlight");
    if (reveal) {
      if (left.contains(anchor) || right.contains(anchor)) {
        const side = right.contains(anchor) ? right : left;
        const cls = side === right ? "tanpa-kanan" : "tanpa-kiri";
        main.classList.remove(cls); side.inert = false;
        $(side === right ? "jaringan-right-toggle" : "jaringan-left-toggle").setAttribute("aria-expanded", "true");
      }
      if (anchor.tagName === "DETAILS") anchor.open = true;
      anchor.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    positionGuide();
    if (reveal) requestAnimationFrame(positionGuide);
  }
  function openGuide(event) {
    guideTrigger = event.currentTarget;
    guide.hidden = false; step = 0; showStep(true);
    $("jaringan-guide-next").focus({ preventScroll: true });
  }
  function closeGuide() {
    guide.hidden = true; showStep();
    guideTrigger?.focus({ preventScroll: true });
  }
  $("jaringan-guide-open").addEventListener("click", openGuide);
  $("jaringan-guide-top").addEventListener("click", openGuide);
  $("jaringan-guide-close").addEventListener("click", closeGuide);
  $("jaringan-guide-prev").addEventListener("click", () => { step = Math.max(0, step - 1); showStep(true); });
  $("jaringan-guide-next").addEventListener("click", () => {
    if (step === guideSteps.length - 1) closeGuide();
    else { step++; showStep(true); }
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && !guide.hidden) closeGuide(); });
  window.addEventListener("resize", positionGuide);
  window.addEventListener("scroll", positionGuide, true);
  schedule();
})();
