/* Dua lapisan latar di peta SETARA (KOMITMEN), dipasang green-jobs/siapkan_setara.py sesudah app.js:
   1. Latar seluruh Indonesia (20 Okt 2026): semua kab/kota digambar abu-abu tipis di bawah peta Tila, supaya saat satu
      provinsi dipilih wilayah lain tetap tampak, seperti peta di dashboard KOMITMEN lain. Tidak bisa ditekan.
   2. Garis desa Jawa Barat: garis samar saat Jawa Barat dipilih dan peta diperbesar (zoom 9 ke atas).

   Keduanya digambar sebagai petak gambar (L.GridLayer, 256 piksel), bukan ratusan lapisan garis Leaflet. Alasannya
   (diukur 20 Okt 2026): lapisan garis biasa menghitung ulang semua titik tiap kali zoom berubah, sehingga mengganti zoom
   memakan ±300 ms dan peta terasa berat. Petak hanya digambar sekali per tingkat zoom dan dipakai ulang saat peta digeser.
   Data dibuat green-jobs/batas_setara.py: tiap garis atau cincin [x0, y0, dx1, dy1, ...] dalam 1/skala derajat. */
(function(){
  var ZOOM_DESA = 9;

  /* uraikan bentuk ringkas jadi deret [lng, lat] dan kotak batasnya */
  function urai(r, sk){
    var x = r[0], y = r[1], n = r.length / 2, xs = new Float64Array(n), ys = new Float64Array(n);
    xs[0] = x / sk; ys[0] = y / sk;
    for(var i = 2, k = 1; i < r.length; i += 2, k++){ x += r[i]; y += r[i + 1]; xs[k] = x / sk; ys[k] = y / sk; }
    var minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
    for(k = 0; k < n; k++){ if(xs[k] < minx) minx = xs[k]; if(xs[k] > maxx) maxx = xs[k]; if(ys[k] < miny) miny = ys[k]; if(ys[k] > maxy) maxy = ys[k]; }
    /* koordinat Web Mercator 0..1 (sama dengan EPSG:3857 milik Leaflet), dihitung sekali; saat menggambar petak cukup dikali
       skala zoom. Jauh lebih cepat daripada memanggil map.project() untuk tiap titik. */
    var mx = new Float64Array(n), my = new Float64Array(n);
    for(k = 0; k < n; k++){
      var la = Math.max(Math.min(ys[k], 85.0511), -85.0511) * Math.PI / 180;
      mx[k] = (xs[k] + 180) / 360;
      my[k] = (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2;
    }
    return {mx:mx, my:my, b:[minx, miny, maxx, maxy]};
  }
  function gabungKotak(a){
    var b = [Infinity, Infinity, -Infinity, -Infinity];
    a.forEach(function(c){ b[0] = Math.min(b[0], c.b[0]); b[1] = Math.min(b[1], c.b[1]); b[2] = Math.max(b[2], c.b[2]); b[3] = Math.max(b[3], c.b[3]); });
    return b;
  }

  /* lapisan petak umum: butir = {b:[minx,miny,maxx,maxy], bentuk:[{xs,ys}], isi:boolean} */
  var LapisPetak = L.GridLayer.extend({
    initialize: function(butir, gaya, opsi){ this._butir = butir; this._gaya = gaya; L.GridLayer.prototype.initialize.call(this, opsi); },
    createTile: function(c){
      var t = L.DomUtil.create('canvas'), d = window.devicePixelRatio || 1, ukuran = this.getTileSize();
      t.width = ukuran.x * d; t.height = ukuran.y * d;
      var ctx = t.getContext('2d'); ctx.scale(d, d);
      var peta = this._map, z = c.z, asal = c.scaleBy(ukuran);
      var nw = peta.unproject(asal, z), se = peta.unproject(asal.add(ukuran), z);
      var pad = 0.02, minx = nw.lng - pad, maxx = se.lng + pad, miny = se.lat - pad, maxy = nw.lat + pad;
      var g = this._gaya, skala = 256 * Math.pow(2, z);   /* ukuran dunia dalam piksel pada zoom z (petak 256 px) */
      ctx.lineJoin = 'round';
      this._butir.forEach(function(it){
        if(it.b[2] < minx || it.b[0] > maxx || it.b[3] < miny || it.b[1] > maxy) return;
        ctx.beginPath();
        it.bentuk.forEach(function(s){
          if(s.b[2] < minx || s.b[0] > maxx || s.b[3] < miny || s.b[1] > maxy) return;
          for(var k = 0; k < s.mx.length; k++){
            var px = s.mx[k] * skala - asal.x, py = s.my[k] * skala - asal.y;
            if(k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          if(it.isi) ctx.closePath();
        });
        if(it.isi){ ctx.fillStyle = g.isi; ctx.fill('evenodd'); }
        ctx.strokeStyle = g.garis; ctx.globalAlpha = g.alfa; ctx.lineWidth = g.tebal; ctx.stroke(); ctx.globalAlpha = 1;
      });
      return t;
    }
  });

  function pane(nama, z){
    var peta = state.leafletMap;
    if(!peta.getPane(nama)){ var p = peta.createPane(nama); p.style.zIndex = z; p.style.pointerEvents = 'none'; }
    return nama;
  }

  /* ---- 1. latar seluruh Indonesia: satu butir per kab/kota */
  function pasangLatar(){
    window.__bacaJsonGz('data/latar_kabkota.json.gz').then(function(d){
      var butir = d.kabkota.map(function(polys){
        var bentuk = [];
        polys.forEach(function(p){ p.forEach(function(c){ bentuk.push(urai(c, d.skala)); }); });
        return {b:gabungKotak(bentuk), bentuk:bentuk, isi:true};
      });
      new LapisPetak(butir, {isi:'#e3e8ec', garis:'#ffffff', alfa:1, tebal:0.6}, {pane:pane('latar', 350), updateWhenZooming:false, keepBuffer:4})
        .addTo(state.leafletMap);
    }).catch(function(e){ console.warn('Latar kab/kota gagal dimuat', e); });
  }

  /* ---- 2. garis desa Jawa Barat: satu butir per petak 0,25 derajat */
  var desa = null, memuat = false, lapisDesa = null;
  function perbaruiDesa(){
    var peta = state.leafletMap;
    var tampil = state.province === '32' && peta.getZoom() >= ZOOM_DESA;
    if(!tampil){ if(lapisDesa){ lapisDesa.remove(); lapisDesa = null; } return; }
    if(!desa){
      if(!memuat){
        memuat = true;
        window.__bacaJsonGz('data/desa_jabar.json.gz').then(function(d){
          desa = d.petak.map(function(garis){ var bentuk = garis.map(function(g){ return urai(g, d.skala); }); return {b:gabungKotak(bentuk), bentuk:bentuk, isi:false}; });
          perbaruiDesa();
        }).catch(function(e){ console.warn('Batas desa gagal dimuat', e); });
      }
      return;
    }
    if(lapisDesa) return;
    lapisDesa = new LapisPetak(desa, {garis:'#ffffff', alfa:0.3, tebal:0.5}, {pane:pane('desa', 405), updateWhenZooming:false, keepBuffer:4, minZoom:ZOOM_DESA})
      .addTo(peta);
  }

  function pasang(){
    if(typeof state === 'undefined' || !state.leafletMap){ setTimeout(pasang, 300); return; }
    pasangLatar();
    state.leafletMap.on('zoomend', perbaruiDesa);
    document.addEventListener('change', function(){ setTimeout(perbaruiDesa, 60); });
    perbaruiDesa();
  }
  pasang();
})();
