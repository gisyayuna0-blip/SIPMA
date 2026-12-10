/**
 * api-client.js
 * Koneksi ke Google Apps Script Web App (11 sheet SIPMA): uji koneksi, sinkronisasi, dan ambil data.
 * Alamat Web App diatur di js/config.js.
 */
// ==========================================================
// INTEGRASI GOOGLE SHEETS: 11 SHEET SESUAI STRUKTUR SIPMA
// ==========================================================
// URL Web App dibaca dari js/config.js (bukan diisi di aplikasi).
const POLA_URL_WEB_APP = /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/;
// Hapus URL lama yang dulu disimpan lewat menu Google Sheets di aplikasi.
try { localStorage.removeItem("sipma_google_sheets_webapp_url"); } catch (e) {}

function sheetsUrl() {
  const url = String((window.SIPMA_PENGATURAN && SIPMA_PENGATURAN.WEB_APP_URL) || "").trim();
  if (!url) return "";
  if (!POLA_URL_WEB_APP.test(url)) {
    if (!sheetsUrl.sudahDiperingatkan) console.warn("[SIPMA] WEB_APP_URL di js/config.js tidak valid. Gunakan URL Apps Script yang berakhiran /exec.");
    sheetsUrl.sudahDiperingatkan = true;
    return "";
  }
  return url;
}
// Status koneksi dicatat di console browser (F12) karena menu Google Sheets sudah dihapus.
function statusSheets(pesan) { console.info("[SIPMA Sheets] " + pesan); }
async function panggilSheets(method,payload) {
  const url=sheetsUrl(); if(!url) throw new Error("WEB_APP_URL belum diisi di js/config.js.");
  const response=method==="GET"
    ? await fetch(url+"?action=load&t="+Date.now(),{method:"GET",redirect:"follow"})
    : await fetch(url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(payload),redirect:"follow"});
  if(!response.ok) throw new Error("Server merespons HTTP "+response.status);
  const result=await response.json();
  if(!result || result.ok!==true) throw new Error(result?.message || "Respons Apps Script tidak valid.");
  return result;
}
// Bisa dipanggil dari console browser: ujiKoneksiSheets()
async function ujiKoneksiSheets() {
  statusSheets("Menghubungkan...");
  try { const r=await panggilSheets("GET"); statusSheets("Terhubung. "+r.spreadsheetName); tampilkanToast("success","Koneksi Berhasil","Google Spreadsheet dapat diakses."); }
  catch(e) { statusSheets("Koneksi gagal: "+e.message); tampilkanToast("error","Koneksi Gagal",e.message); }
}
function nilaiKelasSiswa(siswa) {
  const kelas=String(siswa.kelas||"").trim();
  const tingkat=(kelas.match(/^(XII|XI|X)\b/i)||[])[1]||"";
  const sisa=kelas.replace(/^(XII|XI|X)\b\s*/i,"").trim();
  const jurusan=sisa.replace(/\s+\d+$/,"").trim();
  const subkelas=(sisa.match(/\s(\d+)$/)||[])[1]||"";
  return {tingkat,jurusan,subkelas};
}

// ---------- Bantuan pemetaan data aplikasi -> sheet ----------
function pengaturan_(kunci, bawaan) {
  const p = window.SIPMA_PENGATURAN || {};
  return p[kunci] === undefined ? bawaan : p[kunci];
}
function kodeJurusan(nama) { return String(nama || "").toUpperCase().replace(/[^A-Z0-9]+/g, "_"); }
function namaJurusan(kode) { return pengaturan_("NAMA_JURUSAN", {})[kode] || kode; }
function atributPelanggaran(keterangan) {
  if (!keterangan || !keterangan.includes("Atribut:")) return [];
  return (keterangan.split("Atribut:")[1] || "").split("•")[0].split(",").map((x) => x.trim()).filter(Boolean);
}
function poinPelanggaran(rec) {
  const p = pengaturan_("POIN_PELANGGARAN", {});
  return (Number(p.TERLAMBAT) || 0) + (Number(p.PER_ATRIBUT) || 0) * atributPelanggaran(rec.keterangan).length;
}
function statusPeringatan(totalPoin) {
  const daftar = [...pengaturan_("STATUS_PERINGATAN", [])].sort((x, y) => y.minPoin - x.minPoin);
  const cocok = daftar.find((x) => totalPoin >= Number(x.minPoin));
  return cocok ? cocok.status : pengaturan_("STATUS_AMAN", "Aman");
}
const POLA_ID_PELANGGARAN = /^PLG-(.+)-(\d{4}-\d{2}-\d{2})$/;

function buatPayloadSheets() {
  const asli=masterSiswa.filter(s=>!s.demo);
  const siswa=asli.map(s=>{const k=nilaiKelasSiswa(s);return {NIS:s.nis,NAMA:s.nama,JK:s.jk||"",ANGKATAN:s.angkatan||"",JURUSAN:k.jurusan,KELAS:k.tingkat,SUBKELAS:k.subkelas};});
  const peta=new Map(asli.map(s=>[s.nis,s]));
  const semua={...riwayatAbsensi,[tanggalAktif]:logAbsensi}, kehadiran=[], rekap={};
  Object.entries(semua).forEach(([tanggal,logs])=>Object.entries(logs||{}).forEach(([nis,r])=>{
    const s=peta.get(nis); if(!s) return;
    kehadiran.push({ID_KEHADIRAN:`HADIR-${nis}-${tanggal}`,TANGGAL:tanggal,NIS:nis,NAMA_SISWA:s.nama,KELAS:s.kelas,STATUS_KEHADIRAN:r.status||""});
    const x=rekap[nis]||(rekap[nis]={NIS:nis,NAMA_SISWA:s.nama,KELAS:s.kelas,TOTAL_SAKIT:0,TOTAL_IZIN:0,TOTAL_ALPA:0,TOTAL_BOLOS:0,SKOR_KEHADIRAN:""});
    if(r.status==="Sakit") x.TOTAL_SAKIT++; else if(r.status==="Izin") x.TOTAL_IZIN++; else if(r.status==="Alpa") x.TOTAL_ALPA++; else if(r.status==="Bolos") x.TOTAL_BOLOS++;
  }));

  // Log_Pelanggaran & Rekap_Pelanggaran: setiap keterlambatan gerbang = 1 kasus
  const pelanggaran=[], rekapPlg={};
  Object.entries(semua).forEach(([tanggal,logs])=>Object.entries(logs||{}).forEach(([nis,r])=>{
    const s=peta.get(nis); if(!s || r.status!=="Terlambat") return;
    const poin=poinPelanggaran(r);
    const sanksi=r.sanksiSelesai?`Sanksi Selesai ${r.jamSanksi||"-"}`:"Sanksi Belum";
    pelanggaran.push({ID_PELANGGARAN:`PLG-${nis}-${tanggal}`,TANGGAL:tanggal,JAM:r.jamGerbang||"-",NIS:s.nis,NAMA_SISWA:s.nama,KELAS:s.kelas,POIN:poin,KETERANGAN_PELANGGARAN:`${r.keterangan||"Terlambat Gerbang"} • ${sanksi}`});
    const x=rekapPlg[nis]||(rekapPlg[nis]={NIS:nis,NAMA_SISWA:s.nama,KELAS:s.kelas,JURUSAN:nilaiKelasSiswa(s).jurusan,JUMLAH_KASUS:0,TOTAL_POIN:0,STATUS_PERINGATAN:""});
    x.JUMLAH_KASUS++; x.TOTAL_POIN+=poin;
  }));
  Object.values(rekapPlg).forEach(x=>x.STATUS_PERINGATAN=statusPeringatan(x.TOTAL_POIN));

  const jurusan=[...new Set(asli.map(s=>nilaiKelasSiswa(s).jurusan).filter(Boolean))];
  const masterJurusan=jurusan.map(n=>({KODE_JURUSAN:kodeJurusan(n),NAMA_JURUSAN:namaJurusan(n)}));
  const dashboard=jurusan.map((n,i)=>{
    const list=asli.filter(s=>nilaiKelasSiswa(s).jurusan===n);
    return {KODE_JURUSAN:masterJurusan[i].KODE_JURUSAN,NAMA_JURUSAN:masterJurusan[i].NAMA_JURUSAN,KELAS_X:list.filter(s=>nilaiKelasSiswa(s).tingkat==="X").length,KELAS_XI:list.filter(s=>nilaiKelasSiswa(s).tingkat==="XI").length,KELAS_XII:list.filter(s=>nilaiKelasSiswa(s).tingkat==="XII").length,TOTAL_PERJURUSAN:list.length};
  });
  const riwayat=aktivitasTerbaru.filter(a=>a.id).map(a=>({ID_LOG:a.id,WAKTU_AKTIVITAS:`${a.tanggal} ${a.jam}`,JENIS_AKSI:a.tipe||"",DESKRIPSI_AKTIVITAS:`${a.judul}: ${a.deskripsi}`}));
  const hapus=daftarHapus.map(h=>({ID_HAPUS:h.ID_HAPUS,TANGGAL_HAPUS:h.TANGGAL_HAPUS,NIS:h.NIS,NAMA_SISWA:h.NAMA_SISWA,KELAS_TERAKHIR:h.KELAS_TERAKHIR,JURUSAN:h.JURUSAN,ALASAN_HAPUS:h.ALASAN_HAPUS}));

  // Baris yang harus dihapus dari Spreadsheet
  let diSheet={}; try{diSheet=JSON.parse(dataSheetsTerakhir||"{}");}catch(e){}
  const nisAktif=new Set(masterSiswa.map(s=>s.nis));
  const hapusSiswa=[...new Set(daftarHapus.map(h=>h.NIS))].filter(n=>n&&!nisAktif.has(n));
  const idPelanggaran=new Set(pelanggaran.map(p=>p.ID_PELANGGARAN));
  const hapusPelanggaran=(diSheet.Log_Pelanggaran||[]).map(r=>String(r.ID_PELANGGARAN||"")).filter(id=>{
    const m=id.match(POLA_ID_PELANGGARAN); if(!m||idPelanggaran.has(id)) return false;
    const rec=(m[2]===tanggalAktif?logAbsensi:(riwayatAbsensi[m[2]]||{}))[m[1]];
    return !!rec && rec.status!=="Terlambat";   // hapus hanya jika di aplikasi jelas sudah bukan Terlambat
  });

  return {action:"sync",sheets:{
    Master_Jurusan:masterJurusan,Riwayat:riwayat,Data_Siswa:siswa,Dashboard:dashboard,
    Kenaikan_Kelas:daftarKenaikan.filter(k=>nisAktif.has(k.NIS)),Hapus_Massal:[],Hapus_Personal:hapus,
    Log_Pelanggaran:pelanggaran,Log_Kehadiran:kehadiran,Rekap_Kehadiran:Object.values(rekap),
    Rekap_Pelanggaran:Object.values(rekapPlg)
  },hapus:{Data_Siswa:hapusSiswa,Log_Pelanggaran:hapusPelanggaran}};
}
function gabungkanDariSheets(sheets) {
  cekHariBaru();
  const petaHapus=new Map(daftarHapus.map(h=>[h.ID_HAPUS,h]));
  (sheets.Hapus_Personal||[]).forEach(h=>h.ID_HAPUS&&petaHapus.set(h.ID_HAPUS,h));
  daftarHapus=[...petaHapus.values()];
  const rows=(sheets.Data_Siswa||[]).filter(r=>bersihkanNis(r.NIS));
  if(rows.length) masterSiswa=masterSiswa.filter(s=>!s.demo);
  const posisi=new Map(masterSiswa.map((s,i)=>[s.nis,i]));
  rows.forEach(r=>{
    const baru={nis:bersihkanNis(r.NIS),nama:String(r.NAMA||""),jk:String(r.JK||""),angkatan:String(r.ANGKATAN||""),kelas:[r.KELAS,r.JURUSAN,r.SUBKELAS].map(v=>String(v||"").trim()).filter(Boolean).join(" "),diubah:Date.now()};
    const i=posisi.has(baru.nis)?posisi.get(baru.nis):-1;
    if(i<0) posisi.set(baru.nis,masterSiswa.push(baru)-1); else masterSiswa[i]={...masterSiswa[i],...baru};
  });
  masterSiswa=masterSiswa.filter(s=>!daftarHapus.some(h=>h.NIS===s.nis));
  const hariBerubah=new Set();
  // Log_Pelanggaran -> jam gerbang, atribut, dan status sanksi siswa terlambat
  (sheets.Log_Pelanggaran||[]).forEach(r=>{
    const m=String(r.ID_PELANGGARAN||"").match(POLA_ID_PELANGGARAN); if(!m) return;
    const nis=bersihkanNis(m[1]), tanggal=m[2];
    const log=tanggal===tanggalAktif?logAbsensi:(riwayatAbsensi[tanggal]||={});
    if(log[nis]) return;
    const ket=String(r.KETERANGAN_PELANGGARAN||"");
    const selesai=ket.match(/• Sanksi Selesai (\S+)\s*$/);
    log[nis]={status:"Terlambat",jamGerbang:String(r.JAM||"-"),keterangan:ket.replace(/\s*• Sanksi (Selesai \S+|Belum)\s*$/,"")||"Terlambat Gerbang",
      sanksiSelesai:!!selesai,jamSanksi:selesai?selesai[1]:"-",diubah:Date.now()};
    hariBerubah.add(tanggal);
  });
  // Kenaikan_Kelas
  const petaNaik=new Map(daftarKenaikan.map(k=>[k.NIS,k]));
  (sheets.Kenaikan_Kelas||[]).forEach(k=>k.NIS&&!petaNaik.has(String(k.NIS))&&petaNaik.set(String(k.NIS),{...k,NIS:String(k.NIS)}));
  daftarKenaikan=[...petaNaik.values()];
  localStorage.setItem("edisiplin_kenaikan_v1",JSON.stringify(daftarKenaikan));
  (sheets.Log_Kehadiran||[]).forEach(r=>{
    const nis=bersihkanNis(r.NIS), tanggal=String(r.TANGGAL||"");
    if(!nis||!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return;
    if(!["Belum Dicek","Hadir","Terlambat","Sakit","Izin","Alpa","Bolos"].includes(r.STATUS_KEHADIRAN)) return;
    const log=tanggal===tanggalAktif?logAbsensi:(riwayatAbsensi[tanggal]||={});
    if(!log[nis]) {log[nis]={status:String(r.STATUS_KEHADIRAN),jamGerbang:"-",keterangan:"",sanksiSelesai:false,jamSanksi:"-",diubah:Date.now()};hariBerubah.add(tanggal);}
  });
  localStorage.setItem("edisiplin_hapus_v1",JSON.stringify(daftarHapus));
  hariBerubah.forEach(t=>t!==tanggalAktif&&simpanHari(t));
  simpanData(false); segarkan();
}
async function muatDariSheets() {
  const result=await panggilSheets("GET");
  if(result.versi!==3) throw new Error("Pasang dan deploy ulang Apps Script SIPMA versi 3.");
  await riwayatSiap;
  const ganda=nisGanda((result.sheets?.Data_Siswa||[]).map(r=>r.NIS));
  if(ganda.length) throw new Error("NIS ganda di Data_Siswa: "+ganda.join(", "));
  const isi=JSON.stringify(result.sheets||{});
  if(isi!==dataSheetsTerakhir) {gabungkanDariSheets(result.sheets||{});dataSheetsTerakhir=isi;}
  return result;
}
let sedangSinkron=false, dataSheetsTerakhir="", pesanGandaTerakhir="";
async function sinkronKeSheets(diam=false) {
  if(!sheetsUrl()) {if(!diam)tampilkanToast("error","Belum Terhubung","Isi WEB_APP_URL di js/config.js terlebih dahulu.");return;}
  if(sedangSinkron)return; sedangSinkron=true;
  statusSheets("Menyinkronkan data...");
  try {
    const payload=buatPayloadSheets();
    const result=await panggilSheets("POST",payload);
    dataSheetsTerakhir=JSON.stringify(result.sheets||{});
    statusSheets("Sinkronisasi selesai pada "+new Date().toLocaleString("id-ID")+".");
    if(!diam)tampilkanToast("success","Sinkronisasi Berhasil","Data SIPMA dikirim ke 11 tabel Google Spreadsheet.");
  } catch(err) {statusSheets("Sinkronisasi gagal: "+err.message);tampilkanToast("error","Sinkronisasi Gagal",err.message);}
  finally {sedangSinkron=false;}
}
// Bisa dipanggil dari console browser: ambilDariSheets()
async function ambilDariSheets() {
  statusSheets("Mengambil data...");
  try {const r=await muatDariSheets();const pesan=`${(r.sheets?.Data_Siswa||[]).length} data siswa dimuat dari Google Sheets.`;statusSheets(pesan);tampilkanToast("success","Data Dimuat",pesan);}
  catch(e){statusSheets("Gagal mengambil data: "+e.message);tampilkanToast("error","Gagal Memuat",e.message);}
}
