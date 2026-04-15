import { useState } from 'react'
import TabAbsensi   from '../components/TabAbsensi'
import TabLembur    from '../components/TabLembur'
import TabRekap     from '../components/TabRekap'
import TabAnggota   from '../components/TabAnggota'
import TabPengaturan from '../components/TabPengaturan'

const TABS = [
  { id: 'absensi',    label: 'Absensi',   icon: '✓' },
  { id: 'lembur',     label: 'Lembur',    icon: '₊' },
  { id: 'rekap',      label: 'Rekap',     icon: '≡' },
  { id: 'anggota',    label: 'Anggota',   icon: '⊕' },
  { id: 'pengaturan', label: 'Atur',      icon: '⚙' },
]

export default function Dashboard({ onLogout }) {
  const [active, setActive] = useState('absensi')

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      background: '#f0f4f8', fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>
      {/* Header */}
      <div style={{
        background: '#0c447c', padding: '0.9rem 1.25rem',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div>
          <p style={{ color: '#85B7EB', fontSize: 10, margin: '0 0 2px', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            Lapas Kelas 2A Banda Aceh
          </p>
          <h1 style={{ color: '#fff', fontSize: 17, fontWeight: 500, margin: 0 }}>
            {TABS.find(t => t.id === active)?.label === 'Atur' ? 'Pengaturan' :
             TABS.find(t => t.id === active)?.label}
          </h1>
        </div>
        <button
          onClick={onLogout}
          style={{
            background: 'rgba(255,255,255,0.12)', border: '0.5px solid rgba(255,255,255,0.25)',
            color: '#fff', borderRadius: 8, padding: '5px 12px', fontSize: 12, cursor: 'pointer',
          }}
        >
          Keluar
        </button>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '1rem', paddingBottom: '5rem' }}>
        {active === 'absensi'    && <TabAbsensi />}
        {active === 'lembur'     && <TabLembur />}
        {active === 'rekap'      && <TabRekap />}
        {active === 'anggota'    && <TabAnggota />}
        {active === 'pengaturan' && <TabPengaturan onLogout={onLogout} />}
      </div>

      {/* Bottom Nav */}
      <div style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: '#fff', borderTop: '0.5px solid #d3dbe7',
        display: 'flex', zIndex: 10,
      }}>
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setActive(t.id)}
            style={{
              flex: 1, padding: '10px 0 8px', border: 'none', cursor: 'pointer',
              background: 'transparent', display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 3,
              borderTop: active === t.id ? '2px solid #0c447c' : '2px solid transparent',
            }}
          >
            <span style={{ fontSize: 16, color: active === t.id ? '#0c447c' : '#888780' }}>
              {t.icon}
            </span>
            <span style={{
              fontSize: 10, fontWeight: active === t.id ? 500 : 400,
              color: active === t.id ? '#0c447c' : '#888780',
            }}>
              {t.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
