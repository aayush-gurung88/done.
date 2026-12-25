import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import undrawDone from '../assets/undraw_done.svg'

function Login() {
  const { signIn, isAuthenticated } = useAuth()
  const navigate = useNavigate()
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
    const result = await signIn({ email, password })
    setLoading(false)
    if (result.success) navigate('/calendar')
    else setError(result.message)
  }

  return (
    <main className="auth-page" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1C1917', padding: '24px' }}>
      <div className="auth-layout" style={{ display: 'flex', flexDirection: 'row', width: '85%', maxWidth: '960px', alignItems: 'center', justifyContent: 'space-between' }}>
        <form className="auth-form" onSubmit={handleSubmit} style={{ width: '45%', paddingRight: '48px' }}>
          <h1 style={{ fontFamily: 'DM Sans, sans-serif', fontSize: '48px', fontWeight: 800, color: '#F5F0E8', marginBottom: '40px' }}>
            Welcome Back!!
          </h1>

          <div style={{ position: 'relative', marginBottom: '26px' }}>
            <label htmlFor="login-email" style={{ position: 'absolute', top: '-10px', left: '30px', background: '#292524', padding: '0 8px', fontSize: '13px', color: '#C9C2BC' }}>
              Email
            </label>
            <span aria-hidden="true" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#6B6560' }}>
              ✉
            </span>
            <input
              id="login-email"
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

          <div style={{ position: 'relative', marginBottom: '8px' }}>
            <label htmlFor="login-password" style={{ position: 'absolute', top: '-10px', left: '30px', background: '#292524', padding: '0 8px', fontSize: '13px', color: '#C9C2BC' }}>
              Password
            </label>
            <span aria-hidden="true" style={{ position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)', color: '#6B6560' }}>
              🔒
            </span>
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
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
              aria-controls="login-password"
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

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '40px' }}>
            <button
              type="button"
              onClick={() => {}}
              style={{
                border: 'none',
                background: 'transparent',
                color: '#6EAF85',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
                fontFamily: 'DM Sans, sans-serif',
                padding: 0,
              }}
            >
              Forgot Password?
            </button>
          </div>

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
            {loading ? 'Logging in...' : 'Login'}
          </button>

          {error && (
            <p role="alert" style={{ color: '#FFB4AB', fontSize: '13px', textAlign: 'center', marginTop: '8px' }}>
              {error}
            </p>
          )}

          <p style={{ textAlign: 'center', fontSize: '14px', color: '#C9C2BC', marginBottom: 0 }}>
            Don&apos;t have an account?{' '}
            <Link
              to="/signup"
              style={{ color: '#A7D9B7', fontWeight: 600, textDecoration: 'underline' }}
            >
              Sign up
            </Link>
          </p>
        </form>

        <div className="auth-art" style={{ width: '55%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
      </div>
    </main>
  )
}

export default Login
