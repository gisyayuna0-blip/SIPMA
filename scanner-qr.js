/**
 * pages/scanner-qr.js
 * Logika halaman Scanner QR & Pos (pages/scanner-qr.html).
 */
function bukaScanner(mode) {
  modeScannerAktif = mode;
  pindahTab("scanner");

  const iconBox = document.getElementById("scanner-badge-icon");
  const titleEl = document.getElementById("scanner-title");
  const subEl = document.getElementById("scanner-subtitle");
  const classSelector = document.getElementById("osis-class-selector");
  const studentListCard = document.getElementById(
    "osis-student-list-card",
  );
  const atributSection = document.getElementById("atribut-section");

  if (mode === "gerbang") {
    iconBox.className =
      "w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center text-lg";
    iconBox.innerHTML = `<i class="fa-solid fa-torii-gate"></i>`;
    titleEl.innerText = "Pos 1: Piket Gerbang";
    subEl.innerText = "Scan QR siswa terlambat & catat atribut";
    classSelector.classList.add("hidden");
    studentListCard.classList.add("hidden");
    atributSection.classList.remove("hidden");
  } else {
    iconBox.className =
      "w-10 h-10 rounded-xl bg-brand-100 text-brand-600 flex items-center justify-center text-lg";
    iconBox.innerHTML = `<i class="fa-solid fa-clipboard-user"></i>`;
    titleEl.innerText = "Pos 1: Absensi Kelas";
    subEl.innerText = "Scan QR siswa hadir di dalam kelas";
    classSelector.classList.remove("hidden");
    studentListCard.classList.remove("hidden");
    atributSection.classList.add("hidden");
    renderDaftarSiswaKelas();
  }

  inisialisasiKamera();
}

function toggleModeScanner() {
  const nextMode = modeScannerAktif === "gerbang" ? "osis" : "gerbang";
  bukaScanner(nextMode);
}

function inisialisasiKamera() {
  if (html5QrcodeScanner) return;
  try {
    html5QrcodeScanner = new Html5QrcodeScanner(
      "reader",
      {
        fps: 15,
        qrbox: { width: 240, height: 240 },
        videoConstraints: {
          facingMode: "environment",
        },
      },
      false,
    );
  } catch (e) {
    console.log("Inisialisasi kamera:", e);
  }

  try {
    html5QrcodeScanner.render(
      (decodedText) => {
        const now = Date.now();
        if (
          decodedText === lastScannedCode &&
          now - lastScanTime < 2500
        ) {
          return;
        }
        lastScannedCode = decodedText;
        lastScanTime = now;
        prosesScanQR(decodedText.trim());
      },
      () => {},
    );
  } catch (e) {
    console.log("Gagal merender scanner:", e);
  }
}

function handleManualScan() {
  const input = document.getElementById("manual-nis-input");
  const nis = input.value.trim();
  if (!nis) {
    tampilkanToast(
      "error",
      "NIS Kosong",
      "Masukkan nomor NIS siswa terlebih dahulu.",
    );
    putarSuara("peringatan");
    return;
  }
  prosesScanQR(nis);
  input.value = "";
}

function prosesScanQR(nis) {
  cekHariBaru();
  const siswa = cariNis(nis);
  if (siswa) nis = siswa.nis;
  if (!siswa) {
    tampilkanToast(
      "error",
      "Tidak Terdaftar",
      `NIS "${nis}" tidak ditemukan di database.`,
    );
    putarSuara("peringatan");
    return;
  }

  const jamSekarang = new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (!logAbsensi[nis]) {
    logAbsensi[nis] = {
      status: "Belum Dicek",
      jamGerbang: "-",
      keterangan: "",
      sanksiSelesai: false,
      jamSanksi: "-",
    };
  }

  const statusSebelumnya = logAbsensi[nis].status;

  if (modeScannerAktif === "gerbang" && statusSebelumnya === "Terlambat") {
    const rec = logAbsensi[nis];
    const kotak = [...document.querySelectorAll('input[name="atribut-pelanggaran"]:checked')];
    if (kotak.length) {
      const gabung = [...new Set([...ambilInfoAtribut(rec.keterangan), ...kotak.map((c) => c.value)])];
      rec.keterangan = `Terlambat Gerbang • Atribut: ${gabung.join(", ")}`;
      rec.diubah = Date.now();
      kotak.forEach((c) => (c.checked = false));
      simpanData();
    }
    putarSuara("peringatan");
    tampilkanToast("warning", "Sudah Tercatat Sebelumnya!", `${siswa.nama} sudah discan pada pukul ${rec.jamGerbang}.`);
    return;
  }

  if (modeScannerAktif === "gerbang") {
    const checkedAtribut = Array.from(
      document.querySelectorAll(
        'input[name="atribut-pelanggaran"]:checked',
      ),
    ).map((cb) => cb.value);

    let catatanAtribut =
      checkedAtribut.length > 0
        ? `Atribut: ${checkedAtribut.join(", ")}`
        : "";
    logAbsensi[nis].status = "Terlambat";
    logAbsensi[nis].sanksiSelesai = false;
    logAbsensi[nis].jamSanksi = "-";
    logAbsensi[nis].diubah = Date.now();
    logAbsensi[nis].jamGerbang = jamSekarang;
    logAbsensi[nis].keterangan = catatanAtribut
      ? `Terlambat Gerbang • ${catatanAtribut}`
      : "Terlambat Gerbang";
    if (typeof logAbsensi[nis].sanksiSelesai === "undefined") {
      logAbsensi[nis].sanksiSelesai = false;
    }

    document
      .querySelectorAll('input[name="atribut-pelanggaran"]')
      .forEach((cb) => (cb.checked = false));

    catatAktivitas(
      `${siswa.nama} (${siswa.kelas})`,
      `Tercatat Terlambat pukul ${jamSekarang}`,
      "warning",
    );

    if (statusSebelumnya === "Terlambat") {
      putarSuara("peringatan");
      tampilkanToast(
        "warning",
        "Sudah Tercatat Sebelumnya!",
        `${siswa.nama} sudah discan sebelumnya pada pukul ${logAbsensi[nis].jamGerbang}.`,
      );
    } else {
      putarSuara("sukses");
      tampilkanToast(
        "warning",
        "Gerbang Tercatat (Telat)",
        `${siswa.nama} (${siswa.kelas}) masuk ke daftar Pos 2 Sanksi.`,
      );
    }
  } else {
    const kelasDipilih =
      document.getElementById("select-kelas-osis").value;
    if (siswa.kelas !== kelasDipilih) {
      tampilkanToast(
        "error",
        "Salah Kelas!",
        `${siswa.nama} terdaftar di kelas ${siswa.kelas}, bukan ${kelasDipilih}.`,
      );
      putarSuara("peringatan");
      return;
    }

    if (statusSebelumnya === "Hadir") {
      putarSuara("peringatan");
      tampilkanToast(
        "warning",
        "Sudah Masuk!",
        `${siswa.nama} sudah tercatat HADIR di kelas ini sebelumnya.`,
      );
    } else if (statusSebelumnya === "Terlambat") {
      putarSuara("sukses");
      tampilkanToast(
        "warning",
        "Tercatat Hadir (Telat)",
        `${siswa.nama} berstatus telat gerbang, terkonfirmasi di kelas.`,
      );
    } else {
      logAbsensi[nis].status = "Hadir";
      logAbsensi[nis].diubah = Date.now();
      logAbsensi[nis].keterangan = "";
      catatAktivitas(
        `${siswa.nama} (${siswa.kelas})`,
        "Terkonfirmasi Hadir di Kelas",
        "success",
      );
      putarSuara("sukses");
      tampilkanToast(
        "success",
        "Berhasil Masuk (Hadir)",
        `${siswa.nama} berhasil diabsen hadir.`,
      );
    }
    renderDaftarSiswaKelas();
  }

  simpanData();
  updateDashboard();
}

function renderDaftarSiswaKelas() {
  const kelasDipilih = document.getElementById("select-kelas-osis").value;
  const container = document.getElementById("osis-student-list");
  const siswaKelas = masterSiswa.filter((s) => s.kelas === kelasDipilih);

  let sudahDicek = 0;
  const potongan = [];

  siswaKelas.forEach((s) => {
    const record = logAbsensi[s.nis] || {
      status: "Belum Dicek",
      jamGerbang: "-",
      keterangan: "",
    };
    if (record.status !== "Belum Dicek") sudahDicek++;

    let badgeHTML = `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-500">Belum Dicek</span>`;
    if (record.status === "Hadir") {
      badgeHTML = `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700"><i class="fa-solid fa-check mr-1"></i>Hadir</span>`;
    } else if (record.status === "Terlambat") {
      badgeHTML = `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-700"><i class="fa-solid fa-clock mr-1"></i>Telat (${record.jamGerbang})</span>`;
    } else if (["Sakit", "Izin", "Alpa"].includes(record.status)) {
      const ketTeks = record.keterangan ? ` • ${esc(record.keterangan)}` : "";
      badgeHTML = `<span class="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-100 text-rose-700">${record.status}${ketTeks}</span>`;
    }

    potongan.push(`
              <div class="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                      <p class="text-sm font-bold text-slate-800">${esc(s.nama)}</p>
                      <div class="flex flex-wrap items-center gap-1.5 mt-0.5">
                          <span class="text-[11px] text-slate-500">NIS: ${s.nis}</span>
                          ${badgeHTML}
                      </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0 ml-auto">
                      <button onclick="setStatusManual('${s.nis}', 'Hadir')" class="tombol-absen rounded-xl font-bold transition ${record.status === "Hadir" ? "bg-emerald-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700"}" title="Hadir">H</button>
                      <button onclick="setStatusManual('${s.nis}', 'Sakit')" class="tombol-absen rounded-xl font-bold transition ${record.status === "Sakit" ? "bg-amber-500 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-amber-100 hover:text-amber-700"}" title="Sakit">S</button>
                      <button onclick="bukaIzinSiswa('${s.nis}')" class="whitespace-nowrap tombol-absen rounded-xl font-bold transition ${record.status === "Izin" ? "bg-sky-500 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-sky-100 hover:text-sky-700"}" title="Input Izin Manual">I</button>
                      <button onclick="setStatusManual('${s.nis}', 'Alpa')" class="tombol-absen rounded-xl font-bold transition ${record.status === "Alpa" ? "bg-rose-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-rose-100 hover:text-rose-700"}" title="Alpa">A</button>
                  </div>
              </div>
          `);
  });
  container.innerHTML = potongan.join("");

  document.getElementById("kelas-progress-badge").innerText =
    `${sudahDicek}/${siswaKelas.length}`;
}

function setStatusManual(nis, statusBaru) {
  const siswa = masterSiswa.find((s) => s.nis === nis);
  if (!siswa) return;
  cekHariBaru();
  if (!bolehTimpaTelat(siswa, statusBaru)) return;

  const prevJam = logAbsensi[nis]?.jamGerbang || "-";
  logAbsensi[nis] = {
    status: statusBaru,
    jamGerbang: statusBaru === "Hadir" ? prevJam : "-",
    keterangan: statusBaru === "Hadir" ? "" : `${statusBaru} (Cek Kelas)`,
    sanksiSelesai: false,
    jamSanksi: "-",
    diubah: Date.now(),
  };

  simpanData();
  renderDaftarSiswaKelas();
  updateDashboard();
  putarSuara("sukses");
  tampilkanToast(
    "success",
    "Status Diperbarui",
    `${siswa.nama} ditandai ${statusBaru}.`,
  );
}
