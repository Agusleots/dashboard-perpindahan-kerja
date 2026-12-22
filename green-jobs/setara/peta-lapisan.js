/* Lapisan dari dashboard KOMITMEN lain di peta green jobs (20 Okt 2026), dipasang siapkan_setara.py sesudah app.js.
   Satu lingkaran per kab/kota di atas warna green jobs; luas lingkaran sebanding dengan angkanya (seperti titik pembangkit
   berukuran kapasitas di dashboard pembangkit). Datanya data/lapisan_lain.json.gz, dibuat green-jobs/lapisan_lain.py dari
   paket data bersama di situs/data/paket/. Pilihan ada di panel kiri, kelompok "Lapisan dari dashboard lain"; legenda ukuran
   ikut tampil di kotak "Arti warna". Angka green jobs tidak berubah. */
(function(){
  var R_MAKS = 20;                       /* jari-jari (px) untuk nilai terbesar se-Indonesia */
  var D = null, lapis = null, pilih = '';
  var ANGKA = new Intl.NumberFormat('id-ID', {maximumFractionDigits:1});

  function siap(fn){ (function t(){ if(typeof state !== 'undefined' && state.leafletMap && document.querySelector('.kelompok-k')) fn(); else setTimeout(t, 250); })(); }
  function tahunUntuk(l){
    var t = state.year === 'delta' ? '2024' : String(state.year);
    return l.tahun.indexOf(t) >= 0 ? t : l.tahun[l.tahun.length - 1];
  }
  function satuan(l, v){ return ANGKA.format(v) + ' ' + l.satuan; }
  function jari(v, maks){ return v > 0 ? Math.max(2, R_MAKS * Math.sqrt(v / maks)) : 0; }
  function bulat(v){ var p = Math.pow(10, Math.floor(Math.log10(v))); return Math.round(v / p) * p; }

  function gambar(){
    if(lapis){ lapis.remove(); lapis = null; }
    legenda();
    if(!pilih || !D) return;
    var l = D.lapisan.filter(function(x){ return x.id === pilih; })[0], th = tahunUntuk(l), nilai = l.nilai[th] || {};
    var maks = Math.max.apply(null, Object.keys(nilai).map(function(k){ return nilai[k]; }).concat([1e-9]));
    var peta = state.leafletMap;
    if(!peta.getPane('lingkaran')){ var p = peta.createPane('lingkaran'); p.style.zIndex = 450; }
    // SVG mempertahankan tooltip lingkaran tanpa menutup area klik wilayah di sela-selanya.
    var r = L.svg({pane:'lingkaran', padding:0.3});
    var nama = {};
    globalThis.__SETARA_EMBEDDED_DATA.adm2.features.forEach(function(f){ nama[String(f.properties.district_code)] = f.properties.district_name_map; });
    /* lingkaran besar digambar dulu supaya yang kecil tetap terlihat di atasnya */
    var kode = Object.keys(nilai).filter(function(k){ return nilai[k] > 0 && D.pusat[k]; }).sort(function(a, b){ return nilai[b] - nilai[a]; });
    lapis = L.layerGroup(kode.map(function(k){
      var c = L.circleMarker(D.pusat[k], {pane:'lingkaran', renderer:r, radius:jari(nilai[k], maks), color:'#003a5d', weight:1, opacity:0.9,
                                          fillColor:'#cc9e42', fillOpacity:0.75});
      c.bindTooltip('<b>' + (nama[k] || k) + '</b><br>' + l.pendek + ' ' + th + ': <b>' + satuan(l, nilai[k]) + '</b><br><small>Dari dashboard ' + l.dashboard + '</small>',
                    {sticky:true, direction:'top'});
      return c;
    })).addTo(peta);
    legenda(l, th, maks);
  }

  /* legenda ukuran di kotak Arti warna: tiga lingkaran acuan */
  function legenda(l, th, maks){
    var kotak = document.querySelector('.kotak-warna-k .kw-isi');
    if(!kotak) return;
    var lama = kotak.querySelector('.kw-lingkaran'); if(lama) lama.remove();
    if(!l) return;
    var acuan = [bulat(maks), bulat(maks / 4), bulat(maks / 16)].filter(function(v, i, a){ return v > 0 && a.indexOf(v) === i; });
    var tinggi = 2 * R_MAKS + 4, svg = '<svg width="' + (2 * R_MAKS + 70) + '" height="' + tinggi + '" aria-hidden="true">';
    acuan.forEach(function(v){
      var rr = jari(v, maks), cy = tinggi - 2 - rr;
      svg += '<circle cx="' + (R_MAKS + 2) + '" cy="' + cy + '" r="' + rr + '" fill="#cc9e42" fill-opacity="0.35" stroke="#003a5d" stroke-width="1"/>'
        + '<line x1="' + (R_MAKS + 2) + '" x2="' + (2 * R_MAKS + 10) + '" y1="' + (cy - rr) + '" y2="' + (cy - rr) + '" stroke="#5e7183" stroke-width="0.6"/>'
        + '<text x="' + (2 * R_MAKS + 13) + '" y="' + (cy - rr + 3.5) + '" font-size="10.5" fill="#51677a" font-family="Lato, sans-serif">' + ANGKA.format(v) + '</text>';
    });
    svg += '</svg>';
    kotak.insertAdjacentHTML('beforeend', '<div class="kw-lingkaran"><div class="kw-judul">Lingkaran: ' + l.pendek + ' <span class="kw-tahun">' + th + '</span></div>'
      + '<div class="kw-sub">' + l.satuan + ' per kab/kota; luas lingkaran sebanding dengan angkanya.</div>' + svg
      + '<p class="kw-sumber">Dari dashboard <a href="' + l.tautan + '">' + l.dashboard + '</a>. Sumber: ' + l.sumber + '.</p></div>');
  }

  /* kelompok baru di panel kiri, bergaya sama dengan kelompok lain */
  function pasangPilihan(){
    var ruang = document.querySelector('#workers .cockpit-filter-panel .filter-workspace');
    if(!ruang || ruang.querySelector('.kelompok-lain')) return;
    var grup = {};
    D.lapisan.forEach(function(l){ (grup[l.dashboard] = grup[l.dashboard] || []).push(l); });
    var opsi = '<option value="">Tanpa lapisan</option>' + Object.keys(grup).map(function(g){
      return '<optgroup label="' + g + '">' + grup[g].map(function(l){ return '<option value="' + l.id + '">' + l.pendek + ' (' + l.satuan + ')</option>'; }).join('') + '</optgroup>';
    }).join('');
    var d = document.createElement('details');
    d.className = 'kelompok-k kelompok-lain'; d.open = true;
    d.innerHTML = '<summary>Lapisan dari dashboard lain</summary><div class="isi"><label>Lingkaran per kab/kota<select id="lapisanLain">' + opsi + '</select></label>'
      + '<p class="kecil-k">Ditumpuk di atas warna green jobs. Tahun mengikuti periode analisis bila datanya ada.</p></div>';
    var ringkas = ruang.querySelector('.kelompok-k:last-of-type');
    ruang.insertBefore(d, ringkas && /cakupan aktif/i.test(ringkas.textContent) ? ringkas : null);
    d.querySelector('select').addEventListener('change', function(){ pilih = this.value; gambar(); });
    document.getElementById('year-filter').addEventListener('change', function(){ setTimeout(gambar, 80); });
    document.addEventListener('skala-peta', function(){ if(pilih) setTimeout(function(){ legenda(D.lapisan.filter(function(x){ return x.id === pilih; })[0], tahunUntuk(D.lapisan.filter(function(x){ return x.id === pilih; })[0]), maksSekarang()); }, 20); });
  }
  function maksSekarang(){
    var l = D.lapisan.filter(function(x){ return x.id === pilih; })[0], n = l.nilai[tahunUntuk(l)] || {};
    return Math.max.apply(null, Object.keys(n).map(function(k){ return n[k]; }).concat([1e-9]));
  }

  siap(function(){
    window.__bacaJsonGz('data/lapisan_lain.json.gz').then(function(d){ D = d; window.__lapisanLain = d; pasangPilihan(); document.dispatchEvent(new Event('lapisan-lain-siap')); })
      .catch(function(e){ console.warn('Lapisan dashboard lain gagal dimuat', e); });
  });
})();
