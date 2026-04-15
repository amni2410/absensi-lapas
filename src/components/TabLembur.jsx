import { useState, useEffect } from 'react'
import { fetchAnggota, simpanLembur, fetchLembur } from '../lib/sheets'

const REGU_LIST = ['Regu A', 'Regu B', 'Regu C', 'Regu D']

export default function TabLembur() {
  const today = new Date().toISOString().split('T')[0]

  const [anggota, setAnggota]   = useState([])
  const [history, setHistory]   = useState([])
  const [form, setForm]         = useState({ nip: '', nama: '', regu: '', tanggal: today, mulai: '', selesai: '', tarif: 15000 })
  const [hasil, setHasil]       = useState(null)
  const [saving, setSaving]     = useState(false)
  const [toast, setToast]       = useState('')
  const [error, setError]       = useState('')
  const [bulan, setBulan]       = useState(today.slice(0, 7))

  useEffect(() => { loadData() }, [])
  useEffect(() => { if (bulan) loadHistory() }, [bulan])

  async function loadData() {
    try {
      const list = await fetchAnggota()
      setAnggota(list)
    } catch (e) { setError(e.message) }
  }

  async function loadHistory() {
    try {
      const data = await fetchLembur(bulan)
      setHistory(data)
    } catch (e) { setError(e.message) }
  }

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(''), 2500) }

  function handlePilihAnggota(e) {
    const selected = anggota.find(a => (a.nip || a.nama) === e.target.value)
    if (selected) setForm(f => ({ ...f, nip: selected.nip, nama: selected.nama, regu: selected.regu, tarif: selected.tarif }))
  }

  function hitungDurasi() {
    if (!form.mulai || !form.selesai) return null
    const [hm, mm] = form.mulai.split(':').map(Number)
    const [hs, ms] = form.selesai.split(':').map(Number)
    let menit = (hs * 60 + ms) - (hm * 60 + mm)
    if (menit < 0) menit += 1440
    const jam   = Math.round((menit / 60) * 10) / 10
    const total = Math.round(jam * form.tarif)
    return { jam, total }
  }

  function handleHitung() {
    const r = hitungDurasi()
    if (!r) { showToast('Isi jam mulai dan selesai'); return }
    setHasil(r)
  }

  async function handleSimpan() {
    if (!form.nama) { showToast('Pilih anggota'); return }
    const r = hitungDurasi()
    if (!r) { showToast('Isi jam mulai dan selesai'); return }
    setSaving(true); setError('')
    try {
      await simpanLembur(form)
      showToast(`Lembur ${form.nama} disimpan`)
      setHasil(null)
      setForm(f => ({ ...f, mulai: '', selesai: '' }))
      loadHistory()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  // Rekap total per anggota bulan ini
  const rekapBulan = history.reduce((acc, r) => {
    if (!acc[r.nama]) acc[r.nama] = { regu: r.regu, totalJam: 0, totalRp: 0 }
    acc[r.nama].totalJam += r.durasi
    acc[r.nama].totalRp  += r.total
    return acc
  }, {})

  return (
    <div>
      {toast && (
        <div style={{
          position: 'fixed', bottom: '5rem', left: '50%', transform: 'translateX(-50%)',
          background: '#0c447c', color: '#fff', padding: '8px 18px',
          borderRadius: 8, fontSize: 13, zIndex: 50, whiteSpace: 'nowrap',
        }}>{toast}</div>
      )}

      {/* Form input lembur */}
      <div style={cardStyle}>
        <p style={{ fontWeight: 500, fontSize: 14, margin: '0 0 12px', color: '#1a1a1a' }}>Input Lembur</p>

        <div style={{ marginBottom: 10 }}>
          <Label>Anggota</Label>
          <select
            onChange={handlePilihAnggota}
            style={inputStyle}
            defaultValue=""
          >
            <option value="" disabled>Pilih anggota...</option>
            {REGU_LIST.map(regu => {
              const list = anggota.filter(a => a.regu === regu)
              if (!list.length) return null
              return (
                <optgroup key={regu} label={regu}>
                  {list.map(a => (
                    <option key={a.nip || a.nama} value={a.nip || a.nama}>
                      {a.nama} – {a.jabatan}
                    </option>
                  ))}
                </optgroup>
              )
            })}
          </select>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
          <div>
            <Label>Tanggal</Label>
            <input type="date" value={form.tanggal} onChange={e => setForm(f => ({...f, tanggal: e.target.value}))} style={inputStyle} />
          </div>
          <div>
            <Label>Tarif/Jam (Rp)</Label>
            <input type="number" value={form.tarif} onChange={e => setForm(f => ({...f, tarif: parseInt(e.target.value)||0}))} style={inputStyle} />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
          <div>
            <Label>Jam Mulai</Label>
            <input type="time" value={form.mulai} onChange={e => { setForm(f => ({...f, mulai: e.target.value})); setHasil(null) }} style={inputStyle} />
          </div>
          <div>
            <Label>Jam Selesai</Label>
            <input type="time" value={form.selesai} onChange={e => { setForm(f => ({...f, selesai: e.target.value})); setHasil(null) }} style={inputStyle} />
          </div>
        </div>

        {/* Hasil hitung */}
        {hasil && (
          <div style={{ background: '#E6F1FB', borderRadius: 8, padding: '10px 14px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: 13, color: '#185FA5' }}>{hasil.jam} jam lembur</span>
            <span style={{ fontSize: 16, fontWeight: 500, color: '#0c447c' }}>Rp {hasil.total.toLocaleString('id-ID')}</span>
          </div>
        )}

        {error && <div style={{ background: '#FCEBEB', borderRadius: 8, padding: '8px 12px', marginBottom: 10, fontSize: 12, color: '#A32D2D' }}>{error}</div>}

        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={handleHitung} style={{ ...btnOutlineStyle, flex: 1 }}>Hitung</button>
          <button onClick={handleSimpan} disabled={saving} style={{ ...btnPrimaryStyle, flex: 2, opacity: saving ? 0.6 : 1 }}>
            {saving ? 'Menyimpan...' : 'Simpan Lembur'}
          </button>
        </div>
      </div>

      {/* Rekap bulan */}
      <div style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <p style={{ fontWeight: 500, fontSize: 14, margin: 0, color: '#1a1a1a' }}>Rekap Lembur</p>
          <input type="month" value={bulan} onChange={e => setBulan(e.target.value)} style={{ ...inputStyle, width: 'auto', padding: '5px 10px', fontSize: 12 }} />
        </div>

        {Object.keys(rekapBulan).length === 0 && (
          <p style={{ fontSize: 13, color: '#888780', textAlign: 'center', padding: '1.5rem 0' }}>Belum ada data lembur bulan ini.</p>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {Object.entries(rekapBulan)
            .sort((a, b) => b[1].totalRp - a[1].totalRp)
            .map(([nama, d]) => (
            <div key={nama} style={{ ...cardStyle, display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={avatarStyle}>{nama.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>
              <div style={{ flex: 1 }}>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: '#1a1a1a' }}>{nama}</p>
                <p style={{ margin: '2px 0 0', fontSize: 11, color: '#888780' }}>{d.regu} · {Math.round(d.totalJam * 10) / 10} jam total</p>
              </div>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: '#185FA5' }}>Rp {d.totalRp.toLocaleString('id-ID')}</p>
            </div>
          ))}
        </div>

        {Object.keys(rekapBulan).length > 0 && (
          <div style={{ marginTop: 10, background: '#E6F1FB', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ fontSize: 13, color: '#185FA5' }}>Total keseluruhan</span>
            <span style={{ fontSize: 14, fontWeight: 500, color: '#0c447c' }}>
              Rp {Object.values(rekapBulan).reduce((a,b) => a + b.totalRp, 0).toLocaleString('id-ID')}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

function Label({ children }) {
  return <p style={{ fontSize: 12, color: '#5F5E5A', margin: '0 0 4px' }}>{children}</p>
}

const cardStyle     = { background: '#fff', border: '0.5px solid #d3dbe7', borderRadius: 10, padding: '12px 14px' }
const inputStyle    = { width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '0.5px solid #c8d0dc', borderRadius: 8, background: '#fff', color: '#1a1a1a', outline: 'none' }
const btnPrimaryStyle = { padding: '10px', background: '#0c447c', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 }
const btnOutlineStyle = { padding: '10px', background: '#fff', color: '#185FA5', border: '0.5px solid #378ADD', borderRadius: 8, fontSize: 13, cursor: 'pointer' }
const avatarStyle   = { width: 34, height: 34, borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 500, color: '#185FA5', flexShrink: 0 }
