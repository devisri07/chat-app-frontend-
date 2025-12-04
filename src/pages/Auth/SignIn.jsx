import React, { useState } from 'react'
import api from '../../lib/api'

export default function SignIn({ onSignedIn, onToggle }){
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState(null)
  const [loading, setLoading] = useState(false)

  const submit = async (e) =>{
    e.preventDefault()
    setErr(null)
    setLoading(true)
    try{
      const res = await api.post('/api/auth/login', { email, password })
      const data = res.data
      const token = data.access_token || data.accessToken || null
      onSignedIn(data.user, token)
    }catch(e){
      console.error('Sign in error:', e)
      setErr(e.response?.data?.error || e.message || 'Network error. Make sure backend is running on http://localhost:5000')
    }finally{
      setLoading(false)
    }
  }

  return (
    <div className="form-container">
      <h2 style={{marginBottom:20, textAlign:'center', color:'#333'}}>Welcome Back</h2>
      <form onSubmit={submit}>
        <div className="form-group">
          <label>Email Address</label>
          <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" required />
        </div>
        {err && <div className="error">{err}</div>}
        <button type="submit" disabled={loading} style={{width:'100%', padding:12, fontSize:16, fontWeight:500}}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>
      <div className="toggle-link">
        Don't have an account? <button onClick={onToggle}>Sign Up</button>
      </div>
    </div>
  )
}
