
import React, { useState, useEffect } from 'react'
import SignIn from './pages/Auth/SignIn'
import SignUp from './pages/Auth/SignUp'
import ChannelsList from './pages/Channels/ChannelsList'
import api from './lib/api'
import socketManager from './lib/socket'
import './App.css'

export default function App() {
  const [user, setUser] = useState(null)
  const [showSignup, setShowSignup] = useState(false)

  useEffect(()=>{
    // Restore user and token from localStorage on mount
    const stored = localStorage.getItem('user') 
    const token = localStorage.getItem('accessToken')
    if(stored && token){
      try{
        const parsed = JSON.parse(stored)
        api.setAccessToken(token)
        socketManager.setToken(token)
        setUser({ ...parsed, accessToken: token })
      }catch(e){
        console.warn('Failed to restore user session', e)
        localStorage.removeItem('user')
        localStorage.removeItem('accessToken')
      }
    }
  }, [])

  const handleSignedIn = (u, token) => {
    if (token) {
      api.setAccessToken(token)
      socketManager.setToken(token)
      localStorage.setItem('accessToken', token)
      localStorage.setItem('user', JSON.stringify(u))
    }
    setUser({ ...u, accessToken: token })
  }

  const handleSignOut = () => {
    api.setAccessToken(null)
    socketManager.disconnect()
    setUser(null)
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
  }

  if (!user) {
    return (
      <>
        {showSignup ? (
          <SignUp
            onSignedUp={(u, token) => { handleSignedIn(u, token); }}
            onToggle={() => setShowSignup(false)}   // Go to Sign In
          />
        ) : (
          <SignIn
            onSignedIn={(u, token) => { handleSignedIn(u, token); }}
            onToggle={() => setShowSignup(true)}    // Go to Sign Up
          />
        )}
      </>
    )
  }

  return <ChannelsList user={user} onSignOut={handleSignOut} />
}

