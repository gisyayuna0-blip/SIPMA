/**
 * Kode.gs — Router API Tunggal untuk SIPMA & Admin Data Siswa
 * Spreadsheet ID: 1kubHG4FDHMA80ffo6qg9cOkMbRL1ifpifg6i0eMunPg
 *
 * Cara Pasang:
 * 1. Buka Google Spreadsheet > Ekstensi > Apps Script.
 * 2. Tempel seluruh kode ini ke Kode.gs lalu Simpan.
 * 3. Pilih fungsi setupDatabase di atas lalu klik Jalankan (Run).
 * 4. Klik Terapkan > Deployment baru > Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja).
 * 5. Salin URL /exec lalu tempel ke:
 *    - SIPMA_Modular/frontend/js/config.js (WEB_APP_URL)
 *    - admin-data-siswa-modular/frontend/js/api-client.js (API_BASE_URL)
 */

const SPREADSHEET_ID = "1kubHG4FDHMA80ffo6qg9cOkMbRL1ifpifg6i0eMunPg";

const SCHEMA = {
  Master_Jurusan: ["KODE_JURUSAN", "NAMA_JURUSAN"],
  Riwayat: ["ID_LOG", "WAKTU_AKTIVITAS", "JENIS_AKSI", "DESKRIPSI_AKTIVITAS"],
  Data_Siswa: ["NIS", "NAMA", "JK", "ANGKATAN", "JURUSAN", "KELAS", "SUBKELAS"],
  Dashboard: ["KODE_JURUSAN", "NAMA_JURUSAN", "KELAS_X", "KELAS_XI", "KELAS_XII", "TOTAL_PERJURUSAN"],
  Kenaikan_Kelas: ["TANGGAL_PROSES", "NIS", "NAMA_SISWA", "JURUSAN", "KELAS_ASAL", "KELAS_TUJUAN", "STATUS"],
  Hapus_Massal: ["ID_HAPUS_MASSAL", "TANGGAL_HAPUS", "ANGKATAN", "JURUSAN", "JUMLAH_SISWA", "KETERANGAN"],
  Hapus_Personal: ["ID_HAPUS", "TANGGAL_HAPUS", "NIS", "NAMA_SISWA", "KELAS_TERAKHIR", "JURUSAN", "ALASAN_HAPUS"],
  Log_Pelanggaran: ["ID_PELANGGARAN", "TANGGAL", "JAM", "NIS", "NAMA_SISWA", "KELAS", "POIN", "KETERANGAN_PELANGGARAN"],
  Log_Kehadiran: ["ID_KEHADIRAN", "TANGGAL", "NIS", "NAMA_SISWA", "KELAS", "STATUS_KEHADIRAN"],
  Rekap_Kehadiran: ["NIS", "NAMA_SISWA", "KELAS", "TOTAL_SAKIT", "TOTAL_IZIN", "TOTAL_ALPA", "TOTAL_BOLOS", "SKOR_KEHADIRAN"],
  Rekap_Pelanggaran: ["NIS", "NAMA_SISWA", "KELAS", "JURUSAN", "JUMLAH_KASUS", "TOTAL_POIN", "STATUS_PERINGATAN"]
};

const KEY_FIELD = {
  Master_Jurusan: "KODE_JURUSAN",
  Riwayat: "ID_LOG",
  Data_Siswa: "NIS",
  Dashboard: "KODE_JURUSAN",
  Kenaikan_Kelas: "NIS",
  Hapus_Massal: "ID_HAPUS_MASSAL",
  Hapus_Personal: "ID_HAPUS",
  Log_Pelanggaran: "ID_PELANGGARAN",
  Log_Kehadiran: "ID_KEHADIRAN",
  Rekap_Kehadiran: "NIS",
  Rekap_Pelanggaran: "NIS"
};

function setupDatabase() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  Object.keys(SCHEMA).forEach(function(name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    const headers = SCHEMA[name];
    if (sh.getLastRow() === 0) {
      sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    }
  });
}

// Alias agar tetap kompatibel jika memanggil setupSIPMA()
function setupSIPMA() {
  setupDatabase();
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = params.action || "load";
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    if (action === "read") {
      const table = params.table;
      const data = readTable_(ss, table);
      return jsonOut_({ ok: true, success: true, data: data });
    }

    if (action === "get") {
      const table = params.table;
      const id = String(params.id || "");
      const keyCol = KEY_FIELD[table];
      const found = readTable_(ss, table).find(function(r) {
        return String(r[keyCol]) === id;
      }) || null;
      return jsonOut_({ ok: true, success: true, data: found });
    }

    // Default: action === "load" (untuk SIPMA)
    const sheets = {};
    Object.keys(SCHEMA).forEach(function(name) {
      sheets[name] = readTable_(ss, name);
    });
    return jsonOut_({
      ok: true,
      success: true,
      versi: 3,
      spreadsheetName: ss.getName(),
      sheets: sheets
    });
  } catch (err) {
    return jsonOut_({ ok: false, success: false, message: err.message });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const action = body.action;
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);

    if (action === "sync") {
      const incoming = body.sheets || {};
      const hapus = body.hapus || {};
      const replaceTables = ["Master_Jurusan", "Dashboard", "Rekap_Kehadiran", "Rekap_Pelanggaran"];

      Object.keys(incoming).forEach(function(table) {
        if (!SCHEMA[table]) return;
        if (replaceTables.indexOf(table) !== -1) {
          replaceTable_(ss, table, incoming[table]);
        } else {
          upsertRows_(ss, table, incoming[table]);
        }
      });

      Object.keys(hapus).forEach(function(table) {
        if (SCHEMA[table] && Array.isArray(hapus[table]) && hapus[table].length) {
          deleteByKeys_(ss, table, hapus[table]);
        }
      });

      const allSheets = {};
      Object.keys(SCHEMA).forEach(function(name) {
        allSheets[name] = readTable_(ss, name);
      });
      return jsonOut_({ ok: true, success: true, versi: 3, sheets: allSheets });
    }

    if (action === "replace") {
      replaceTable_(ss, body.table, body.data || []);
      return jsonOut_({ ok: true, success: true });
    }

    if (action === "create" || action === "update") {
      upsertRows_(ss, body.table, [body.data]);
      return jsonOut_({ ok: true, success: true });
    }

    if (action === "delete") {
      deleteByKeys_(ss, body.table, [body.id]);
      return jsonOut_({ ok: true, success: true });
    }

    return jsonOut_({ ok: false, success: false, message: "Action tidak dikenal: " + action });
  } catch (err) {
    return jsonOut_({ ok: false, success: false, message: err.message });
  } finally {
    lock.releaseLock();
  }
}

function readTable_(ss, name) {
  const sh = ss.getSheetByName(name);
  if (!sh || sh.getLastRow() < 2) return [];
  const headers = SCHEMA[name] || sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
  const values = sh.getRange(2, 1, sh.getLastRow() - 1, headers.length).getDisplayValues();
  return values.map(function(row) {
    const obj = {};
    headers.forEach(function(h, i) { obj[h] = row[i]; });
    return obj;
  });
}

function replaceTable_(ss, name, rows) {
  let sh = ss.getSheetByName(name);
  const headers = SCHEMA[name];
  if (!sh) sh = ss.insertSheet(name);
  sh.clearContents();
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
  if (!rows || !rows.length) return;
  const matrix = rows.map(function(r) {
    return headers.map(function(h) { return r[h] !== undefined ? r[h] : ""; });
  });
  sh.getRange(2, 1, matrix.length, headers.length).setValues(matrix);
}

function upsertRows_(ss, name, rows) {
  if (!rows || !rows.length) return;
  const keyCol = KEY_FIELD[name];
  const existing = readTable_(ss, name);
  const map = new Map(existing.map(function(r) { return [String(r[keyCol]), r]; }));
  rows.forEach(function(r) {
    const k = String(r[keyCol] || "");
    if (k) map.set(k, Object.assign({}, map.get(k) || {}, r));
  });
  replaceTable_(ss, name, Array.from(map.values()));
}

function deleteByKeys_(ss, name, keys) {
  const keyCol = KEY_FIELD[name];
  const set = new Set(keys.map(String));
  const filtered = readTable_(ss, name).filter(function(r) {
    return !set.has(String(r[keyCol]));
  });
  replaceTable_(ss, name, filtered);
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
