import { useState } from 'react'
import { getConfig } from '../lib/sheets'

export default function Login({ onLogin }) {
  const [pass, setPass] = useState('')
  const [err, setErr]   = useState('')

  function handleSubmit(e) {
    e.preventDefault()
    const cfg = getConfig()
    const stored = cfg.adminPass || 'admin123'
    if (pass === stored) {
      onLogin()
    } else {
      setErr('Password salah')
      setPass('')
    }
  }

  return (
    <div style={{
      minHeight: '100dvh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      background: '#f0f4f8', padding: '1.5rem',
    }}>
      <div style={{
        width: '100%', maxWidth: 360,
        background: '#fff', borderRadius: 16,
        border: '0.5px solid #d3dbe7',
        overflow: 'hidden',
      }}>
        <div style={{ background: '#0c447c', padding: '1.5rem 1.5rem 1.25rem' }}>
          <p style={{ color: '#85B7EB', fontSize: 11, margin: '0 0 4px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Lapas Kelas 2A Banda Aceh
          </p>
          <h1 style={{ color: '#fff', fontSize: 20, fontWeight: 500, margin: 0 }}>
            Sistem Absensi Regu Jaga
          </h1>
          <p style={{ color: '#B5D4F4', fontSize: 13, margin: '6px 0 0' }}>
            Bagian Keamanan dan Ketertiban
          </p>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '1.5rem' }}>
          <label style={{ fontSize: 12, color: '#5F5E5A', display: 'block', marginBottom: 4 }}>
            Password Admin
          </label>
          <input
            type="password"
            value={pass}
            onChange={e => { setPass(e.target.value); setErr('') }}
            placeholder="Masukkan password"
            autoFocus
            style={{
              width: '100%', boxSizing: 'border-box',
              padding: '9px 12px', fontSize: 14,
              border: err ? '0.5px solid #E24B4A' : '0.5px solid #c8d0dc',
              borderRadius: 8, marginBottom: 12,
              outline: 'none', background: '#fff', color: '#1a1a1a',
            }}
          />
          {err && (
            <p style={{ color: '#A32D2D', fontSize: 12, margin: '-8px 0 12px' }}>{err}</p>
          )}
          <button type="submit" style={{
            width: '100%', padding: '10px',
            background: '#0c447c', color: '#fff', border: 'none',
            borderRadius: 8, fontSize: 14, cursor: 'pointer', fontWeight: 500,
          }}>
            Masuk
          </button>
        </form>
      </div>

      <p style={{ fontSize: 11, color: '#888780', marginTop: '1.5rem', textAlign: 'center' }}>
        Password default: <code style={{ background: '#e8ecf0', padding: '1px 6px', borderRadius: 4 }}>admin123</code><br />
        Ubah di menu Pengaturan setelah login
      </p>
    </div>
  )
}
