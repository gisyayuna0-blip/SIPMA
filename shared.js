/**
 * shared.js
 * State data, utilitas, navigasi, toast, dan modal bersama (izin manual, reset, kelola siswa).
 */
// ==========================================================
// STATE DATA (localStorage)
// ==========================================================
let masterSiswa = JSON.parse(
  localStorage.getItem("edisiplin_master_v1"),
) || [
  { nis: "1001", nama: "Ahmad Fauzan", kelas: "X MP 1" },
  { nis: "1002", nama: "Budi Santoso", kelas: "X MP 1" },
  { nis: "1003", nama: "Citra Lestari", kelas: "X MP 2" },
  { nis: "1004", nama: "Dewi Anggraini", kelas: "X MP 3" },
  { nis: "1005", nama: "Eko Prasetyo", kelas: "X TKJ/RPL" },
  { nis: "1006", nama: "Fajar Nugroho", kelas: "X DKV" },
  { nis: "1007", nama: "Gita Permata", kelas: "X Farmasi" },
  { nis: "1008", nama: "Hendra Wijaya", kelas: "X AKT" },
  { nis: "1101", nama: "Intan Sari", kelas: "XI MP 1" },
  { nis: "1102", nama: "Joko Susilo", kelas: "XI MP 2" },
  { nis: "1103", nama: "Kartika Putri", kelas: "XI MP 3" },
  { nis: "1104", nama: "Lukman Hakim", kelas: "XI TKJ" },
  { nis: "1105", nama: "Maya Rahmawati", kelas: "XI DKV" },
  { nis: "1106", nama: "Nanda Pratama", kelas: "XI RPL" },
  { nis: "1107", nama: "Olivia Putri", kelas: "XI Farmasi" },
  { nis: "1108", nama: "Putra Ramadhan", kelas: "XI AKT 1" },
  { nis: "1109", nama: "Qoriatul Aini", kelas: "XI AKT 2" },
  { nis: "1201", nama: "Rizky Hidayat", kelas: "XII MP 1" },
  { nis: "1202", nama: "Siti Nurhaliza", kelas: "XII MP 2" },
  { nis: "1203", nama: "Taufik Hidayat", kelas: "XII MP 3" },
  { nis: "1204", nama: "Umar Bakri", kelas: "XII TKJ" },
  { nis: "1205", nama: "Vina Panduwinata", kelas: "XII RPL" },
  { nis: "1206", nama: "Wahyu Saputra", kelas: "XII DKV" },
  { nis: "1207", nama: "Xena Maharani", kelas: "XII Farmasi" },
  { nis: "1208", nama: "Yusuf Mansur", kelas: "XII AKT" },
];

let logAbsensi =
  JSON.parse(localStorage.getItem("edisiplin_log_v1")) || {};
let aktivitasTerbaru =
  JSON.parse(localStorage.getItem("edisiplin_act_v1")) || [];
let jadwalSekolah = JSON.parse(
  localStorage.getItem("edisiplin_jadwal_v1"),
) || {
  masuk: "07:00",
  batasTelat: "07:15",
  istirahat: "10:00",
  pulang: "15:00",
};

let modeScannerAktif = "gerbang";
let subTabSanksiAktif = "belum";
let html5QrcodeScanner = null;
let lastScannedCode = "";
let lastScanTime = 0;
function putarSuara(tipe) {
  try {
    const audioCtx = new (
      window.AudioContext || window.webkitAudioContext
    )();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (tipe === "sukses") {
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.01,
        audioCtx.currentTime + 0.3,
      );
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } else {
      osc.frequency.setValueAtTime(220, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.01,
        audioCtx.currentTime + 0.4,
      );
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    }
  } catch (e) {
    console.log("Audio belum aktif:", e);
  }
}
function updateWaktu() {
  const now = new Date();
  const opsiTanggal = {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const tglStr = now.toLocaleDateString("id-ID", opsiTanggal);
  const jamStr = now.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const hDate = document.getElementById("header-date");
  const lClock = document.getElementById("live-clock");
  const sDate = document.getElementById("sidebar-date");
  const sClock = document.getElementById("sidebar-clock");

  if (hDate) hDate.innerText = tglStr;
  if (lClock) lClock.innerText = jamStr;
  if (sDate) sDate.innerText = tglStr;
  if (sClock) sClock.innerText = jamStr;
}
setInterval(updateWaktu, 1000);
updateWaktu();
function pindahTab(namaTab) {
  ["beranda", "scanner", "sanksi", "jadwal", "rekap"].forEach((tab) => {
    const el = document.getElementById(`view-${tab}`);
    if (el) el.classList.add("hidden");
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.remove("text-brand-600");
    btn.classList.add("text-slate-400");
  });

  document.querySelectorAll(".side-btn").forEach((btn) => {
    btn.classList.remove("bg-brand-50", "text-brand-700", "font-bold");
    btn.classList.add("text-slate-600", "font-semibold");
  });

  if (namaTab !== "scanner" && html5QrcodeScanner) {
    html5QrcodeScanner.clear().catch(() => {});
    html5QrcodeScanner = null;
  }

  const targetView = document.getElementById(`view-${namaTab}`);
  if (targetView) targetView.classList.remove("hidden");

  const activeNav = document.getElementById(`nav-${namaTab}`);
  if (activeNav) {
    activeNav.classList.remove("text-slate-400");
    activeNav.classList.add("text-brand-600");
  }

  const activeSide = document.getElementById(`side-${namaTab}`);
  if (activeSide) {
    activeSide.classList.remove("text-slate-600", "font-semibold");
    activeSide.classList.add(
      "bg-brand-50",
      "text-brand-700",
      "font-bold",
    );
  }

  const desktopTitle = document.getElementById("desktop-page-title");
  if (desktopTitle) {
    const judulMap = {
      beranda: "Beranda",
      scanner: "Pos Scanner & Absensi QR",
      sanksi: "Pos 2: Eksekusi Sanksi / Tindak Lanjut",
      jadwal: "Pengaturan Jadwal Absensi",
      rekap: "Rekap & Laporan Kehadiran",
    };
    desktopTitle.innerText = judulMap[namaTab] || "SIPMA";
  }

  if (window.SIPMA_LOADER) SIPMA_LOADER.tandaiHalaman(namaTab);

  if (namaTab === "beranda") updateDashboard();
  if (namaTab === "sanksi") renderDaftarSanksi();
  if (namaTab === "jadwal") muatFormJadwal();
  if (namaTab === "rekap") renderRekap();
}
function catatAktivitas(judul, deskripsi, tipe) {
  const jam = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
  aktivitasTerbaru.unshift({ id: "LOG-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7), tanggal: tglLokal(), judul, deskripsi, tipe, jam });
  if (aktivitasTerbaru.length > 20) aktivitasTerbaru.pop();
}
// ==========================================================
// MODAL BERSAMA: RESET & IZIN MANUAL
// ==========================================================
function bukaModalReset() {
  document.getElementById("reset-modal").classList.remove("hidden");
}

function tutupModalReset() {
  document.getElementById("reset-modal").classList.add("hidden");
}

function eksekusiReset() {
  cekHariBaru();
  Object.keys(logAbsensi).forEach((nis) => {
    logAbsensi[nis] = { status: "Belum Dicek", jamGerbang: "-", keterangan: "", sanksiSelesai: false, jamSanksi: "-", diubah: Date.now() };
  });
  aktivitasTerbaru = [];
  simpanData();
  tutupModalReset();
  renderRekap();
  renderDaftarSanksi();
  updateDashboard();
  putarSuara("sukses");
  tampilkanToast(
    "success",
    "Data Direset",
    "Seluruh catatan absensi hari ini telah dikosongkan.",
  );
}

function bukaModalIzinManual(kelasDefault = null, namaDefault = "") {
  const selectKelas = document.getElementById("izin-kelas-select");
  if (kelasDefault) {
    selectKelas.value = kelasDefault;
  }
  document.getElementById("izin-nama-input").value = namaDefault;
  document.getElementById("izin-alasan-input").value = "";
  document.querySelector(
    'input[name="izin-jenis"][value="Izin"]',
  ).checked = true;

  updateSaranSiswaIzin();
  document.getElementById("izin-manual-modal").classList.remove("hidden");
}

function tutupModalIzinManual() {
  document.getElementById("izin-manual-modal").classList.add("hidden");
}

function updateSaranSiswaIzin() {
  const kelasDipilih = document.getElementById("izin-kelas-select").value;
  const datalist = document.getElementById("izin-siswa-datalist");
  const siswaKelas = masterSiswa.filter((s) => s.kelas === kelasDipilih);
  datalist.innerHTML = siswaKelas
    .map((s) => `<option value="${esc(s.nama)}">`)
    .join("");
}

function simpanIzinManual() {
  const kelas = document.getElementById("izin-kelas-select").value;
  const namaInput = rapikan(document.getElementById("izin-nama-input").value);
  const jenis = document.querySelector(
    'input[name="izin-jenis"]:checked',
  ).value;
  const alasan = document
    .getElementById("izin-alasan-input")
    .value.trim();

  if (!namaInput) {
    tampilkanToast(
      "error",
      "Nama Kosong",
      "Silakan tulis nama siswa terlebih dahulu.",
    );
    putarSuara("peringatan");
    return;
  }

  let siswa = masterSiswa.find(
    (s) =>
      s.kelas === kelas &&
      rapikan(s.nama).toLowerCase() === namaInput.toLowerCase(),
  );

  if (!siswa) {
    if (!confirm(`"${namaInput}" belum terdaftar di kelas ${kelas}. Tambahkan sebagai siswa baru?`)) return;
    const nisBaru = "M" + Date.now().toString(36).toUpperCase();
    siswa = { nis: nisBaru, nama: namaInput, kelas: kelas, diubah: Date.now() };
    masterSiswa.push(siswa);
  }

  cekHariBaru();
  if (!bolehTimpaTelat(siswa, jenis)) return;

  logAbsensi[siswa.nis] = {
    status: jenis,
    jamGerbang: "-",
    keterangan: alasan || `${jenis} (Input Manual)`,
    sanksiSelesai: false,
    jamSanksi: "-",
    diubah: Date.now(),
  };

  catatAktivitas(
    `${siswa.nama} (${siswa.kelas})`,
    `${jenis} Manual${alasan ? ": " + alasan : ""}`,
    "warning",
  );
  simpanData();
  tutupModalIzinManual();

  segarkan();

  putarSuara("sukses");
  tampilkanToast(
    "success",
    `${jenis} Tersimpan`,
    `${siswa.nama} (${kelas}) dicatat ${jenis}.`,
  );
}
function simpanData(kirim = true) {
  localStorage.setItem("edisiplin_master_v1", JSON.stringify(masterSiswa));
  localStorage.setItem("edisiplin_log_v1", JSON.stringify(logAbsensi));
  localStorage.setItem("edisiplin_act_v1", JSON.stringify(aktivitasTerbaru));
  if (kirim && sheetsUrl()) {
    localStorage.setItem("sipma_sync_pending", String(Date.now()));
    clearTimeout(window.sipmaSheetsSyncTimer);
    window.sipmaSheetsSyncTimer = setTimeout(() => sinkronKeSheets(true), 1200);
  }
}
// ==========================================================
// UTILITAS, RIWAYAT (IndexedDB), KELOLA SISWA
// ==========================================================
function tglLokal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function esc(t) {
  return String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
function bersihkanNis(v) {
  return String(v ?? "").replace(/[^A-Za-z0-9._\/-]/g, "");
}
function selCsv(v) {
  let t = String(v ?? "");
  if (/^[=+@]/.test(t)) t = "'" + t;
  return `"${t.replace(/"/g, '""')}"`;
}
let riwayatAbsensi = {};
const dbSiap = new Promise((ok) => {
  try {
    const req = indexedDB.open("sipma", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("data");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => ok(null);
  } catch (e) {
    ok(null);
  }
});
async function dbAksi(mode, aksi) {
  const db = await dbSiap;
  if (!db) throw new Error("IndexedDB tidak tersedia");
  return new Promise((ok, gagal) => {
    const tx = db.transaction("data", mode);
    const req = aksi(tx.objectStore("data"));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => gagal(tx.error);
  });
}
// Salinan sementara di localStorage dihapus hanya setelah tersimpan di IndexedDB
async function simpanHari(tanggal) {
  const kunci = "edisiplin_arsip_" + tanggal;
  const isi = riwayatAbsensi[tanggal];
  try { localStorage.setItem(kunci, JSON.stringify(isi)); } catch (e) {}
  try {
    await dbAksi("readwrite", (st) => st.put(isi, "hari:" + tanggal));
    localStorage.removeItem(kunci);
  } catch (e) {
    console.warn("Riwayat belum tersimpan permanen:", e);
  }
}
async function muatRiwayat() {
  const tambah = (tanggal, log) => {
    if (tanggal === tanggalAktif) {
      for (const nis in log) logAbsensi[nis] ||= log[nis];
    } else riwayatAbsensi[tanggal] = { ...log, ...riwayatAbsensi[tanggal] };
  };
  try {
    const rentang = IDBKeyRange.bound("hari:", "hari:~");
    const kunci = await dbAksi("readonly", (st) => st.getAllKeys(rentang));
    const nilai = await dbAksi("readonly", (st) => st.getAll(rentang));
    kunci.forEach((k, i) => tambah(k.slice(5), nilai[i]));
  } catch (e) {}
  // pindahkan data lama dari localStorage
  const lama = JSON.parse(localStorage.getItem("edisiplin_riwayat_v1")) || {};
  const arsip = Object.keys(localStorage).filter((k) => k.startsWith("edisiplin_arsip_"));
  arsip.forEach((k) => (lama[k.slice(16)] = JSON.parse(localStorage.getItem(k))));
  for (const tanggal in lama) {
    tambah(tanggal, lama[tanggal]);
    if (riwayatAbsensi[tanggal]) await simpanHari(tanggal);
  }
  localStorage.removeItem("edisiplin_riwayat_v1");
  localStorage.removeItem("sipma_terkirim_v1");
}
let daftarHapus = JSON.parse(localStorage.getItem("edisiplin_hapus_v1")) || [];
// Riwayat kenaikan kelas (sheet Kenaikan_Kelas)
let daftarKenaikan = JSON.parse(localStorage.getItem("edisiplin_kenaikan_v1")) || [];
function catatKenaikanKelas(lama, baru) {
  const urutan = { X: 1, XI: 2, XII: 3 };
  const asal = nilaiKelasSiswa(lama), tujuan = nilaiKelasSiswa(baru);
  if (!urutan[asal.tingkat] || !urutan[tujuan.tingkat] || urutan[tujuan.tingkat] <= urutan[asal.tingkat]) return;
  daftarKenaikan = daftarKenaikan.filter((k) => k.NIS !== baru.nis);
  daftarKenaikan.push({ TANGGAL_PROSES: tglLokal(), NIS: baru.nis, NAMA_SISWA: baru.nama, JURUSAN: tujuan.jurusan, KELAS_ASAL: lama.kelas, KELAS_TUJUAN: baru.kelas, STATUS: "Naik Kelas" });
  localStorage.setItem("edisiplin_kenaikan_v1", JSON.stringify(daftarKenaikan));
}
let tanggalAktif = localStorage.getItem("edisiplin_tanggal_v1") || tglLokal();

// Siswa contoh bawaan tidak ikut dikirim ke Google Sheets
const SISWA_CONTOH = ["1001|Ahmad Fauzan","1002|Budi Santoso","1003|Citra Lestari","1004|Dewi Anggraini","1005|Eko Prasetyo","1006|Fajar Nugroho","1007|Gita Permata","1008|Hendra Wijaya","1101|Intan Sari","1102|Joko Susilo","1103|Kartika Putri","1104|Lukman Hakim","1105|Maya Rahmawati","1106|Nanda Pratama","1107|Olivia Putri","1108|Putra Ramadhan","1109|Qoriatul Aini","1201|Rizky Hidayat","1202|Siti Nurhaliza","1203|Taufik Hidayat","1204|Umar Bakri","1205|Vina Panduwinata","1206|Wahyu Saputra","1207|Xena Maharani","1208|Yusuf Mansur"];
masterSiswa.forEach((s) => {
  if (!s.diubah && SISWA_CONTOH.includes(`${s.nis}|${s.nama}`)) s.demo = true;
});

Object.values(logAbsensi).forEach((r) => (r.diubah ||= 1));

function cekHariBaru() {
  const hariIni = tglLokal();
  localStorage.setItem("edisiplin_tanggal_v1", tanggalAktif);
  if (tanggalAktif === hariIni) return false;
  if (Object.keys(logAbsensi).length) {
    riwayatAbsensi[tanggalAktif] = logAbsensi;
    simpanHari(tanggalAktif);
  }
  logAbsensi = riwayatAbsensi[hariIni] || {};
  delete riwayatAbsensi[hariIni];
  tanggalAktif = hariIni;
  localStorage.setItem("edisiplin_tanggal_v1", tanggalAktif);
  localStorage.setItem("edisiplin_log_v1", JSON.stringify(logAbsensi));
  return true;
}
function bolehTimpaTelat(siswa, statusBaru) {
  const rec = logAbsensi[siswa.nis];
  if (rec?.status !== "Terlambat") return true;
  return confirm(`${siswa.nama} tercatat TERLAMBAT pukul ${rec.jamGerbang}. Ganti menjadi ${statusBaru}? Catatan terlambat dan sanksinya akan dihapus.`);
}
function bukaIzinSiswa(nis) {
  const s = masterSiswa.find((x) => x.nis === nis);
  if (s) bukaModalIzinManual(s.kelas, s.nama);
}
function isiPilihanKelas() {
  ["select-kelas-osis", "filter-rekap-kelas", "izin-kelas-select", "siswa-kelas-list"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    const ada = [...el.querySelectorAll("option")].map((o) => o.value);
    [...new Set(masterSiswa.map((s) => s.kelas))].forEach((k) => {
      if (k && !ada.includes(k)) el.appendChild(new Option(id === "select-kelas-osis" || id === "izin-kelas-select" ? `Kelas ${k}` : k, k));
    });
  });
}
function terlihat(id) {
  const el = document.getElementById(id);
  return !!el && !el.classList.contains("hidden");
}
function segarkan() {
  isiPilihanKelas();
  updateDashboard();
  if (terlihat("view-sanksi")) renderDaftarSanksi();
  if (terlihat("view-scanner") && modeScannerAktif === "osis") renderDaftarSiswaKelas();
  if (terlihat("view-rekap")) renderRekap();
  if (terlihat("siswa-modal")) renderKelolaSiswa();
}

function rapikan(t) {
  return String(t || "").trim().replace(/\s+/g, " ");
}
function cariNis(nis) {
  const dicari = String(nis).trim().toLowerCase();
  return masterSiswa.find((s) => s.nis === nis) || masterSiswa.find((s) => s.nis.toLowerCase() === dicari);
}
function nisGanda(daftar) {
  const lihat = new Set(), ganda = new Set();
  daftar.forEach((v) => {
    const n = String(v ?? "").trim().toLowerCase();
    if (!n) return;
    if (lihat.has(n)) ganda.add(String(v).trim());
    lihat.add(n);
  });
  return [...ganda];
}
function cekNisGanda() {
  const nis = document.getElementById("siswa-nis").value.trim();
  const pemilik = !nisDiubah && nis && cariNis(nis);
  const el = document.getElementById("siswa-peringatan");
  el.textContent = pemilik ? `NIS sudah dipakai ${pemilik.nama} (${pemilik.kelas}).` : "";
  el.classList.toggle("hidden", !pemilik);
}

// Tab lain mengubah data: pakai data terbaru agar tidak saling menimpa
window.addEventListener("storage", (e) => {
  const baca = () => JSON.parse(e.newValue);
  if (!e.newValue) return;
  if (e.key === "edisiplin_master_v1") masterSiswa = baca();
  else if (e.key === "edisiplin_log_v1") logAbsensi = baca();
  else if (e.key === "edisiplin_act_v1") aktivitasTerbaru = baca();
  else if (e.key === "edisiplin_hapus_v1") daftarHapus = baca();
  else if (e.key === "edisiplin_kenaikan_v1") daftarKenaikan = baca();
  else if (e.key === "edisiplin_jadwal_v1") jadwalSekolah = baca();
  else if (e.key === "edisiplin_tanggal_v1") tanggalAktif = e.newValue;
  else return;
  clearTimeout(window.sipmaSegarTimer);
  window.sipmaSegarTimer = setTimeout(segarkan, 100);
});

let nisDiubah = null;
function bukaKelolaSiswa() {
  isiPilihanKelas();
  resetFormSiswa();
  renderKelolaSiswa();
  document.getElementById("siswa-modal").classList.remove("hidden");
}
function tutupKelolaSiswa() {
  document.getElementById("siswa-modal").classList.add("hidden");
}
function resetFormSiswa() {
  nisDiubah = null;
  document.getElementById("siswa-peringatan").classList.add("hidden");
  ["siswa-nis", "siswa-nama", "siswa-kelas"].forEach((id) => (document.getElementById(id).value = ""));
  document.getElementById("siswa-nis").disabled = false;
  document.getElementById("siswa-simpan").textContent = "Tambah Siswa";
}
function renderKelolaSiswa() {
  const box = document.getElementById("siswa-daftar");
  if (!box) return;
  const cari = document.getElementById("siswa-cari").value.trim().toLowerCase();
  const hasil = masterSiswa.filter((s) => `${s.nis} ${s.nama} ${s.kelas}`.toLowerCase().includes(cari));
  const ganda = nisGanda(masterSiswa.map((s) => s.nis));
  const info = document.getElementById("siswa-info-ganda");
  info.textContent = ganda.length ? `PERINGATAN: NIS ganda ditemukan (${ganda.join(", ")}). Hapus atau perbaiki salah satunya.` : "";
  info.classList.toggle("hidden", !ganda.length);
  box.innerHTML = hasil.slice(0, 50).map((s) => `
    <div class="py-2.5 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <p class="text-sm font-bold text-slate-800 truncate">${esc(s.nama)}</p>
        <p class="text-[11px] text-slate-500">NIS: ${esc(s.nis)} • ${esc(s.kelas)}</p>
      </div>
      <div class="flex gap-1.5 shrink-0">
        <button onclick="ubahSiswa('${s.nis}')" class="tombol-sentuh text-xs font-bold px-3 rounded-xl bg-slate-100 text-slate-700">Ubah</button>
        <button onclick="hapusSiswa('${s.nis}')" class="tombol-sentuh text-xs font-bold px-3 rounded-xl bg-rose-50 text-rose-700">Hapus</button>
      </div>
    </div>`).join("") || `<p class="text-xs text-slate-400 text-center py-4">Siswa tidak ditemukan.</p>`;
  if (hasil.length > 50) box.innerHTML += `<p class="text-xs text-slate-500 text-center py-3">Menampilkan 50 dari ${hasil.length}. Ketik di kolom cari.</p>`;
}
function ubahSiswa(nis) {
  const s = masterSiswa.find((x) => x.nis === nis);
  if (!s) return;
  nisDiubah = nis;
  document.getElementById("siswa-nis").value = s.nis;
  document.getElementById("siswa-nis").disabled = true;
  document.getElementById("siswa-nama").value = s.nama;
  document.getElementById("siswa-kelas").value = s.kelas;
  document.getElementById("siswa-simpan").textContent = "Simpan Perubahan";
}
function simpanSiswa() {
  const nis = document.getElementById("siswa-nis").value.trim();
  const nama = rapikan(document.getElementById("siswa-nama").value);
  const kelas = document.getElementById("siswa-kelas").value.trim().replace(/\s+/g, " ");
  if (!nis || !nama || !kelas) return tampilkanToast("error", "Data Belum Lengkap", "Isi NIS, nama, dan kelas.");
  if (nis !== bersihkanNis(nis)) return tampilkanToast("error", "NIS Tidak Valid", "NIS hanya boleh huruf, angka, titik, garis.");
  const pemilik = !nisDiubah && cariNis(nis);
  if (pemilik) {
    cekNisGanda();
    putarSuara("peringatan");
    tampilkanToast("error", "NIS Sudah Ada", `NIS ${nis} sudah dipakai ${pemilik.nama}.`);
    return alert(`PERINGATAN: NIS DUPLIKAT\n\nNIS ${nis} sudah dipakai oleh ${pemilik.nama} (${pemilik.kelas}). Data tidak disimpan.`);
  }
  const kembar = masterSiswa.find((s) => s.nis !== nisDiubah && rapikan(s.nama).toLowerCase() === nama.toLowerCase() && s.kelas.toLowerCase() === kelas.toLowerCase());
  if (kembar && !confirm(`PERINGATAN: ${kembar.nama} di kelas ${kembar.kelas} sudah terdaftar dengan NIS ${kembar.nis}. Tetap simpan?`)) return;
  const lama = masterSiswa.find((s) => s.nis === nis);
  const data = { ...lama, nis, nama, kelas, diubah: Date.now() };
  delete data.demo;
  if (lama && lama.kelas !== kelas) catatKenaikanKelas(lama, data);
  if (lama) masterSiswa[masterSiswa.indexOf(lama)] = data;
  else masterSiswa.push(data);
  catatAktivitas(`${nama} (${kelas})`, lama ? "Data siswa diubah" : "Siswa ditambahkan", "success");
  simpanData();
  resetFormSiswa();
  segarkan();
  tampilkanToast("success", "Tersimpan", `Data ${nama} tersimpan.`);
}
function hapusSiswa(nis) {
  const s = masterSiswa.find((x) => x.nis === nis);
  if (!s || !confirm(`Hapus ${s.nama} (${s.kelas})?`)) return;
  const waktu = Date.now();
  if (!s.demo) {
    daftarHapus.push({ ID_HAPUS: `HPS-${nis}-${waktu}`, TANGGAL_HAPUS: tglLokal(), NIS: nis, NAMA_SISWA: s.nama, KELAS_TERAKHIR: s.kelas, JURUSAN: nilaiKelasSiswa(s).jurusan, ALASAN_HAPUS: "Dihapus dari aplikasi", DIUBAH: waktu });
    localStorage.setItem("edisiplin_hapus_v1", JSON.stringify(daftarHapus));
  }
  masterSiswa = masterSiswa.filter((x) => x.nis !== nis);
  catatAktivitas(`${s.nama} (${s.kelas})`, "Siswa dihapus", "warning");
  simpanData();
  resetFormSiswa();
  segarkan();
  tampilkanToast("warning", "Siswa Dihapus", `${s.nama} dihapus.`);
}
const riwayatSiap = muatRiwayat();

// Tombol kembali / tab lain: muat ulang agar data tidak basi
window.addEventListener("pageshow", (e) => e.persisted && location.reload());

let toastTimeout = null;
function tampilkanToast(tipe, judul, pesan) {
  const container = document.getElementById("toast-container");
  const icon = document.getElementById("toast-icon");
  const titleEl = document.getElementById("toast-title");
  const msgEl = document.getElementById("toast-message");

  if (tipe === "success") {
    icon.className = "fa-solid fa-circle-check text-emerald-400 text-lg";
  } else if (tipe === "warning") {
    icon.className = "fa-solid fa-clock text-amber-400 text-lg";
  } else {
    icon.className = "fa-solid fa-circle-xmark text-rose-400 text-lg";
  }

  titleEl.innerText = judul;
  msgEl.innerText = pesan;

  container.classList.remove("opacity-0", "-translate-y-4");
  container.classList.add("opacity-100", "translate-y-0");

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    container.classList.remove("opacity-100", "translate-y-0");
    container.classList.add("opacity-0", "-translate-y-4");
  }, 3000);
}

// ==========================================================
// INISIALISASI APLIKASI
// Dipanggil oleh loader.js setelah semua halaman & script dimuat
// (pengganti event DOMContentLoaded/load pada file tunggal lama).
// ==========================================================
function inisialisasiSIPMA() {
  cekHariBaru();
  isiPilihanKelas();
  updateDashboard();

  if (sheetsUrl()) {
    if (localStorage.getItem("sipma_sync_pending")) sinkronKeSheets(true);
    else muatDariSheets().catch((e) => statusSheets("Gagal memuat data: " + e.message));
    setInterval(() => {
      if (document.hidden || sedangSinkron) return;
      if (localStorage.getItem("sipma_sync_pending")) sinkronKeSheets(true);
      else muatDariSheets().catch(() => {});
    }, 30000);
  }

  setInterval(() => {
    if (cekHariBaru()) segarkan();
  }, 30000);
}
