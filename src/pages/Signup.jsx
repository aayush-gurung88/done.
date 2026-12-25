import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import undrawDone from '../assets/undraw_done.svg'

function Signup() {
  const { signUp, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) {
    return <Navigate to="/calendar" replace />
  }

  const togglePasswordVisibility = () => {
    setShowPassword(prev => !prev)
  }

  const handleSubmit = async event => {
    event.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    const result = await signUp({ fullName, email, password })
    setLoading(false)
    if (result.success) navigate('/login')
    else setError(result.message)
  }

  return (
    <main className="auth-page" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1C1917', padding: '24px' }}>
      <div className="auth-layout" style={{ display: 'flex', flexDirection: 'row', width: '85%', maxWidth: '960px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="auth-art" style={{ width: '45%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div
            style={{
              width: '420px',
              height: '520px',
              borderRadius: '210px 210px 0 0',
              background: '#1E3328',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              position: 'relative',
            }}
          >
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <img
                src={undrawDone}
                alt=""
                style={{ width: '85%', height: '85%', objectFit: 'contain' }}
              />
            </div>
          </div>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} style={{ width: '55%', paddingLeft: '48px' }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '48px', fontWeight: 800, color: '#F5F0E8', marginBottom: '40px' }}>
            Create Account
          </h1>

          <div style={{ position: 'relative', marginBottom: '26px' }}>
            <label htmlFor="signup-email" style={{ position: 'absolute', top: '-10px', left: '30px', background: '#292524', padding: '0 8px', fontSize: '13px', color: '#C9C2BC' }}>
              Email
            </label>
            <span aria-hidden="true" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#6B6560' }}>
              ✉
            </span>
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={e => {
                setEmail(e.target.value)
                setError('')
              }}
              placeholder="Your email address"
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '999px',
                border: '1.5px solid #3D3530',
                padding: '0 20px 0 44px',
                fontSize: '14px',
                background: 'transparent',
                outline: 'none',
                color: '#F5F0E8',
                fontFamily: 'DM Sans, sans-serif',
              }}
            />
          </div>

          <div style={{ position: 'relative', marginBottom: '26px' }}>
            <label htmlFor="signup-name" style={{ position: 'absolute', top: '-10px', left: '30px', background: '#292524', padding: '0 8px', fontSize: '13px', color: '#C9C2BC' }}>
              Full name
            </label>
            <span aria-hidden="true" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#6B6560' }}>
              👤
            </span>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={e => {
                setFullName(e.target.value)
                setError('')
              }}
              placeholder="Your name"
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '999px',
                border: '1.5px solid #3D3530',
                padding: '0 20px 0 44px',
                fontSize: '14px',
                background: 'transparent',
                outline: 'none',
                color: '#F5F0E8',
                fontFamily: 'DM Sans, sans-serif',
              }}
            />
          </div>

          <div style={{ position: 'relative', marginBottom: '8px' }}>
            <label htmlFor="signup-password" style={{ position: 'absolute', top: '-10px', left: '30px', background: '#292524', padding: '0 8px', fontSize: '13px', color: '#C9C2BC' }}>
              Password
            </label>
            <span aria-hidden="true" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#6B6560' }}>
              🔒
            </span>
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              value={password}
              onChange={e => {
                setPassword(e.target.value)
                setError('')
              }}
              placeholder="Your password"
              style={{
                width: '100%',
                height: '52px',
                borderRadius: '999px',
                border: '1.5px solid #3D3530',
                padding: '0 72px 0 44px',
                fontSize: '14px',
                background: 'transparent',
                outline: 'none',
                color: '#F5F0E8',
                fontFamily: 'DM Sans, sans-serif',
              }}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-controls="signup-password"
              onClick={togglePasswordVisibility}
              style={{
                position: 'absolute',
                right: '16px',
                top: '50%',
                transform: 'translateY(-50%)',
                border: 'none',
                background: 'none',
                color: '#C9C2BC',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'DM Sans, sans-serif',
                padding: 0, 
              }}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {error && (
            <div role="alert" style={{ color: '#FFB4AB', fontSize: '13px', marginBottom: '16px' }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              height: '56px',
              borderRadius: '999px',
              background: '#4D7C5F',
              color: '#F5F0E8',
              fontSize: '18px',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              opacity: loading ? 0.6 : 1,
            }}
          >
            {loading ? 'Creating account...' : 'Create Account'}
          </button>

          <p style={{ textAlign: 'center', fontSize: '14px', color: '#C9C2BC', marginBottom: 0 }}>
            Already have an account?{' '}
            <Link
              to="/login"
              style={{ color: '#A7D9B7', fontWeight: 600, textDecoration: 'underline' }}
            >
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </main>
  )
}

export default Signup
