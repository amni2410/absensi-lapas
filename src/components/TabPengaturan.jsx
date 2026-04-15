import { useState } from 'react'
import { getConfig, saveConfig, initSheetHeaders } from '../lib/sheets'

export default function TabPengaturan({ onLogout }) {
  const saved = getConfig()
  const [form, setForm] = useState({
    sheetId:   saved.sheetId,
    apiKey:    saved.apiKey,
    scriptUrl: saved.scriptUrl,
    adminPass: saved.adminPass || 'admin123',
  })
  const [toast, setToast]     = useState('')
  const [initMsg, setInitMsg] = useState('')
  const [testing, setTesting] = useState(false)

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(''), 2500) }

  function handleSimpan() {
    saveConfig({
      sheet_id:    form.sheetId,
      api_key:     form.apiKey,
      script_url:  form.scriptUrl,
      admin_pass:  form.adminPass,
    })
    showToast('Konfigurasi tersimpan')
  }

  async function handleTestKoneksi() {
    setTesting(true); setInitMsg('')
    try {
      const { readRange } = await import('../lib/sheets')
      await readRange('Anggota', 'A1:A1')
      setInitMsg('Koneksi berhasil! Sheet dapat diakses.')
    } catch (e) {
      setInitMsg('Gagal: ' + e.message)
    } finally {
      setTesting(false)
    }
  }

  async function handleInitHeader() {
    setTesting(true); setInitMsg('')
    try {
      await initSheetHeaders()
      setInitMsg('Header sheet berhasil dibuat di semua tab (Anggota, Absensi, Lembur).')
    } catch (e) {
      setInitMsg('Gagal: ' + e.message)
    } finally {
      setTesting(false)
    }
  }

  return (
    <div>
      {toast && (
        <div style={{
          position: 'fixed', bottom: '5rem', left: '50%', transform: 'translateX(-50%)',
          background: '#0c447c', color: '#fff', padding: '8px 18px',
          borderRadius: 8, fontSize: 13, zIndex: 50, whiteSpace: 'nowrap',
        }}>{toast}</div>
      )}

      {/* Koneksi Sheets */}
      <Section title="Koneksi Google Sheets">
        <Field label="Spreadsheet ID">
          <input
            type="text" value={form.sheetId}
            onChange={e => setForm(f => ({...f, sheetId: e.target.value}))}
            placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms"
            style={inputStyle}
          />
          <Hint>Dari URL: docs.google.com/spreadsheets/d/<strong>ID_INI</strong>/edit</Hint>
        </Field>
        <Field label="API Key (untuk baca data)">
          <input
            type="text" value={form.apiKey}
            onChange={e => setForm(f => ({...f, apiKey: e.target.value}))}
            placeholder="AIza..."
            style={inputStyle}
          />
          <Hint>Google Cloud Console → APIs → Credentials → Create API Key. Aktifkan Google Sheets API.</Hint>
        </Field>
        <Field label="URL Apps Script (untuk tulis data)">
          <input
            type="text" value={form.scriptUrl}
            onChange={e => setForm(f => ({...f, scriptUrl: e.target.value}))}
            placeholder="https://script.google.com/macros/s/.../exec"
            style={inputStyle}
          />
          <Hint>Deploy file <code>apps-script/Code.gs</code> sebagai Web App di Google Apps Script.</Hint>
        </Field>
      </Section>

      {/* Password */}
      <Section title="Keamanan Admin">
        <Field label="Password Admin">
          <input
            type="password" value={form.adminPass}
            onChange={e => setForm(f => ({...f, adminPass: e.target.value}))}
            style={inputStyle}
          />
        </Field>
      </Section>

      <button onClick={handleSimpan} style={{ ...btnPrimaryStyle, width: '100%', marginBottom: '1rem' }}>
        Simpan Semua Konfigurasi
      </button>

      {/* Setup awal */}
      <Section title="Setup Awal Spreadsheet">
        <p style={{ fontSize: 13, color: '#5F5E5A', margin: '0 0 10px', lineHeight: 1.5 }}>
          Klik tombol di bawah untuk membuat header di semua sheet. Lakukan sekali saat pertama kali setup.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleTestKoneksi} disabled={testing} style={{ ...btnOutlineStyle, flex: 1 }}>
            {testing ? '...' : 'Test Koneksi'}
          </button>
          <button onClick={handleInitHeader} disabled={testing} style={{ ...btnOutlineStyle, flex: 1 }}>
            {testing ? '...' : 'Init Header Sheet'}
          </button>
        </div>
        {initMsg && (
          <p style={{
            marginTop: 8, fontSize: 12, padding: '8px 12px', borderRadius: 8,
            background: initMsg.startsWith('Gagal') ? '#FCEBEB' : '#EAF3DE',
            color: initMsg.startsWith('Gagal') ? '#A32D2D' : '#3B6D11',
          }}>{initMsg}</p>
        )}
      </Section>

      {/* Info cara setup */}
      <Section title="Panduan Setup Singkat">
        <ol style={{ fontSize: 13, color: '#5F5E5A', margin: 0, paddingLeft: '1.2rem', lineHeight: 2 }}>
          <li>Buat Google Spreadsheet baru, beri nama tab: <code>Anggota</code>, <code>Absensi</code>, <code>Lembur</code></li>
          <li>Aktifkan Google Sheets API di Google Cloud Console, buat API Key</li>
          <li>Buka spreadsheet → Extensions → Apps Script → paste isi file <code>apps-script/Code.gs</code></li>
          <li>Deploy Apps Script sebagai Web App (<em>Execute as: Me, Access: Anyone</em>)</li>
          <li>Isi semua field di atas, klik Simpan, lalu Test Koneksi</li>
          <li>Klik Init Header Sheet untuk membuat struktur kolom</li>
          <li>Mulai tambah anggota di tab Anggota</li>
        </ol>
      </Section>

      <button onClick={onLogout} style={{ ...btnDangerStyle, width: '100%', marginTop: '0.5rem' }}>
        Keluar / Logout
      </button>
    </div>
  )
}

function Section({ title, children }) {
  return (
    <div style={{ background: '#fff', border: '0.5px solid #d3dbe7', borderRadius: 10, padding: '14px', marginBottom: '1rem' }}>
      <p style={{ fontSize: 12, fontWeight: 500, color: '#888780', margin: '0 0 12px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{title}</p>
      {children}
    </div>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <p style={{ fontSize: 12, color: '#5F5E5A', margin: '0 0 4px' }}>{label}</p>
      {children}
    </div>
  )
}

function Hint({ children }) {
  return <p style={{ fontSize: 11, color: '#888780', margin: '4px 0 0', lineHeight: 1.4 }}>{children}</p>
}

const inputStyle    = { width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '0.5px solid #c8d0dc', borderRadius: 8, background: '#fff', color: '#1a1a1a', outline: 'none' }
const btnPrimaryStyle = { padding: '11px', background: '#0c447c', color: '#fff', border: 'none', borderRadius: 8, fontSize: 14, cursor: 'pointer', fontWeight: 500 }
const btnOutlineStyle = { padding: '9px', background: '#fff', color: '#185FA5', border: '0.5px solid #378ADD', borderRadius: 8, fontSize: 13, cursor: 'pointer' }
const btnDangerStyle  = { padding: '10px', background: '#fff', color: '#A32D2D', border: '0.5px solid #F09595', borderRadius: 8, fontSize: 13, cursor: 'pointer' }
