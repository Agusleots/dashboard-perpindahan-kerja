/* Jaringan untuk dibaca: posisi sumber tetap, sorot hubungan saat inspeksi,
   lalu diagram asal–tujuan berurutan untuk jabatan terpilih. Tanpa simulasi. */
(function () {
  "use strict";
  function fitPositions(nodes, width, height) {
    const xs = nodes.map(node => Number(node.x)), ys = nodes.map(node => Number(node.y));
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const padding = Math.min(44, width / 6, height / 6);
    return nodes.map(node => ({ id: node.id,
      x: padding + (maxX === minX ? .5 : (node.x - minX) / (maxX - minX)) * (width - padding * 2),
      y: padding + (maxY === minY ? .5 : (node.y - minY) / (maxY - minY)) * (height - padding * 2),
    }));
  }
  function inspectedEdges(edges, code, scenario, metric, limit) {
    if (!code) return [];
    const field = `${metric === "ratio" ? "ratio" : "count"}${scenario}`;
    return edges.filter(edge => edge[`count${scenario}`] > 0 && (edge.source === code || edge.target === code))
      .sort((a, b) => b[field] - a[field] || b.max_cosine - a.max_cosine)
      .slice(0, Number(limit) || 5);
  }
  function focusGeometry(count, width) {
    width = Math.max(380, width);
    const rowHeight = 80;
    const height = Math.max(360, count * rowHeight + 32);
    const originWidth = Math.min(180, Math.max(110, width * .28));
    const destinationWidth = Math.min(310, Math.max(150, width * .48));
    const destinationX = Math.max(originWidth + 48, width - destinationWidth - 18);
    return { width, height, originX: 18, originY: Math.min(height / 2, 230), originWidth, destinationX, destinationWidth,
      rows: Array.from({ length: count }, (_, i) => ({ y: 49 + i * rowHeight, top: 12 + i * rowHeight, height: 74 })) };
  }
  if (typeof module !== "undefined" && module.exports) module.exports = { fitPositions, inspectedEdges, focusGeometry };
  if (typeof document === "undefined" || !document.body.classList.contains("jaringan-dashboard")) return;
  const $ = id => document.getElementById(id);
  const canvas = $("network-canvas"), chart = $("network-chart");
  const zoom = chart.querySelector(".zoom-controls");
  const focus = document.createElement("section");
  focus.id = "jaringan-focus";
  focus.className = "jaringan-focus";
  focus.hidden = true;
  focus.setAttribute("aria-label", "Hubungan tugas jabatan asal dan tujuan, diurutkan dari yang terkuat");
  chart.append(focus);
  let focusKey;
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
  function surface(isFocus) {
    canvas.hidden = isFocus; zoom.hidden = isFocus; focus.hidden = !isFocus;
    if (isFocus) $("network-tooltip").hidden = true;
  }
  function drawLabels(ctx, labels, positions, width, height) {
    const placed = [];
    ctx.font = `${14.5 / state.viewport.scale}px Lato, Helvetica Neue, Arial, sans-serif`;
    const scale = state.viewport.scale;
    for (const node of labels) {
      const p = positions.get(node.id);
      const text = `${node.id} · ${truncate(node.name, node.id === state.hoveredCode ? 38 : 23)}`;
      const textWidth = Math.min(ctx.measureText(text).width * scale, Math.max(100, width - 24));
      const screenX = p.x * scale + state.viewport.offsetX, screenY = p.y * scale + state.viewport.offsetY;
      if (screenX < 0 || screenY < 0 || screenX > width || screenY > height) continue;
      const choices = [[10, -10], [-textWidth - 10, -10], [10, 24], [-textWidth - 10, 24], [-textWidth / 2, -24], [-textWidth / 2, 38]];
      let box;
      for (const [dx, dy] of choices) {
        const candidate = { x: Math.max(8, Math.min(width - textWidth - 8, screenX + dx)), y: screenY + dy - 16, w: textWidth, h: 21 };
        if (candidate.y < 6 || candidate.y + candidate.h > height - 6) continue;
        if (!placed.some(other => candidate.x < other.x + other.w + 5 && candidate.x + candidate.w + 5 > other.x && candidate.y < other.y + other.h + 3 && candidate.y + candidate.h + 3 > other.y)) { box = candidate; break; }
      }
      if (!box) continue;
      placed.push(box);
      const x = (box.x - state.viewport.offsetX) / scale, y = (box.y + 15 - state.viewport.offsetY) / scale;
      ctx.lineWidth = 3 / scale; ctx.strokeStyle = "#ffffff"; ctx.strokeText(text, x, y, box.w / scale);
      ctx.fillStyle = "#003a5d"; ctx.fillText(text, x, y, box.w / scale);
    }
  }
  window.renderGlobalNetwork = function () {
    surface(false);
    chart.style.setProperty("--jaringan-chart-height", "clamp(360px, 62dvh, 640px)");
    const { ctx, width, height } = prepareCanvas();
    const active = activeEdges();
    const positions = new Map(fitPositions(state.nodes, width, height).map(point => [point.id, point]));
    const strength = new Map(state.nodes.map(node => [node.id, 0]));
    const degree = new Map(state.nodes.map(node => [node.id, 0]));
    for (const edge of active) for (const code of [edge.source, edge.target]) {
      strength.set(code, strength.get(code) + (state.metric === "count" ? edgeCount(edge) : edgeRatio(edge)));
      degree.set(code, degree.get(code) + 1);
    }
    const inspected = inspectedEdges(active, state.hoveredCode, state.scenario, state.metric, state.globalNeighborLimit);
    const highlighted = new Set([state.hoveredCode, ...inspected.flatMap(edge => [edge.source, edge.target])]);
    const maxStrength = Math.max(...strength.values(), 1e-9);
    const maxEdge = Math.max(...inspected.map(edge => state.metric === "count" ? edgeCount(edge) : edgeRatio(edge)), 1e-9);
    beginViewport(ctx);
    for (const edge of inspected) {
      const a = positions.get(edge.source), b = positions.get(edge.target);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = tierColors[firstConnectionTier(edge)]; ctx.globalAlpha = .7;
      ctx.lineWidth = (1 + 3 * Math.sqrt((state.metric === "count" ? edgeCount(edge) : edgeRatio(edge)) / maxEdge)) / state.viewport.scale;
      ctx.stroke();
    }
    state.hitNodes = [];
    for (const node of state.nodes) {
      const p = positions.get(node.id);
      const radius = 2.5 + 5 * Math.sqrt(strength.get(node.id) / maxStrength);
      ctx.globalAlpha = state.hoveredCode && !highlighted.has(node.id) ? .17 : .9;
      ctx.beginPath(); ctx.arc(p.x, p.y, radius / Math.sqrt(state.viewport.scale), 0, Math.PI * 2);
      ctx.fillStyle = colors[node.major_group] || "#586876"; ctx.fill();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1 / state.viewport.scale; ctx.stroke();
      state.hitNodes.push({ code: node.id, x: p.x, y: p.y, radius: Math.max(radius, 6) / Math.sqrt(state.viewport.scale), degree: degree.get(node.id) });
    }
    ctx.globalAlpha = 1;
    const labels = state.hoveredCode ? [state.nodeMap.get(state.hoveredCode), ...inspected.map(edge => state.nodeMap.get(otherCode(edge, state.hoveredCode)))] : [];
    drawLabels(ctx, labels, positions, width, height);
    endViewport(ctx);
    $("selected-occupation-title").textContent = "Bagaimana jabatan saling terhubung?";
    $("network-view-label").textContent = "Seluruh jaringan jabatan";
    $("network-stat-label").textContent = state.hoveredCode ? "Hubungan disorot" : "Jabatan";
    $("selected-degree").textContent = fmtInt.format(state.hoveredCode ? inspected.length : state.nodes.length);
    $("network-description").textContent = "Arahkan kursor ke titik untuk menyorot hubungan terkuat. Klik jabatan atau cari namanya untuk membaca tujuan transisinya.";
    $("display-limit-label").textContent = "Hubungan saat disorot";
    $("network-click-hint").textContent = "Warna titik = kelompok KBJI. Gulir untuk memperbesar, geser bidang untuk berpindah.";
    $("node-size-explanation").textContent = "Ukuran titik mengikuti total kekuatan hubungan dalam skenario aktif. Warna menunjukkan kelompok utama KBJI.";
    $("edge-width-explanation").textContent = "Garis muncul saat satu jabatan disorot; lebih tebal berarti lebih kuat menurut ukuran yang dipilih.";
    canvas.setAttribute("aria-label", `${state.nodes.length} jabatan KBJI pada posisi sumber tetap. Cari atau klik jabatan untuk membaca hubungan tugas.`);
  };
  window.renderEgoNetwork = function () {
    surface(true);
    const eligible = selectedConnections();
    const rows = state.barLimit === "all" ? eligible : eligible.slice(0, Number(state.barLimit));
    chart.style.setProperty("--jaringan-chart-height", `${Math.max(340, Math.min(660, window.innerHeight - 220, focusGeometry(rows.length, chart.clientWidth || 720).height + 4))}px`);
    const width = Math.max(380, chart.clientWidth || 720);
    const key = [state.selectedOccupation, state.scenario, state.metric, state.greenFilter, state.barLimit, width].join("|");
    if (key !== focusKey) {
      focusKey = key;
      const shape = focusGeometry(rows.length, width);
      const origin = state.nodeMap.get(state.selectedOccupation);
      const maxValue = Math.max(...rows.map(edge => state.metric === "count" ? edgeCount(edge) : edgeRatio(edge)), 1e-9);
      const spine = (shape.originX + shape.originWidth + shape.destinationX) / 2;
      const paths = (rows.length > 10 ? `<path d="M${shape.originX + shape.originWidth},${shape.originY} H${spine} M${spine},${shape.rows[0].y} V${shape.rows.at(-1).y}" fill="none" stroke="#b9c6d0" stroke-width="2"/>` : "") + rows.map((edge, i) => {
        const x1 = shape.originX + shape.originWidth, y1 = shape.originY;
        const x2 = shape.destinationX, y2 = shape.rows[i].y;
        const value = state.metric === "count" ? edgeCount(edge) : edgeRatio(edge);
        const path = rows.length > 10 ? `M${spine},${y2} H${x2}` : `M${x1},${y1} C${spine},${y1} ${spine},${y2} ${x2},${y2}`;
        return `<path d="${path}" fill="none" stroke="${tierColors[firstConnectionTier(edge)]}" stroke-opacity=".6" stroke-width="${1.5 + Math.sqrt(value / maxValue) * 6}"/>`;
      }).join("");
      focus.innerHTML = `<div class="jaringan-focus-inner" style="height:${shape.height}px;min-width:${width}px"><svg class="jaringan-focus-links" width="${width}" height="${shape.height}" aria-hidden="true">${paths}</svg><div class="jaringan-focus-origin" style="left:${shape.originX}px;top:${shape.originY}px;width:${shape.originWidth}px"><small>Jabatan asal · ${escape(origin.id)}</small><b>${escape(origin.name)}</b></div></div>`;
      const inner = focus.firstElementChild;
      rows.forEach((edge, i) => {
        const code = otherCode(edge, state.selectedOccupation), target = state.nodeMap.get(code);
        const button = document.createElement("button");
        button.type = "button"; button.className = "jaringan-focus-target";
        button.dataset.rank = String(i + 1);
        button.style.cssText = `left:${shape.destinationX}px;top:${shape.rows[i].top}px;width:${shape.destinationWidth}px;height:${shape.rows[i].height}px;--warna-kbji:${colors[target.major_group] || "#586876"}`;
        const value = state.metric === "count" ? `${fmtInt.format(edgeCount(edge))} pasangan tugas` : `${fmtRatio.format(edgeRatio(edge))} proporsi tugas`;
        button.innerHTML = `<span class="jaringan-focus-rank">${i + 1}</span><span><b>${escape(code)} · ${escape(target.name)}</b><small>${escape(value)}</small></span>`;
        button.title = `${code} · ${target.name}; ${value}. Klik untuk melihat pasangan tugas.`;
        button.addEventListener("click", () => openEdgeDetails(edge.source, edge.target));
        inner.append(button);
      });
      if (!rows.length) inner.innerHTML = '<p class="jaringan-focus-empty">Tidak ada tujuan yang lolos. Coba perluas skenario atau status Green tujuan.</p>';
      focus.scrollTop = 0;
    }
    $("selected-occupation-title").textContent = occupationLabel(state.selectedOccupation);
    $("network-view-label").textContent = "Hubungan jabatan asal dan tujuan";
    $("network-stat-label").textContent = "Tujuan ditampilkan";
    $("selected-degree").textContent = `${fmtInt.format(rows.length)} dari ${fmtInt.format(eligible.length)}`;
    $("network-description").textContent = `Top ${state.scenario}% · tujuan terkuat di atas. Garis lebih tebal berarti hubungan lebih kuat; klik tujuan untuk membaca tugas yang mirip.`;
    $("display-limit-label").textContent = "Jumlah tujuan ditampilkan";
    $("network-click-hint").textContent = "Asal di kiri, tujuan di kanan; urutan mengikuti ukuran hubungan yang dipilih.";
    $("node-size-explanation").textContent = "Kotak kiri adalah jabatan asal; kotak kanan adalah tujuan yang memenuhi filter, diurutkan dari hubungan terkuat.";
    $("edge-width-explanation").textContent = "Ketebalan garis mengikuti jumlah atau proporsi pasangan tugas; warna garis menunjukkan skenario pertama hubungan muncul.";
  };
  document.querySelector('[data-branch-view="network"]').textContent = "Hubungan jabatan";
  if (state.nodes.length) renderNetwork();
})();
