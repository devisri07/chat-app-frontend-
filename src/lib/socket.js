import { io } from 'socket.io-client'
import api from './api'

let socket = null
let currentToken = null

const WS_BASE = import.meta.env.VITE_WS_URL || (import.meta.env.VITE_API_URL || 'http://localhost:5000')

const createSocket = (token) =>{
  // create a fresh socket instance
  if(socket){
    try{ socket.disconnect() }catch(e){}
    socket = null
  }
  currentToken = token
  socket = io(WS_BASE, { 
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5
  })
  let retried = false
  socket.on('connect_error', async (err) => {
    console.error('socket connect_error', err)
    // try a single refresh attempt if connection failed due to auth
    if(!retried){
      retried = true
      try{
        const res = await api.post('/api/auth/refresh', {}, { withCredentials: true })
        const newToken = res.data.access_token || res.data.accessToken || null
        if(newToken){
          currentToken = newToken
          // recreate socket with new token
          createSocket(newToken)
        }
      }catch(e){
        // refresh failed — leave to app to redirect to login
        console.warn('refresh failed during socket connect_error', e)
      }
    }
  })
  socket.on('connect', ()=>{
    console.log('socket connected', socket.id)
  })
  socket.on('disconnect', (reason)=>{
    console.log('socket disconnected', reason)
  })
  return socket
}

const getSocket = (token) =>{
  // prefer existing connected socket with same token
  if(socket && socket.connected && token === currentToken) return socket
  return createSocket(token)
}

const setToken = (token)=>{
  // if no socket, just set currentToken; next getSocket will create
  if(!socket) { currentToken = token; return }
  // if token changed, recreate socket
  if(token !== currentToken){
    createSocket(token)
  }
}

const disconnect = ()=>{
  if(socket){
    try{ socket.disconnect() }catch(e){}
    socket = null
    currentToken = null
  }
}

export default { getSocket, setToken, disconnect }
