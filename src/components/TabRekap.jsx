import { useState } from 'react'
import { fetchAbsensi, fetchLembur } from '../lib/sheets'

const REGU_LIST = ['Regu A', 'Regu B', 'Regu C', 'Regu D']
const STATUS_COLOR = {
  Hadir:  '#3B6D11', Izin: '#854F0B',
  Sakit:  '#185FA5', Alpha: '#A32D2D', Cuti: '#3C3489',
}

export default function TabRekap() {
  const thisMonth = new Date().toISOString().slice(0, 7)

  const [bulan, setBulan]         = useState(thisMonth)
  const [filterRegu, setFilter]   = useState('')
  const [data, setData]           = useState(null)
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState('')

  async function loadRekap() {
    setLoading(true); setError(''); setData(null)
    try {
      const [absRows, lmbRows] = await Promise.all([
        fetchAbsensi(bulan),
        fetchLembur(bulan),
      ])

      // Filter by regu
      const abs = filterRegu ? absRows.filter(r => r.regu === filterRegu) : absRows
      const lmb = filterRegu ? lmbRows.filter(r => r.regu === filterRegu) : lmbRows

      // Summary keseluruhan
      const totalHadir  = abs.filter(r => r.status === 'Hadir').length
      const totalAlpha  = abs.filter(r => r.status === 'Alpha').length
      const totalIzin   = abs.filter(r => r.status === 'Izin').length
      const totalSakit  = abs.filter(r => r.status === 'Sakit').length
      const totalLembur = lmb.reduce((a, b) => a + b.total, 0)

      // Per anggota
      const byAnggota = {}
      abs.forEach(r => {
        const k = r.nama
        if (!byAnggota[k]) byAnggota[k] = { nama: k, regu: r.regu, Hadir: 0, Alpha: 0, Izin: 0, Sakit: 0, Cuti: 0, lembur: 0 }
        byAnggota[k][r.status] = (byAnggota[k][r.status] || 0) + 1
      })
      lmb.forEach(r => {
        const k = r.nama
        if (!byAnggota[k]) byAnggota[k] = { nama: k, regu: r.regu, Hadir: 0, Alpha: 0, Izin: 0, Sakit: 0, Cuti: 0, lembur: 0 }
        byAnggota[k].lembur = (byAnggota[k].lembur || 0) + r.total
      })

      // Per regu
      const byRegu = REGU_LIST.reduce((acc, r) => {
        const anggList = Object.values(byAnggota).filter(a => a.regu === r)
        if (anggList.length) {
          acc[r] = {
            hadir:  anggList.reduce((a, b) => a + b.Hadir, 0),
            alpha:  anggList.reduce((a, b) => a + b.Alpha, 0),
            lembur: anggList.reduce((a, b) => a + b.lembur, 0),
          }
        }
        return acc
      }, {})

      setData({ totalHadir, totalAlpha, totalIzin, totalSakit, totalLembur, byAnggota, byRegu })
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      {/* Filter */}
      <div style={{ display: 'flex', gap: 8, marginBottom: '1rem', flexWrap: 'wrap' }}>
        <input
          type="month" value={bulan}
          onChange={e => setBulan(e.target.value)}
          style={inputStyle}
        />
        <select value={filterRegu} onChange={e => setFilter(e.target.value)} style={inputStyle}>
          <option value="">Semua Regu</option>
          {REGU_LIST.map(r => <option key={r}>{r}</option>)}
        </select>
        <button onClick={loadRekap} style={btnPrimaryStyle}>Tampilkan</button>
      </div>

      {error && <div style={{ background: '#FCEBEB', borderRadius: 8, padding: '10px 14px', marginBottom: '1rem', fontSize: 13, color: '#A32D2D' }}>{error}</div>}
      {loading && <p style={{ textAlign: 'center', fontSize: 13, color: '#888780' }}>Memuat data...</p>}

      {data && (
        <>
          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: '1rem' }}>
            <StatCard label="Total Hadir"   value={data.totalHadir} color="#3B6D11" />
            <StatCard label="Alpha"          value={data.totalAlpha} color="#A32D2D" />
            <StatCard label="Izin + Sakit"  value={data.totalIzin + data.totalSakit} color="#854F0B" />
            <StatCard label="Total Lembur"  value={'Rp ' + data.totalLembur.toLocaleString('id-ID')} color="#185FA5" small />
          </div>

          {/* Per regu */}
          {!filterRegu && (
            <div style={{ marginBottom: '1.5rem' }}>
              <p style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a', margin: '0 0 8px' }}>Ringkasan per regu</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {Object.entries(data.byRegu).map(([regu, d]) => (
                  <div key={regu} style={{ ...cardStyle, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={reguBadgeStyle}>{regu}</span>
                      <p style={{ margin: '4px 0 0', fontSize: 12, color: '#888780' }}>
                        Hadir: {d.hadir} · Alpha: {d.alpha}
                      </p>
                    </div>
                    <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: '#185FA5' }}>
                      Rp {d.lembur.toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Per anggota */}
          <p style={{ fontSize: 13, fontWeight: 500, color: '#1a1a1a', margin: '0 0 8px' }}>Detail per anggota</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {Object.values(data.byAnggota)
              .sort((a, b) => b.lembur - a.lembur)
              .map(a => (
              <div key={a.nama} style={cardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={avatarStyle}>{a.nama.split(' ').map(w=>w[0]).slice(0,2).join('')}</div>
                    <div>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: '#1a1a1a' }}>{a.nama}</p>
                      <p style={{ margin: '2px 0 0', fontSize: 11, color: '#888780' }}>{a.regu}</p>
                    </div>
                  </div>
                  <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: '#185FA5' }}>
                    Rp {(a.lembur || 0).toLocaleString('id-ID')}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {['Hadir','Izin','Sakit','Alpha','Cuti'].map(s => a[s] > 0 && (
                    <span key={s} style={{
                      fontSize: 11, padding: '2px 8px', borderRadius: 4,
                      background: s === 'Hadir' ? '#EAF3DE' : s === 'Alpha' ? '#FCEBEB' : '#FFF3E0',
                      color: STATUS_COLOR[s],
                    }}>
                      {s}: {a[s]}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {Object.keys(data.byAnggota).length === 0 && (
            <p style={{ textAlign: 'center', fontSize: 13, color: '#888780' }}>Tidak ada data untuk filter ini.</p>
          )}
        </>
      )}

      {!data && !loading && (
        <div style={{ textAlign: 'center', padding: '3rem 0', color: '#888780', fontSize: 13 }}>
          Pilih bulan dan klik Tampilkan untuk melihat rekap.
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, color, small }) {
  return (
    <div style={{ background: '#fff', border: '0.5px solid #d3dbe7', borderRadius: 8, padding: '10px', textAlign: 'center' }}>
      <p style={{ fontSize: 11, color: '#888780', margin: '0 0 4px' }}>{label}</p>
      <p style={{ fontSize: small ? 14 : 22, fontWeight: 500, margin: 0, color }}>{value}</p>
    </div>
  )
}

const cardStyle     = { background: '#fff', border: '0.5px solid #d3dbe7', borderRadius: 10, padding: '10px 12px' }
const inputStyle    = { padding: '8px 10px', fontSize: 13, border: '0.5px solid #c8d0dc', borderRadius: 8, background: '#fff', color: '#1a1a1a', outline: 'none' }
const btnPrimaryStyle = { padding: '9px 18px', background: '#0c447c', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer', fontWeight: 500 }
const avatarStyle   = { width: 32, height: 32, borderRadius: '50%', background: '#E6F1FB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 500, color: '#185FA5', flexShrink: 0 }
const reguBadgeStyle = { background: '#E6F1FB', color: '#185FA5', fontSize: 12, fontWeight: 500, padding: '3px 10px', borderRadius: 6 }
