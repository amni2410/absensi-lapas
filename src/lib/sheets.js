// lib/sheets.js
// Semua komunikasi dengan Google Sheets API v4
// Menggunakan API Key untuk READ, Service Account token untuk WRITE
// Token di-refresh via Apps Script Web App (gratis, tanpa backend)

const BASE = 'https://sheets.googleapis.com/v4/spreadsheets'

// ─── Nama sheet (tab) di dalam spreadsheet ───────────────────────────────────
export const SHEET = {
  ANGGOTA:  'Anggota',
  ABSENSI:  'Absensi',
  LEMBUR:   'Lembur',
  KONFIGURASI: 'Konfigurasi',
}

// ─── Ambil konfigurasi dari localStorage ─────────────────────────────────────
export function getConfig() {
  return {
    sheetId:    localStorage.getItem('cfg_sheet_id') || '',
    apiKey:     localStorage.getItem('cfg_api_key') || '',
    scriptUrl:  localStorage.getItem('cfg_script_url') || '',
    adminPass:  localStorage.getItem('cfg_admin_pass') || '',
  }
}

export function saveConfig(cfg) {
  Object.entries(cfg).forEach(([k, v]) => localStorage.setItem('cfg_' + k, v))
}

// ─── Helper: baca range dari Sheets (READ – pakai API Key, gratis tanpa auth) ─
export async function readRange(sheetName, range = '') {
  const { sheetId, apiKey } = getConfig()
  if (!sheetId || !apiKey) throw new Error('Konfigurasi belum diisi')
  const r = range ? `${sheetName}!${range}` : sheetName
  const url = `${BASE}/${sheetId}/values/${encodeURIComponent(r)}?key=${apiKey}`
  const res = await fetch(url)
  if (!res.ok) {
    const e = await res.json()
    throw new Error(e.error?.message || 'Gagal membaca sheet')
  }
  const data = await res.json()
  return data.values || []
}

// ─── Helper: tulis ke sheet via Google Apps Script Web App ───────────────────
// Apps Script bertindak sebagai proxy yang punya akses ke spreadsheet
// sehingga tidak perlu OAuth flow yang rumit
export async function writeViaScript(action, payload) {
  const { scriptUrl } = getConfig()
  if (!scriptUrl) throw new Error('URL Apps Script belum diisi')
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload }),
    mode: 'no-cors', // Apps Script tidak mengembalikan CORS header
  })
  // no-cors → response.type = 'opaque', tidak bisa baca body
  // Anggap sukses jika tidak throw
  return true
}

// ─── ANGGOTA ─────────────────────────────────────────────────────────────────

export async function fetchAnggota() {
  const rows = await readRange(SHEET.ANGGOTA, 'A2:E')
  // Kolom: NIP | Nama | Regu | Jabatan | Tarif Lembur/Jam
  return rows.map(r => ({
    nip:      r[0] || '',
    nama:     r[1] || '',
    regu:     r[2] || '',
    jabatan:  r[3] || '',
    tarif:    parseInt(r[4]) || 15000,
  }))
}

export async function tambahAnggota(anggota) {
  // anggota: { nip, nama, regu, jabatan, tarif }
  return writeViaScript('appendRow', {
    sheet: SHEET.ANGGOTA,
    values: [anggota.nip, anggota.nama, anggota.regu, anggota.jabatan, anggota.tarif],
  })
}

export async function updateAnggota(rowIndex, anggota) {
  return writeViaScript('updateRow', {
    sheet: SHEET.ANGGOTA,
    row: rowIndex + 2, // +2 karena header di baris 1, data mulai baris 2
    values: [anggota.nip, anggota.nama, anggota.regu, anggota.jabatan, anggota.tarif],
  })
}

export async function deleteAnggota(rowIndex) {
  return writeViaScript('deleteRow', {
    sheet: SHEET.ANGGOTA,
    row: rowIndex + 2,
  })
}

// ─── ABSENSI ──────────────────────────────────────────────────────────────────

export async function fetchAbsensi(bulan) {
  // bulan: '2025-07'
  const rows = await readRange(SHEET.ABSENSI, 'A2:H')
  // Kolom: ID | Tanggal | Regu | Shift | NIP | Nama | Status | Keterangan
  return rows
    .map(r => ({
      id:          r[0] || '',
      tanggal:     r[1] || '',
      regu:        r[2] || '',
      shift:       r[3] || '',
      nip:         r[4] || '',
      nama:        r[5] || '',
      status:      r[6] || '',
      keterangan:  r[7] || '',
    }))
    .filter(r => !bulan || r.tanggal.startsWith(bulan))
}

export async function simpanAbsensi(records) {
  // records: array of { tanggal, regu, shift, nip, nama, status, keterangan }
  const rows = records.map(r => [
    `ABS-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,
    r.tanggal, r.regu, r.shift, r.nip, r.nama, r.status, r.keterangan || '',
  ])
  return writeViaScript('appendRows', {
    sheet: SHEET.ABSENSI,
    values: rows,
  })
}

// ─── LEMBUR ───────────────────────────────────────────────────────────────────

export async function fetchLembur(bulan) {
  const rows = await readRange(SHEET.LEMBUR, 'A2:J')
  // Kolom: ID | Tanggal | NIP | Nama | Regu | Jam Mulai | Jam Selesai | Durasi | Tarif | Total
  return rows
    .map(r => ({
      id:        r[0] || '',
      tanggal:   r[1] || '',
      nip:       r[2] || '',
      nama:      r[3] || '',
      regu:      r[4] || '',
      mulai:     r[5] || '',
      selesai:   r[6] || '',
      durasi:    parseFloat(r[7]) || 0,
      tarif:     parseInt(r[8]) || 0,
      total:     parseInt(r[9]) || 0,
    }))
    .filter(r => !bulan || r.tanggal.startsWith(bulan))
}

export async function simpanLembur(data) {
  const [hm, mm] = data.mulai.split(':').map(Number)
  const [hs, ms] = data.selesai.split(':').map(Number)
  let menit = (hs * 60 + ms) - (hm * 60 + mm)
  if (menit < 0) menit += 1440
  const durasi = Math.round((menit / 60) * 10) / 10
  const total  = Math.round(durasi * data.tarif)
  return writeViaScript('appendRow', {
    sheet: SHEET.LEMBUR,
    values: [
      `LMB-${Date.now()}`,
      data.tanggal, data.nip, data.nama, data.regu,
      data.mulai, data.selesai, durasi, data.tarif, total,
    ],
  })
}

// ─── INISIALISASI HEADER SHEET ────────────────────────────────────────────────
// Panggil sekali saat setup awal untuk membuat header di semua sheet

export async function initSheetHeaders() {
  const headers = [
    { sheet: SHEET.ANGGOTA,  values: [['NIP','Nama','Regu','Jabatan','Tarif Lembur/Jam']] },
    { sheet: SHEET.ABSENSI,  values: [['ID','Tanggal','Regu','Shift','NIP','Nama','Status','Keterangan']] },
    { sheet: SHEET.LEMBUR,   values: [['ID','Tanggal','NIP','Nama','Regu','Jam Mulai','Jam Selesai','Durasi (Jam)','Tarif/Jam','Total Lembur']] },
  ]
  for (const h of headers) {
    await writeViaScript('setRow', { sheet: h.sheet, row: 1, values: h.values[0] })
  }
  return true
}
