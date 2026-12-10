/**
 * loader.js
 * 1. Memuat semua fragmen halaman dari folder pages/ ke <main id="app-content">.
 * 2. Memuat config.js (URL Web App), shared.js, api-client.js, dan js/pages/*.js secara berurutan.
 * 3. Menjalankan inisialisasiSIPMA() lalu membuka halaman sesuai alamat (#dashboard, #scanner-qr, ...).
 * Catatan: fetch() membutuhkan server HTTP/HTTPS (GitHub Pages, Live Server, dll), bukan file://.
 */
(function () {
  const VERSI = "6";
  const HALAMAN = [
    { file: "dashboard", tab: "beranda" },
    { file: "scanner-qr", tab: "scanner" },
    { file: "eksekusi-sanksi", tab: "sanksi" },
    { file: "pengaturan-jadwal", tab: "jadwal" },
    { file: "rekap-laporan", tab: "rekap" },
  ];
  const SCRIPT = [
    "js/config.js",
    "js/shared.js",
    "js/api-client.js",
    ...HALAMAN.map((h) => `js/pages/${h.file}.js`),
  ];

  function muatScript(src) {
    return new Promise((ok, gagal) => {
      const el = document.createElement("script");
      el.src = `${src}?v=${VERSI}`;
      el.async = false;
      el.onload = ok;
      el.onerror = () => gagal(new Error(`Gagal memuat ${src}`));
      document.body.appendChild(el);
    });
  }

  async function muatHalaman(h) {
    const res = await fetch(`pages/${h.file}.html?v=${VERSI}`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`Gagal memuat pages/${h.file}.html (${res.status})`);
    return res.text();
  }

  function halamanDariAlamat() {
    const kunci = location.hash.replace("#", "");
    return HALAMAN.find((h) => h.file === kunci || h.tab === kunci) || HALAMAN[0];
  }

  window.SIPMA_LOADER = {
    halaman: HALAMAN,
    tandaiHalaman(tab) {
      const h = HALAMAN.find((x) => x.tab === tab);
      if (h && location.hash !== "#" + h.file) history.replaceState(null, "", "#" + h.file);
    },
  };

  async function mulai() {
    const main = document.getElementById("app-content");
    try {
      const isi = await Promise.all(HALAMAN.map(muatHalaman));
      main.innerHTML = isi.join("\n");
      for (const src of SCRIPT) await muatScript(src);
      inisialisasiSIPMA();
      const awal = halamanDariAlamat();
      if (awal.tab === "scanner") bukaScanner("gerbang");
      else pindahTab(awal.tab);
      window.addEventListener("hashchange", () => {
        const h = halamanDariAlamat();
        if (document.getElementById("view-" + h.tab)?.classList.contains("hidden")) {
          h.tab === "scanner" ? bukaScanner("gerbang") : pindahTab(h.tab);
        }
      });
    } catch (e) {
      console.error(e);
      main.innerHTML = `<div class="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
        <b>Halaman SIPMA gagal dimuat.</b><br>${String(e.message).replace(/[<>&]/g, "")}<br><br>
        Buka aplikasi melalui server HTTP/HTTPS (misalnya GitHub Pages atau ekstensi Live Server di VS Code),
        bukan dengan klik ganda file index.html.</div>`;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mulai);
  else mulai();
})();
