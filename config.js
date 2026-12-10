/**
 * config.js — PENGATURAN DATABASE GOOGLE SPREADSHEET SIPMA
 *
 * 1. Deploy Apps Script (folder appscript/) sebagai Aplikasi web.
 * 2. Tempel URL deployment yang berakhiran /exec ke WEB_APP_URL.
 * 3. Simpan, unggah ulang file ini ke hosting, lalu muat ulang aplikasi.
 *
 * Kosongkan WEB_APP_URL ("") untuk memakai penyimpanan lokal browser saja.
 * Cek koneksi: F12 > Console > ketik ujiKoneksiSheets()
 */
window.SIPMA_PENGATURAN = {
  WEB_APP_URL: "https://script.google.com/macros/s/TEMPEL_URL_DEPLOY_APPS_SCRIPT_KAMU/exec",

  // Sheet Master_Jurusan & Dashboard: kode jurusan (dari nama kelas) -> NAMA_JURUSAN.
  // Kode yang tidak ada di sini memakai kodenya sendiri sebagai nama.
  NAMA_JURUSAN: {
    MP: "Manajemen Perkantoran",
    AKT: "Akuntansi",
    TKJ: "Teknik Komputer dan Jaringan",
    RPL: "Rekayasa Perangkat Lunak",
    "TKJ/RPL": "Teknik Komputer dan Jaringan / Rekayasa Perangkat Lunak",
    DKV: "Desain Komunikasi Visual",
    Farmasi: "Farmasi",
  },

  // Sheet Log_Pelanggaran & Rekap_Pelanggaran: POIN tiap keterlambatan gerbang.
  // CONTOH — sesuaikan dengan tata tertib sekolah.
  POIN_PELANGGARAN: {
    TERLAMBAT: 5,      // poin untuk setiap kali terlambat
    PER_ATRIBUT: 2,    // tambahan poin untuk setiap atribut yang tidak lengkap
  },

  // Sheet Rekap_Pelanggaran: STATUS_PERINGATAN berdasarkan TOTAL_POIN (dicek dari poin terbesar).
  // CONTOH — sesuaikan dengan tata tertib sekolah.
  STATUS_PERINGATAN: [
    { minPoin: 75, status: "SP 3" },
    { minPoin: 50, status: "SP 2" },
    { minPoin: 25, status: "SP 1" },
  ],
  STATUS_AMAN: "Aman",
};
