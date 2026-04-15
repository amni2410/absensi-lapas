import { useState, useEffect } from 'react'
import { fetchAnggota, simpanAbsensi } from '../lib/sheets'

const SHIFT = [
  { id: 'pagi',   label: 'Pagi',   jam: '07.00 – 15.00' },
  { id: 'siang',  label: 'Siang',  jam: '15.00 – 23.00' },
  { id: 'malam',  label: 'Malam',  jam: '23.00 – 07.00' },
]
const STATUS_OPT = ['Hadir', 'Izin', 'Sakit', 'Alpha', 'Cuti']
const STATUS_COLOR = {
  Hadir:  { bg: '#EAF3DE', color: '#3B6D11' },
  Izin:   { bg: '#FAEEDA', color: '#854F0B' },
  Sakit:  { bg: '#E6F1FB', color: '#185FA5' },
  Alpha:  { bg: '#FCEBEB', color: '#A32D2D' },
  Cuti:   { bg: '#EEEDFE', color: '#3C3489' },
}
const REGU_LIST = ['Regu A', 'Regu B', 'Regu C', 'Regu D']

export default function TabAbsensi() {
  const today = new Date().toISOString().split('T')[0]

  const [tanggal, setTanggal]   = useState(today)
  const [shift, setShift]       = useState('pagi')
  const [regu, setRegu]         = useState('Regu A')
  const [anggota, setAnggota]   = useState([])
  const [statuses, setStatuses] = useState({})
  const [ket, setKet]           = useState({})
  const [loading, setLoading]   = useState(false)
  const [saving, setSaving]     = useState(false)
  const [toast, setToast]       = useState('')
  const [error, setError]       = useState('')

  useEffect(() => { loadAnggota() }, [regu])

  async function loadAnggota() {
    setLoading(true); setError('')
    try {
      const all  = await fetchAnggota()
      const list = all.filter(a => a.regu === regu)
      setAnggota(list)
      const init = {}
      list.forEach(a => { init[a.nip || a.nama] = 'Hadir' })
      setStatuses(init)
      setKet({})
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(''), 2500) }

  function setStatus(key, val) {
    setStatuses(prev => ({ ...prev, [key]: val }))
  }

  async function handleSimpan() {
    if (!anggota.length) { showToast('Tidak ada anggota'); return }
    setSaving(true); setError('')
    try {
      const records = anggota.map(a => {
        const key = a.nip || a.nama
        return {
          tanggal, regu, shift,
          nip:         a.nip,
          nama:        a.nama,
          status:      statuses[key] || 'Hadir',
          keterangan:  ket[key] || '',
        }
      })
      await simpanAbsensi(records)
      showToast(`Absensi ${regu} shift ${shift} tersimpan`)
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  const hadir = Object.values(statuses).filter(s => s === 'Hadir').length
  const alpha = Object.values(statuses).filter(s => s === 'Alpha').length

  return (
    <div>
      {toast && (
        <div style={{
          position: 'fixed', bottom: '5rem', left: '50%', transform: 'translateX(-50%)',
          background: '#0c447c', color: '#fff', padding: '8px 18px',
          borderRadius: 8, fontSize: 13, zIndex: 50, whiteSpace: 'nowrap',
        }}>{toast}</div>
      )}

      {/* Form atas */}
      <div style={cardStyle}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
          <div>
            <Label>Tanggal</Label>
            <input type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <Label>Regu</Label>
            <select value={regu} onChange={e => setRegu(e.target.value)} style={inputStyle}>
              {REGU_LIST.map(r => <option key={r}>{r}</option>)}
            </select>
          </div>
        </div>
        <div>
          <Label>Shift</Label>
          <div style={{ display: 'flex', gap: 6 }}>
            {SHIFT.map(s => (
              <button
                key={s.id}
                onClick={() => setShift(s.id)}
                style={{
                  flex: 1, padding: '8px 4px', fontSize: 12, borderRadius: 8,
                  border: shift === s.id ? '0.5px solid #0c447c' : '0.5px solid #c8d0dc',
                  background: shift === s.id ? '#0c447c' : '#fff',
                  color: shift === s.id ? '#fff' : '#5F5E5A',
                  cursor: 'pointer',
                }}
              >
                <div style={{ fontWeight: 500 }}>{s.label}</div>
                <div style={{ fontSize: 10, opacity: 0.8 }}>{s.jam}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Summary bar */}
      {anggota.length > 0 && (
        <div style={{ display: 'flex', gap: 8, margin: '1rem 0' }}>
          <Stat label="Total" value={anggota.length} color="#185FA5" />
          <Stat label="Hadir" value={hadir} color="#3B6D11" />
          <Stat label="Alpha" value={alpha} color="#A32D2D" />
        </div>
      )}

      {error && <ErrorBox msg={error} />}
      {loading && <p style={{ textAlign: 'center', fontSize: 13, color: '#888780' }}>Memuat anggota...</p>}

      {/* List anggota */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: '1rem' }}>
        {anggota.map(a => {
          const key = a.nip || a.nama
          const st  = statuses[key] || 'Hadir'
          const sc  = STATUS_COLOR[st]
          return (
            <div key={key} style={cardStyle}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: st !== 'Hadir' ? 8 : 0 }}>
                <div style={avatarStyle}>{a.nama.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{a.nama}</p>
                  <p style={{ margin: '1px 0 0', fontSize: 11, color: '#888780' }}>{a.jabatan}</p>
                </div>
                <select
                  value={st}
                  onChange={e => setStatus(key, e.target.value)}
                  style={{
                    padding: '5px 8px', fontSize: 12, borderRadius: 6,
                    border: `0.5px solid ${sc.color}`,
                    background: sc.bg, color: sc.color,
                    fontWeight: 500, cursor: 'pointer', outline: 'none',
                  }}
                >
                  {STATUS_OPT.map(s => <option key={s}>{s}</option>)}
                </select>
              </div>
              {st !== 'Hadir' && (
                <input
                  value={ket[key] || ''}
                  onChange={e => setKet(prev => ({...prev, [key]: e.target.value}))}
                  placeholder="Keterangan (opsional)"
                  style={{ ...inputStyle, fontSize: 12, padding: '6px 10px' }}
                />
              )}
            </div>
          )
        })}
      </div>

      {!loading && anggota.length === 0 && (
        <div style={{ textAlign: 'center', padding: '2rem', color: '#888780', fontSize: 13 }}>
          Belum ada anggota di {regu}. Tambah anggota di tab Anggota.
        </div>
      )}

      {anggota.length > 0 && (
        <button
          onClick={handleSimpan}
          disabled={saving}
          style={{
            width: '100%', padding: '12px', background: saving ? '#5F5E5A' : '#0c447c',
            color: '#fff', border: 'none', borderRadius: 10, fontSize: 15,
            fontWeight: 500, cursor: saving ? 'not-allowed' : 'pointer',
          }}
        >
          {saving ? 'Menyimpan...' : `Simpan Absensi ${regu}`}
        </button>
      )}
    </div>
  )
}

function Stat({ label, value, color }) {
  return (
    <div style={{ flex: 1, background: '#fff', border: '0.5px solid #d3dbe7', borderRadius: 8, padding: '8px 0', textAlign: 'center' }}>
      <p style={{ fontSize: 11, color: '#888780', margin: '0 0 2px' }}>{label}</p>
      <p style={{ fontSize: 20, fontWeight: 500, margin: 0, color }}>{value}</p>
    </div>
  )
}

function Label({ children }) {
  return <p style={{ fontSize: 12, color: '#5F5E5A', margin: '0 0 4px' }}>{children}</p>
}

function ErrorBox({ msg }) {
  return (
    <div style={{ background: '#FCEBEB', border: '0.5px solid #F09595', borderRadius: 8, padding: '10px 14px', marginBottom: '1rem', fontSize: 13, color: '#A32D2D' }}>
      {msg}
    </div>
  )
}

const cardStyle  = { background: '#fff', border: '0.5px solid #d3dbe7', borderRadius: 10, padding: '12px 14px', marginBottom: 0 }
const inputStyle = { width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13, border: '0.5px solid #c8d0dc', borderRadius: 8, background: '#fff', color: '#1a1a1a', outline: 'none' }
const avatarStyle = { width: 34, height: 34, borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 500, color: '#185FA5', flexShrink: 0 }
