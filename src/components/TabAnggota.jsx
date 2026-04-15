import { useState, useEffect, useRef } from 'react'
import { fetchAnggota, tambahAnggota, updateAnggota, deleteAnggota } from '../lib/sheets'
import * as XLSX from 'xlsx'

const REGU_LIST  = ['Regu A', 'Regu B', 'Regu C', 'Regu D']
const EMPTY_FORM = { nip: '', nama: '', regu: 'Regu A', jabatan: 'Sipir', tarif: 15000 }

export default function TabAnggota() {
  const [anggota, setAnggota]   = useState([])
  const [loading, setLoading]   = useState(false)
  const [form, setForm]         = useState(EMPTY_FORM)
  const [editIdx, setEditIdx]   = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [filterRegu, setFilter] = useState('')
  const [toast, setToast]       = useState('')
  const [error, setError]       = useState('')
  const fileRef = useRef()

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true); setError('')
    try {
      const data = await fetchAnggota()
      setAnggota(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  async function handleSimpan() {
    if (!form.nama.trim()) return
    try {
      if (editIdx !== null) {
        await updateAnggota(editIdx, form)
        const updated = [...anggota]
        updated[editIdx] = form
        setAnggota(updated)
        showToast('Data anggota diperbarui')
      } else {
        await tambahAnggota(form)
        setAnggota([...anggota, form])
        showToast('Anggota ditambahkan')
      }
      setForm(EMPTY_FORM); setEditIdx(null); setShowForm(false)
    } catch (e) {
      setError(e.message)
    }
  }

  async function handleHapus(idx) {
    if (!confirm(`Hapus ${anggota[idx].nama}?`)) return
    try {
      await deleteAnggota(idx)
      setAnggota(anggota.filter((_, i) => i !== idx))
      showToast('Anggota dihapus')
    } catch (e) {
      setError(e.message)
    }
  }

  function handleEdit(idx) {
    setForm({ ...anggota[idx] })
    setEditIdx(idx)
    setShowForm(true)
  }

  // ── Import dari file Excel / CSV ──────────────────────────────────────────
  function handleImportFile(e) {
    const file = e.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = async ev => {
      const wb   = XLSX.read(ev.target.result, { type: 'array' })
      const ws   = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 })
      // Skip baris pertama jika header
      const dataRows = rows.slice(1).filter(r => r[1]) // kolom Nama wajib ada
      const imported = dataRows.map(r => ({
        nip:     String(r[0] || ''),
        nama:    String(r[1] || ''),
        regu:    String(r[2] || 'Regu A'),
        jabatan: String(r[3] || 'Sipir'),
        tarif:   parseInt(r[4]) || 15000,
      }))
      try {
        for (const a of imported) await tambahAnggota(a)
        setAnggota(prev => [...prev, ...imported])
        showToast(`${imported.length} anggota berhasil diimport`)
      } catch (e) {
        setError(e.message)
      }
    }
    reader.readAsArrayBuffer(file)
    e.target.value = ''
  }

  const filtered = filterRegu ? anggota.filter(a => a.regu === filterRegu) : anggota

  // Group by regu for display
  const grouped = REGU_LIST.reduce((acc, r) => {
    const list = filtered.filter(a => a.regu === r)
    if (list.length) acc[r] = list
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

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1rem', flexWrap: 'wrap' }}>
        <select
          value={filterRegu} onChange={e => setFilter(e.target.value)}
          style={selectStyle}
        >
          <option value="">Semua Regu</option>
          {REGU_LIST.map(r => <option key={r}>{r}</option>)}
        </select>
        <button onClick={() => { setForm(EMPTY_FORM); setEditIdx(null); setShowForm(true) }} style={btnPrimaryStyle}>
          + Tambah
        </button>
        <button onClick={() => fileRef.current.click()} style={btnOutlineStyle}>
          Import Excel
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: 'none' }} onChange={handleImportFile} />
        <button onClick={load} style={btnOutlineStyle}>Refresh</button>
      </div>

      {error && (
        <div style={{ background: '#FCEBEB', border: '0.5px solid #F09595', borderRadius: 8, padding: '10px 14px', marginBottom: '1rem', fontSize: 13, color: '#A32D2D' }}>
          {error}
        </div>
      )}

      {/* Template download hint */}
      <div style={{ background: '#E6F1FB', borderRadius: 8, padding: '10px 14px', marginBottom: '1rem', fontSize: 12, color: '#185FA5' }}>
        Format import Excel: <strong>NIP | Nama | Regu | Jabatan | Tarif/Jam</strong> (baris pertama = header)
      </div>

      {loading && <p style={{ fontSize: 13, color: '#888780', textAlign: 'center' }}>Memuat data...</p>}

      {/* List anggota grouped by regu */}
      {Object.entries(grouped).map(([regu, list]) => (
        <div key={regu} style={{ marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={reguBadgeStyle}>{regu}</span>
            <span style={{ fontSize: 12, color: '#888780' }}>{list.length} anggota</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {list.map((a, i) => {
              const globalIdx = anggota.indexOf(a)
              return (
                <div key={a.nip + i} style={cardStyle}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={avatarStyle}>{a.nama.split(' ').map(w => w[0]).slice(0,2).join('')}</div>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontSize: 14, fontWeight: 500, color: '#1a1a1a' }}>{a.nama}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: '#5F5E5A' }}>
                        {a.nip && <span>{a.nip} · </span>}{a.jabatan} · Rp {Number(a.tarif).toLocaleString('id-ID')}/jam
                      </p>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => handleEdit(globalIdx)} style={btnIconStyle}>✏</button>
                      <button onClick={() => handleHapus(globalIdx)} style={{ ...btnIconStyle, color: '#A32D2D', borderColor: '#F09595' }}>✕</button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {!loading && filtered.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: '#888780', fontSize: 13 }}>
          Belum ada anggota. Tambah manual atau import dari Excel.
        </div>
      )}

      {/* Modal Form */}
      {showForm && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)',
          display: 'flex', alignItems: 'flex-end', zIndex: 40,
        }}>
          <div style={{
            background: '#fff', borderRadius: '16px 16px 0 0',
            padding: '1.5rem', width: '100%', maxWidth: 480,
            margin: '0 auto', boxSizing: 'border-box',
          }}>
            <h2 style={{ fontSize: 16, fontWeight: 500, margin: '0 0 1.25rem', color: '#1a1a1a' }}>
              {editIdx !== null ? 'Edit Anggota' : 'Tambah Anggota'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
              <div>
                <Label>NIP</Label>
                <input value={form.nip} onChange={e => setForm({...form, nip: e.target.value})} style={inputStyle} placeholder="Opsional" />
              </div>
              <div>
                <Label>Regu</Label>
                <select value={form.regu} onChange={e => setForm({...form, regu: e.target.value})} style={inputStyle}>
                  {REGU_LIST.map(r => <option key={r}>{r}</option>)}
                </select>
              </div>
            </div>
            <div style={{ marginBottom: 10 }}>
              <Label>Nama Lengkap *</Label>
              <input value={form.nama} onChange={e => setForm({...form, nama: e.target.value})} style={inputStyle} placeholder="Nama petugas" />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: '1.25rem' }}>
              <div>
                <Label>Jabatan</Label>
                <select value={form.jabatan} onChange={e => setForm({...form, jabatan: e.target.value})} style={inputStyle}>
                  {['Sipir','Ka. Regu','Petugas'].map(j => <option key={j}>{j}</option>)}
                </select>
              </div>
              <div>
                <Label>Tarif Lembur/Jam (Rp)</Label>
                <input type="number" value={form.tarif} onChange={e => setForm({...form, tarif: parseInt(e.target.value)||0})} style={inputStyle} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button onClick={() => { setShowForm(false); setForm(EMPTY_FORM); setEditIdx(null) }} style={{ ...btnOutlineStyle, flex: 1 }}>Batal</button>
              <button onClick={handleSimpan} style={{ ...btnPrimaryStyle, flex: 2 }}>Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Label({ children }) {
  return <p style={{ fontSize: 12, color: '#5F5E5A', margin: '0 0 4px' }}>{children}</p>
}

const inputStyle = {
  width: '100%', boxSizing: 'border-box', padding: '8px 10px', fontSize: 13,
  border: '0.5px solid #c8d0dc', borderRadius: 8, background: '#fff', color: '#1a1a1a', outline: 'none',
}
const selectStyle = {
  padding: '8px 10px', fontSize: 13, border: '0.5px solid #c8d0dc',
  borderRadius: 8, background: '#fff', color: '#1a1a1a', outline: 'none',
}
const btnPrimaryStyle = {
  padding: '9px 16px', background: '#0c447c', color: '#fff',
  border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500,
}
const btnOutlineStyle = {
  padding: '9px 14px', background: '#fff', color: '#185FA5',
  border: '0.5px solid #378ADD', borderRadius: 8, fontSize: 13, cursor: 'pointer',
}
const btnIconStyle = {
  padding: '5px 9px', background: '#fff', border: '0.5px solid #c8d0dc',
  borderRadius: 6, fontSize: 13, cursor: 'pointer', color: '#5F5E5A',
}
const cardStyle = {
  background: '#fff', border: '0.5px solid #d3dbe7',
  borderRadius: 10, padding: '10px 12px',
}
const avatarStyle = {
  width: 34, height: 34, borderRadius: '50%',
  background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center',
  fontSize: 12, fontWeight: 500, color: '#185FA5', flexShrink: 0,
}
const reguBadgeStyle = {
  background: '#E6F1FB', color: '#185FA5', fontSize: 12,
  fontWeight: 500, padding: '3px 10px', borderRadius: 6,
}
