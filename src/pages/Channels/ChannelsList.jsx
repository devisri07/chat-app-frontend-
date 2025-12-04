import React, { useEffect, useState } from 'react'
import api from '../../lib/api'
import ChannelView from './ChannelView'

export default function ChannelsList({ user, onSignOut }){
  const [channels, setChannels] = useState([])
  const [activeChannel, setActiveChannel] = useState(null)
  const [newChannelName, setNewChannelName] = useState('')
  const [isPrivate, setIsPrivate] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleteChannelId, setDeleteChannelId] = useState(null)
  const [recentMessages, setRecentMessages] = useState([])

  const loadChannels = async ()=>{
    try{
      const res = await api.get('/api/channels')
      const chans = res.data.channels || []
      setChannels(chans)
      // Auto-select first channel if none selected
      if(chans.length > 0 && !activeChannel){
        setActiveChannel(chans[0])
      }
      setError(null)
      loadRecentMessages(chans)
    }catch(e){
      console.error(e)
      // try to refresh token once if unauthorized
      if(e?.response?.status === 401){
        try{
          const r = await api.post('/api/auth/refresh', {}, { withCredentials: true })
          const newToken = r.data.access_token || r.data.accessToken || null
          if(newToken){
            api.setAccessToken(newToken)
            localStorage.setItem('accessToken', newToken)
            // retry
            const retry = await api.get('/api/channels')
            const chans = retry.data.channels || []
            setChannels(chans)
            if(chans.length > 0 && !activeChannel){
              setActiveChannel(chans[0])
            }
            setError(null)
            loadRecentMessages(chans)
            return
          }
        }catch(_){
          // fallthrough to error
        }
      }
      setError('Failed to load channels')
    }
  }

  const loadRecentMessages = async (channelsList)=>{
    try{
      const allMessages = []
      // Fetch messages from first few channels
      for(let i = 0; i < Math.min(3, channelsList.length); i++){
        try{
          const res = await api.get(`/api/channels/${channelsList[i].id}/messages`, { params: { limit: 5 } })
          if(res.data.messages){
            allMessages.push(...res.data.messages.slice(-3).map(m => ({
              ...m,
              channelName: channelsList[i].name
            })))
          }
        }catch(_){
          // Skip if error loading from this channel
        }
      }
      // Sort by date descending and take last 10
      const sorted = allMessages.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 10)
      setRecentMessages(sorted)
    }catch(e){
      console.error('Error loading recent messages:', e)
    }
  }

  useEffect(()=>{
    loadChannels()
  },[])

  const handleCreateChannel = async (e)=>{
    e.preventDefault()
    if(!newChannelName.trim()){
      setError('Channel name required')
      return
    }
    
    setLoading(true)
    try{
      console.log('Creating channel with name:', newChannelName.trim(), 'private:', isPrivate)
      const res = await api.post('/api/channels', {
        name: newChannelName.trim(),
        is_private: isPrivate
      })
      console.log('Channel created:', res.data)
      const created = res.data.channel
      setChannels(prev => [...prev, created])
      setNewChannelName('')
      setIsPrivate(false)
      setError(null)
      // auto-open new channel
      setActiveChannel(created)
    }catch(e){
      const errorMsg = e.response?.data?.error || e.message || 'Failed to create channel'
      console.error('Create channel error:', {
        status: e.response?.status,
        data: e.response?.data,
        message: e.message
      })
      setError(errorMsg)
    }finally{
      setLoading(false)
    }
  }

  const handleDeleteChannel = async ()=>{
    if(!deleteChannelId) return
    try{
      await api.delete(`/api/channels/${deleteChannelId}`)
      setChannels(prev => prev.filter(c => c.id !== deleteChannelId))
      if(activeChannel?.id === deleteChannelId){
        setActiveChannel(null)
      }
      setShowDeleteModal(false)
      setDeleteChannelId(null)
      setError(null)
    }catch(e){
      const errorMsg = e.response?.data?.error || e.message || 'Failed to delete channel'
      console.error('Delete channel error:', errorMsg)
      setError(errorMsg)
      setShowDeleteModal(false)
      setDeleteChannelId(null)
    }
  }
  return (
    <div className="channels-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <h2>💬 Chat App</h2>
          <button onClick={onSignOut} style={{padding:'8px 12px', fontSize:'12px'}}>Sign Out</button>
        </div>

        <div className="sidebar-content">
          {channels.length === 0 ? (
            <div style={{padding:'20px', textAlign:'center', color:'#65676b', fontSize:'13px'}}>
              No channels yet. Create one to get started!
            </div>
          ) : (
            channels.map(c=> (
              <div 
                key={c.id} 
                className={`channel-item ${activeChannel?.id === c.id ? 'active' : ''}`}
                style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}
                onClick={()=>setActiveChannel(c)}
              >
                <div style={{display:'flex', alignItems:'center', gap:4, flex:1, overflow:'hidden'}}>
                  <div className="channel-item-name"># {c.name}</div>
                  {c.is_private && <span style={{fontSize:'11px', color:'#999'}}>🔒</span>}
                  <span style={{fontSize:'12px', color:'#999', marginLeft:'8px'}}>({c.member_count || 0})</span>
                </div>
                <button
                  onClick={(e)=>{
                    e.stopPropagation()
                    setDeleteChannelId(c.id)
                    setShowDeleteModal(true)
                  }}
                  style={{
                    background:'#ff4d4f',
                    color:'white',
                    border:'none',
                    padding:'6px 10px',
                    borderRadius:'4px',
                    fontSize:'12px',
                    cursor:'pointer',
                    marginLeft:'8px'
                  }}
                >
                  🗑️
                </button>
              </div>
            ))
          )}}
        </div>

        <form onSubmit={handleCreateChannel} className="create-channel-form">
          <h4>Create Channel</h4>
          {error && <div className="error">{error}</div>}
          <input
            type="text"
            placeholder="Channel name"
            value={newChannelName}
            onChange={e=>setNewChannelName(e.target.value)}
            disabled={loading}
            maxLength={50}
          />
          <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:8, fontSize:13}}>
            <input 
              type="checkbox" 
              id="private-check"
              checked={isPrivate}
              onChange={e=>setIsPrivate(e.target.checked)}
              style={{width:'auto', padding:0}}
            />
            <label htmlFor="private-check" style={{margin:0, fontWeight:400}}>Private channel</label>
          </div>
          <button type="submit" className="create-btn" disabled={loading || !newChannelName.trim()}>
            {loading ? '⏳ Creating...' : '➕ Create Channel'}
          </button>
        </form>
      </div>

      <div className="main-content" style={{display: 'flex', flexDirection: 'column'}}>
        {activeChannel ? (
          <ChannelView channelId={activeChannel.id} channelName={activeChannel.name} user={user} onBack={()=>setActiveChannel(null)} />
        ) : (
          <div style={{flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff'}}>
            <div style={{textAlign: 'center', color: '#a0a3a7'}}>
              <p>Select a channel to start chatting</p>
            </div>
          </div>
        )}
      </div>

      {showDeleteModal && (
        <div style={{
          position:'fixed',
          top:0,
          left:0,
          right:0,
          bottom:0,
          background:'rgba(0,0,0,0.5)',
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          zIndex:1000
        }}>
          <div style={{
            background:'white',
            padding:'24px',
            borderRadius:'8px',
            boxShadow:'0 2px 8px rgba(0,0,0,0.15)',
            maxWidth:'400px',
            width:'90%'
          }}>
            <h3 style={{margin:'0 0 12px 0', color:'#1c1e21'}}>Delete Channel?</h3>
            <p style={{margin:'0 0 20px 0', color:'#65676b', fontSize:'14px'}}>
              Are you sure you want to delete this channel? This action cannot be undone.
            </p>
            <div style={{display:'flex', gap:'12px', justifyContent:'flex-end'}}>
              <button
                onClick={()=>{
                  setShowDeleteModal(false)
                  setDeleteChannelId(null)
                }}
                style={{
                  padding:'8px 16px',
                  border:'1px solid #ccc',
                  background:'#fff',
                  borderRadius:'4px',
                  cursor:'pointer',
                  fontSize:'14px'
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteChannel}
                style={{
                  padding:'8px 16px',
                  background:'#ff4d4f',
                  color:'white',
                  border:'none',
                  borderRadius:'4px',
                  cursor:'pointer',
                  fontSize:'14px'
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
