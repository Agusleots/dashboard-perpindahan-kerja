/* Navigasi Green jobs, menu dashboard, tabel dan analisis sebar tambahan Jawa Barat.
   Ringkasan eksekutif Indonesia disusun ringkasan-nasional.js; cerita provinsi
   disusun diagram-analisis.js. Tabel lama membaca green_jobs_jabar_ringkas.csv. */
(function(){
  function el(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  var TAHUN_EDISI=globalThis.GREEN_JOBS_EDITION?.years||[2022,2024], TAHUN_AKHIR=String(Math.max(...TAHUN_EDISI));
  var ANGKA = new Intl.NumberFormat('id-ID');
  function fmt(v, d){ return new Intl.NumberFormat('id-ID', {minimumFractionDigits:d || 0, maximumFractionDigits:d || 0}).format(v); }
  function persen(v, d){ return fmt(100 * v, d == null ? 1 : d) + '%'; }
  function orang(v){
    if(v >= 1e6) return fmt(v / 1e6, 1) + ' juta';
    if(v >= 1e3) return fmt(v / 1e3, 0) + ' ribu';
    return ANGKA.format(v);
  }
  function rupiah(v){ return 'Rp' + fmt(v / 1e6, 1) + ' juta'; }

  /* ---------------------------------------------------------------- pindah halaman (#ringkasan, #diagram, ...) */
  var HAL = ['ringkasan', 'diagram', 'tabel', 'tentang'];
  function tampil(){
    var h = location.hash.slice(1), bagian = null;
    if(h === 'peta'){ location.replace('setara/#peta/32'); return; }          // tab Peta adalah peta SETARA
    /* #tentang:d-status = halaman Tentang data, digulir ke bagian d-status (tombol Baca lebih lanjut, 20 Okt 2026) */
    if(h.indexOf(':') > 0){ bagian = h.split(':')[1]; h = h.split(':')[0]; }
    if(HAL.indexOf(h) < 0) h = 'ringkasan';
    HAL.forEach(function(n){ el('hal-' + n).hidden = n !== h; });
    document.querySelectorAll('#tabHal a').forEach(function(a){
      var ini = a.getAttribute('data-h') === h;
      a.classList.toggle('aktif', ini);
      if(ini) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var menu = el('dashMenu'); if(menu) menu.open = false;
    if(bagian && el(bagian)) setTimeout(function(){ el(bagian).scrollIntoView({block:'start'}); }, 0);
  }
  window.addEventListener('hashchange', tampil);
  tampil();

  /* ---------------------------------------------------------------- dashboard lain (menu di pita, seperti dashboard penurunan tanah) */
  var DASHBOARD = [
    {nama:'Green jobs', ikon:'pelatihan', ket:'Pekerja di green jobs, Jawa Barat dan seluruh Indonesia', ini:true},
    {nama:'Pembangkit listrik', ikon:'listrik', ket:'Pembangkit dan transmisi listrik Indonesia', tautan:'https://komitmen-5xmz86.ilhamp2709.workers.dev/pembangkit/'},
    {nama:'Penurunan tanah Jawa', ikon:'turun', ket:'Penurunan tanah per desa dan kab/kota', tautan:'https://komitmen-5xmz86.ilhamp2709.workers.dev/penurunan-tanah/'},
    {nama:'Analisis deskriptif wilayah dan RPJMD', ikon:'sawit', ket:'Stranded assets: RPJMD dan data lapangan batu bara dan sawit per provinsi dan kab/kota', tautan:'https://komitmen-5xmz86.ilhamp2709.workers.dev/batubara-sawit/'}
  ];
  el('dashMenuIsi').innerHTML = DASHBOARD.map(function(d){
    var isi = ikonTopik(d.ikon, 'menu') + '<b>' + esc(d.nama) + '</b><span>' + esc(d.ket) + '</span>';
    return d.ini ? '<span class="dash-menu-butir ini" aria-current="page">' + isi + '<i>sedang dibuka</i></span>'
                 : '<a class="dash-menu-butir" href="' + d.tautan + '">' + isi + '</a>';
  }).join('');
  document.addEventListener('click', function(e){ var m = el('dashMenu'); if(m.open && !m.contains(e.target)) m.open = false; });

  /* ---------------------------------------------------------------- salin kutipan (sama dengan dashboard penurunan tanah) */
  el('salinKutipan').onclick = function(){
    var t = el('salinKutipan'), isi = el('teksKutipan').textContent.replace(/\s+/g, ' ').trim();
    var p = (navigator.clipboard && navigator.clipboard.writeText) ? navigator.clipboard.writeText(isi) : Promise.reject();
    p.then(function(){ t.textContent = 'Kutipan tersalin'; setTimeout(function(){ t.textContent = 'Salin kutipan'; }, 2000); },
           function(){ var r = document.createRange(); r.selectNodeContents(el('teksKutipan'));
                       var s = getSelection(); s.removeAllRanges(); s.addRange(r); t.textContent = 'Teks sudah dipilih, tekan Ctrl/Cmd+C'; });
  };

  /* ---------------------------------------------------------------- tooltip batang */
  var tip = document.createElement('div');
  tip.className = 'tip-batang'; tip.hidden = true; document.body.appendChild(tip);
  function pasangTip(wadah, isi){
    wadah.addEventListener('mousemove', function(e){
      var t = e.target.closest('[data-k]');
      if(!t){ tip.hidden = true; return; }
      var h = isi(t.dataset.k);
      if(!h){ tip.hidden = true; return; }
      tip.innerHTML = h; tip.hidden = false;
      tip.style.left = Math.min(e.clientX + 14, innerWidth - 280) + 'px';
      tip.style.top = (e.clientY + 14) + 'px';
    });
    wadah.addEventListener('mouseleave', function(){ tip.hidden = true; });
  }

  /* ---------------------------------------------------------------- data */
  function bacaCsv(teks){
    var baris = teks.trim().split(/\r?\n/), kepala = baris.shift().split(',');
    return baris.map(function(b){
      var n = b.split(','), o = {};
      kepala.forEach(function(k, i){ o[k] = n[i]; });
      return o;
    });
  }
  function angkaAtauNull(v){ return v === '' || v == null ? null : Number(v); }

  fetch('data/green_jobs_jabar_ringkas.csv').then(function(r){ if(!r.ok) throw new Error(r.status); return r.text(); }).then(function(teks){
    var baris = bacaCsv(teks);
    var KAB = {};
    baris.forEach(function(b){
      var k = KAB[b.idkab] = KAB[b.idkab] || {id:b.idkab, nama:b.nama};
      k[b.tahun] = {
        pekerja:Number(b.pekerja), green:angkaAtauNull(b.green_porsi), greenAndal:b.green_keandalan,
        greenPekerja:angkaAtauNull(b.green_pekerja), potensi:angkaAtauNull(b.potential_porsi), potensiAndal:b.potential_keandalan,
        upah:angkaAtauNull(b.upah_median), formal:angkaAtauNull(b.porsi_formal),
        fasGreen:Number(b.fasilitas_green), fasSemua:Number(b.fasilitas_semua)
      };
    });
    var DAFTAR = Object.keys(KAB).map(function(k){ return KAB[k]; });
    function namaLengkap(k){ return /^Kota /.test(k.nama) ? k.nama : 'Kabupaten ' + k.nama; }

    // Ringkasan nasional disusun ringkasan-nasional.js dari agregat Indonesia.
    // Tabel dan diagram sebar lama tetap memakai cakupan kab/kota Jawa Barat.
    isiTabel(DAFTAR);
    isiDiagram(DAFTAR);

    /* ---- tabel kab/kota: cari, urutkan menurut kolom, jumlah baris (pola halaman Tabel dashboard penurunan tanah) */
    function isiTabel(DAFTAR){
      var KOLOM = [
        {k:'nama', judul:'Kab/kota', teks:true, f:function(k){ return k.nama; }},
        {k:'pekerja', judul:'Pekerja '+TAHUN_AKHIR, f:function(k){ return k[TAHUN_AKHIR].pekerja; }, tampil:function(v){ return ANGKA.format(v); }},
        {k:'g22', judul:'Green jobs 2022', f:function(k){ return k['2022'].green; }, andal:function(k){ return k['2022'].greenAndal; }},
        {k:'g24', judul:'Green jobs 2024', f:function(k){ return k[TAHUN_AKHIR].green; }, andal:function(k){ return k[TAHUN_AKHIR].greenAndal; }},
        {k:'p22', judul:'Potential green 2022', f:function(k){ return k['2022'].potensi; }},
        {k:'p24', judul:'Potential green 2024', f:function(k){ return k[TAHUN_AKHIR].potensi; }},
        {k:'upah', judul:'Median upah '+TAHUN_AKHIR, f:function(k){ return k[TAHUN_AKHIR].upah; }, tampil:function(v){ return 'Rp' + ANGKA.format(v); }},
        {k:'fg', judul:'Fasilitas Green', f:function(k){ return k[TAHUN_AKHIR].fasGreen; }, tampil:function(v){ return ANGKA.format(v); }},
        {k:'fs', judul:'Semua fasilitas', f:function(k){ return k[TAHUN_AKHIR].fasSemua; }, tampil:function(v){ return ANGKA.format(v); }}
      ];
      if(!TAHUN_EDISI.includes(2024)) KOLOM=KOLOM.filter(function(c){return c.k!=='g24'&&c.k!=='p24';});
      var urut = TAHUN_EDISI.includes(2024)?'g24':'g22', naik = false, cari = '';
      function gambar(){
        var kol = KOLOM.filter(function(c){ return c.k === urut; })[0];
        var baris = DAFTAR.filter(function(k){ return k.nama.toLowerCase().indexOf(cari) >= 0; }).sort(function(a, b){
          var x = kol.f(a), y = kol.f(b);
          if(x == null && y == null) return 0; if(x == null) return 1; if(y == null) return -1;
          var h = kol.teks ? (x < y ? -1 : x > y ? 1 : 0) : x - y;
          return naik ? h : -h;
        });
        el('tabelUtama').innerHTML = '<thead><tr>' + KOLOM.map(function(c){
          return '<th data-k="' + c.k + '"' + (c.teks ? '' : ' class="angka-sel' + (c.k === urut ? ' urut' + (naik ? ' naik' : '') : '') + '"')
            + (c.teks && c.k === urut ? ' class="urut' + (naik ? ' naik' : '') + '"' : '') + '>' + c.judul + '</th>';
        }).join('') + '</tr></thead><tbody>' + baris.map(function(k){
          return '<tr>' + KOLOM.map(function(c){
            var v = c.f(k);
            if(c.teks) return '<td>' + esc(v) + '</td>';
            if(v == null) return '<td class="angka-sel kosong-sel">&ndash;</td>';
            return '<td class="angka-sel">' + (c.tampil ? c.tampil(v) : persen(v)) + (c.andal && c.andal(k) === 'caution' ? '*' : '') + '</td>';
          }).join('') + '</tr>';
        }).join('') + '</tbody>';
        el('jumlahBaris').textContent = baris.length + ' baris';
      }
      el('tabelUtama').addEventListener('click', function(e){
        var th = e.target.closest('th[data-k]'); if(!th) return;
        if(urut === th.dataset.k) naik = !naik; else { urut = th.dataset.k; naik = th.dataset.k === 'nama'; }
        gambar();
      });
      el('cariTabel').addEventListener('input', function(){ cari = this.value.trim().toLowerCase(); gambar(); });
      el('unduhCsv').onclick = function(){   /* berkas yang sama dengan tautan unduh di kotak bawah Ringkasan */
        var a = document.createElement('a'); a.href = 'data/green_jobs_jabar_ringkas.csv'; a.download = 'green_jobs_jabar_ringkas.csv'; a.click();
      };
      gambar();
    }

    /* ---- diagram sebar per kab/kota (pola halaman Diagram dashboard pembangkit) */
    function isiDiagram(DAFTAR){
      var VAR = {
        fas100:  {judul:'Fasilitas pelatihan Green per 100.000 pekerja', pendek:'fasilitas Green per 100.000 pekerja',
                  f:function(k, t){ return 1e5 * k[TAHUN_AKHIR].fasGreen / k[t].pekerja; }, tampil:function(v){ return fmt(v, 1); }},
        green:   {judul:'Porsi pekerja di green jobs (%)', pendek:'porsi green jobs', f:function(k, t){ return k[t].green; }, persen:true},
        potensi: {judul:'Porsi pekerja di jabatan potential green (%)', pendek:'porsi potential green', f:function(k, t){ return k[t].potensi; }, persen:true},
        upah:    {judul:'Median upah bulanan (juta rupiah)', pendek:'median upah', f:function(k, t){ return k[t].upah == null ? null : k[t].upah / 1e6; }, tampil:function(v){ return fmt(v, 2); }},
        formal:  {judul:'Porsi pekerja formal (%)', pendek:'porsi pekerja formal', f:function(k, t){ return k[t].formal; }, persen:true},
        pekerja: {judul:'Jumlah pekerja (ribu orang)', pendek:'jumlah pekerja', f:function(k, t){ return k[t].pekerja / 1e3; }, tampil:function(v){ return fmt(v, 0); }}
      };
      var x = 'fas100', y = 'green', tahun = TAHUN_AKHIR, terpilih = null;
      function tampilV(nama, v){ var d = VAR[nama]; return v == null ? '–' : d.persen ? persen(v) : d.tampil(v); }
      function opsi(sel, nilai){ el(sel).innerHTML = Object.keys(VAR).map(function(k){ return '<option value="' + k + '"' + (k === nilai ? ' selected' : '') + '>' + VAR[k].judul + '</option>'; }).join(''); }
      opsi('dgX', x); opsi('dgY', y);
      el('dgDaftarKab').innerHTML = DAFTAR.map(function(k){ return '<option value="' + esc(k.nama) + '">'; }).join('');

      /* korelasi peringkat Spearman, peringkat sama dirata-rata */
      function peringkat(a){
        var idx = a.map(function(v, i){ return [v, i]; }).sort(function(p, q){ return p[0] - q[0]; }), r = new Array(a.length);
        for(var i = 0; i < idx.length;){
          var j = i; while(j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
          for(var m = i; m <= j; m++) r[idx[m][1]] = (i + j) / 2 + 1;
          i = j + 1;
        }
        return r;
      }
      function spearman(xs, ys){
        var rx = peringkat(xs), ry = peringkat(ys), n = xs.length, mx = (n + 1) / 2, a = 0, b = 0, c = 0;
        for(var i = 0; i < n; i++){ a += (rx[i] - mx) * (ry[i] - mx); b += Math.pow(rx[i] - mx, 2); c += Math.pow(ry[i] - mx, 2); }
        return b && c ? a / Math.sqrt(b * c) : 0;
      }
      function nice(lo, hi){
        var span = hi - lo || Math.abs(hi) || 1, step = Math.pow(10, Math.floor(Math.log10(span / 5))), e = span / 5 / step;
        step *= e >= 5 ? 10 : e >= 2 ? 5 : e >= 1 ? 2 : 1;
        return {lo:Math.floor(lo / step) * step, hi:Math.ceil(hi / step) * step, step:step};
      }

      function gambar(){
        var titik = DAFTAR.map(function(k){ return {k:k, x:VAR[x].f(k, tahun), y:VAR[y].f(k, tahun)}; });
        var ada = titik.filter(function(p){ return p.x != null && p.y != null && isFinite(p.x) && isFinite(p.y); });
        var hilang = DAFTAR.length - ada.length;
        var tTeks = tahun;
        el('dgJudul').innerHTML = esc(VAR[y].judul.replace(/ \(.*\)$/, '')) + ' dan ' + esc(VAR[x].pendek) + ' per kab/kota, Jawa Barat <span class="gk-tahun">' + tTeks + '</span>';
        el('dgSub').textContent = 'Satu titik adalah satu kab/kota. Sumbu tegak: ' + VAR[y].judul + '. Sumbu datar: ' + VAR[x].judul + '.';
        if(ada.length < 3){ el('dgPola').innerHTML = 'Terlalu sedikit kab/kota yang punya kedua angka untuk melihat pola.'; el('dgSvg').innerHTML = ''; return; }
        var r = spearman(ada.map(function(p){ return p.x; }), ada.map(function(p){ return p.y; })), ar = Math.abs(r);
        var kata = ar < 0.2 ? 'Hampir tidak ada pola' : (ar < 0.4 ? 'Pola lemah' : ar < 0.6 ? 'Pola sedang' : 'Pola kuat') + (r > 0 ? ' yang searah' : ' yang berlawanan arah');
        el('dgPola').innerHTML = '<b>' + kata + '</b> antara ' + esc(VAR[x].pendek) + ' dan ' + esc(VAR[y].pendek) + '. ' + istilah('korelasi', 'Korelasi peringkat') + ' '
          + fmt(r, 2).replace('-', '−') + ' dari ' + ada.length + ' kab/kota.'
          + (hilang ? '<span class="dg-pola-kecil">' + hilang + ' kab/kota tidak digambar karena sampelnya kurang dari 30 orang untuk salah satu angka.'
                      + (ada.length < 15 ? ' Dengan titik sesedikit ini, satu kab/kota bisa mengubah polanya.' : '') + '</span>' : '');

        var W = 760, H = 500, L = 62, R = 24, T = 16, B = 52;
        var sx = nice(Math.min.apply(null, ada.map(function(p){ return p.x; })), Math.max.apply(null, ada.map(function(p){ return p.x; })));
        var sy = nice(Math.min.apply(null, ada.map(function(p){ return p.y; })), Math.max.apply(null, ada.map(function(p){ return p.y; })));
        function px(v){ return L + (v - sx.lo) / (sx.hi - sx.lo) * (W - L - R); }
        function py(v){ return H - B - (v - sy.lo) / (sy.hi - sy.lo) * (H - T - B); }
        function angkaSumbu(nama, v){ return VAR[nama].persen ? fmt(100 * v, 1) : VAR[nama].tampil(v); }
        var g = '';
        for(var v = sy.lo; v <= sy.hi + 1e-9; v += sy.step) g += '<line class="dg-grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + py(v) + '" y2="' + py(v) + '"/><text class="dg-angka" x="' + (L - 8) + '" y="' + (py(v) + 3.5) + '" text-anchor="end">' + angkaSumbu(y, v) + '</text>';
        for(v = sx.lo; v <= sx.hi + 1e-9; v += sx.step) g += '<line class="dg-grid" y1="' + T + '" y2="' + (H - B) + '" x1="' + px(v) + '" x2="' + px(v) + '"/><text class="dg-angka" y="' + (H - B + 16) + '" x="' + px(v) + '" text-anchor="middle">' + angkaSumbu(x, v) + '</text>';
        g += '<text class="dg-sumbu" x="' + ((L + W - R) / 2) + '" y="' + (H - 12) + '" text-anchor="middle">' + esc(VAR[x].judul) + '</text>';
        g += '<text class="dg-sumbu" transform="translate(16 ' + ((T + H - B) / 2) + ') rotate(-90)" text-anchor="middle">' + esc(VAR[y].judul) + '</text>';
        /* label nama: tidak boleh bertumpuk; yang terpilih selalu diberi label */
        var kotak = [], label = '';
        ada.slice().sort(function(a, b){ return (b.k.id === terpilih) - (a.k.id === terpilih) || b.y - a.y; }).forEach(function(p){
          var tx = px(p.x) + 7, ty = py(p.y) + 3.5, w = p.k.nama.length * 5.4, b = [tx, ty - 9, tx + w, ty + 2];
          if(b[2] > W - R){ tx = px(p.x) - 7 - w; b = [tx, ty - 9, tx + w, ty + 2]; }
          var tabrak = kotak.some(function(q){ return !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]); });
          if(tabrak && p.k.id !== terpilih) return;
          kotak.push(b);
          label += '<text class="dg-nama' + (p.k.id === terpilih ? ' terpilih' : '') + '" x="' + tx + '" y="' + ty + '">' + esc(p.k.nama) + '</text>';
        });
        g += ada.map(function(p){
          return '<circle class="dg-titik' + (p.k.id === terpilih ? ' terpilih' : '') + '" data-k="' + p.k.id + '" cx="' + px(p.x) + '" cy="' + py(p.y) + '" r="' + (p.k.id === terpilih ? 6 : 4.5) + '"/>';
        }).join('') + label;
        el('dgSvg').innerHTML = g;

        /* tabel angka di balik diagram */
        el('dgTabel').innerHTML = '<thead><tr><th>Kab/kota</th><th class="angka-sel">' + esc(VAR[x].judul) + '</th><th class="angka-sel">' + esc(VAR[y].judul) + '</th></tr></thead><tbody>'
          + titik.slice().sort(function(a, b){ return a.k.nama < b.k.nama ? -1 : 1; }).map(function(p){
            return '<tr data-k="' + p.k.id + '"' + (p.k.id === terpilih ? ' class="terpilih"' : '') + '><td>' + esc(p.k.nama) + '</td><td class="angka-sel">' + tampilV(x, p.x) + '</td><td class="angka-sel">' + tampilV(y, p.y) + '</td></tr>';
          }).join('') + '</tbody>';
        var t = terpilih && KAB[terpilih];
        el('dgTerpilih').innerHTML = t ? '<b>' + esc(namaLengkap(t)) + '</b>: ' + esc(VAR[x].pendek) + ' ' + tampilV(x, VAR[x].f(t, tahun)) + '; '
          + esc(VAR[y].pendek) + ' ' + tampilV(y, VAR[y].f(t, tahun)) + '.' : '<span class="dg-petunjuk">Tekan satu titik untuk melihat angkanya.</span>';
      }
      el('dgX').onchange = function(){ x = this.value; gambar(); };
      el('dgY').onchange = function(){ y = this.value; gambar(); };
      el('dgTahun').addEventListener('click', function(e){
        var b = e.target.closest('button[data-t]'); if(!b) return;
        tahun = b.dataset.t;
        this.querySelectorAll('button').forEach(function(q){ q.classList.toggle('active', q === b); });
        gambar();
      });
      el('dgCari').addEventListener('change', function(){
        var v = this.value.trim().toLowerCase(), k = DAFTAR.filter(function(d){ return d.nama.toLowerCase() === v; })[0];
        if(k){ terpilih = k.id; gambar(); }
      });
      function pilih(e){ var t = e.target.closest('[data-k]'); if(!t) return; terpilih = t.dataset.k; gambar(); }
      el('dgSvg').addEventListener('click', pilih);
      el('dgTabel').addEventListener('click', pilih);
      el('dgSvg').addEventListener('mousemove', function(e){
        var t = e.target.closest('circle[data-k]'), tip = el('dgTip');
        if(!t){ tip.hidden = true; return; }
        var k = KAB[t.dataset.k], kot = el('dgSvg').parentNode.getBoundingClientRect();
        tip.innerHTML = '<b>' + esc(namaLengkap(k)) + '</b><br>' + esc(VAR[x].pendek) + ': ' + tampilV(x, VAR[x].f(k, tahun)) + '<br>' + esc(VAR[y].pendek) + ': ' + tampilV(y, VAR[y].f(k, tahun));
        tip.hidden = false;
        tip.style.left = Math.min(e.clientX - kot.left + 12, kot.width - 220) + 'px';
        tip.style.top = (e.clientY - kot.top + 12) + 'px';
      });
      el('dgSvg').addEventListener('mouseleave', function(){ el('dgTip').hidden = true; });
      el('dgUnduh').onclick = function(){
        var baris = [['kab_kota', VAR[x].judul, VAR[y].judul].join(',')].concat(DAFTAR.map(function(k){
          var a = VAR[x].f(k, tahun), b = VAR[y].f(k, tahun);
          return ['"' + k.nama + '"', a == null ? '' : a, b == null ? '' : b].join(',');
        }));
        var url = URL.createObjectURL(new Blob([baris.join('\n')], {type:'text/csv'}));
        var a = document.createElement('a'); a.href = url; a.download = 'green-jobs-jabar-diagram-' + tahun + '.csv'; a.click();
        setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
      };
      gambar();
    }
  }).catch(function(e){
    console.error(e);
    var tabel = el('tabelUtama'); if(tabel) tabel.innerHTML = '<tbody><tr><td>Data tabel Jawa Barat gagal dimuat.</td></tr></tbody>';
  });
})();
