import React, { useEffect, useState, useRef } from 'react'
import api from '../../lib/api'
import socketManager from '../../lib/socket'

export default function ChannelView({ channelId, channelName, user }){
  const [messages, setMessages] = useState([])
  const [onlineUsers, setOnlineUsers] = useState({})
  const [totalMembers, setTotalMembers] = useState(0)
  const [nextCursor, setNextCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(false)
  const [messageText, setMessageText] = useState('')
  const socketRef = useRef(null)
  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const isLoadingMoreRef = useRef(false)

  const scrollToBottom = () => {
    setTimeout(() => {
      if(messagesContainerRef.current){
        messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight
      }
    }, 10)
  }

  useEffect(() => {
    // Only scroll to bottom if we're not loading older messages
    if(!isLoadingMoreRef.current){
      scrollToBottom()
    }
  }, [messages])

  useEffect(()=>{
    let mounted = true
    ;(async ()=>{
      try{
        // Fetch channel info to get member count
        const channelRes = await api.get(`/api/channels`)
        if(!mounted) return
        const channelData = channelRes.data.channels.find(c => c.id === channelId)
        if(channelData){
          setTotalMembers(channelData.member_count || 0)
        }

        // Fetch messages
        const res = await api.get(`/api/channels/${channelId}/messages`, { params: { limit: 50 } })
        if(!mounted) return
        setMessages(res.data.messages.reverse())
        setNextCursor(res.data.next_cursor)
        setHasMore(res.data.has_more)
        isLoadingMoreRef.current = false
      }catch(e){
        console.error(e)
      }
    })()

    const socket = socketManager.getSocket(user.accessToken)
    socketRef.current = socket
    socket.emit('join_channel', { channel_id: channelId }, (ack)=>{
      console.log('joined', ack)
    })

    // Handler for getting initial list of online users
    socket.on('online_users_list', (data)=>{
      console.log('Online users list received:', data)
      console.log('Online users users object:', data.users)
      if(data.users){
        console.log('Setting online users to:', data.users)
        setOnlineUsers(data.users)
      }
    })

    socket.on('message', (msg)=>{
      console.log('Socket received message:', msg)
      if(msg.channel_id === channelId){
        isLoadingMoreRef.current = false
        setMessages(prev => {
          // Check if we have a temp message for this real message
          const tempIndex = prev.findIndex(m => m.id === msg.temp_id)
          console.log('Temp message index:', tempIndex, 'Messages count:', prev.length)
          if(tempIndex >= 0){
            // Replace temp message with real one
            console.log('Replacing temp message at index', tempIndex)
            const newMessages = [...prev]
            newMessages[tempIndex] = msg
            return newMessages
          }
          // Check if message already exists by real id
          if(prev.some(m => m.id === msg.id)){
            console.log('Message already exists with id:', msg.id)
            return prev // Already have this message
          }
          // New message, add it
          console.log('Adding new message:', msg.id)
          return [...prev, msg]
        })
      }
    })

    socket.on('presence_update', (data)=>{
      console.log('Presence update received:', data)
      if(data.action === 'joined'){
        console.log('User joined:', data.user_id, data.display_name)
        setOnlineUsers(prev => {
          const updated = {...prev, [data.user_id]: { display_name: data.display_name }}
          console.log('Updated online users after join:', updated)
          return updated
        })
      }else if(data.action === 'left'){
        console.log('User left:', data.user_id)
        setOnlineUsers(prev => {
          const next = { ...prev }
          delete next[data.user_id]
          console.log('Updated online users after leave:', next)
          return next
        })
      }
    })

    return ()=>{
      mounted = false
      socket.emit('leave_channel', { channel_id: channelId })
      socket.off('message')
      socket.off('presence_update')
      socket.off('online_users_list')
    }
  }, [channelId, user.accessToken])

  const handleSend = async (e)=>{
    e.preventDefault()
    if(!messageText.trim()) return

    const socket = socketRef.current
    const tempId = `temp-${Date.now()}-${Math.random()}`
    
    socket.emit('send_message', { channel_id: channelId, content: messageText.trim(), temp_id: tempId }, (ack)=>{
      console.log('sent ack', ack)
    })
    
    setMessages(prev => [...prev, { 
      id: tempId, 
      channel_id: channelId, 
      user_id: user.id, 
      content: messageText.trim(), 
      created_at: new Date().toISOString(), 
      user: { display_name: user.display_name },
      temp: true 
    }])
    setMessageText('')
  }

  const handleLoadMore = async ()=>{
    if(!nextCursor || loading) return
    setLoading(true)
    isLoadingMoreRef.current = true
    try{
      const res = await api.get(`/api/channels/${channelId}/messages`, { params: { limit: 50, before: nextCursor } })
      setMessages(prev => [...res.data.messages.reverse(), ...prev])
      setNextCursor(res.data.next_cursor)
      setHasMore(res.data.has_more)
    }catch(e){
      console.error(e)
    }finally{
      setLoading(false)
      isLoadingMoreRef.current = false
    }
  }

  return (
    <div className="channel-view">
      <div className="channel-header">
        <div className="channel-header-left">
          <span className="channel-name"># {channelName || channelId}</span>
          <span className="channel-online">👥 {Object.keys(onlineUsers).length}/{totalMembers} online</span>
        </div>
        {Object.keys(onlineUsers).length > 0 && (
          <div className="online-users">
            {Object.values(onlineUsers).map((u, i) => (
              <div key={i} className="online-user">
                <span className="online-indicator"></span>
                {u.display_name}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="messages-container" ref={messagesContainerRef}>
        {hasMore && (
          <button className="load-more-btn" onClick={handleLoadMore} disabled={loading}>
            {loading ? '⏳ Loading...' : '📜 Load Earlier Messages'}
          </button>
        )}
        {messages.map(m => (
          <div key={m.id || m.temp_id} className={`message-item ${m.user_id === user.id ? 'own' : ''}`}>
            <div className="message-sender">
              <strong>{m.user?.display_name || 'Unknown'}</strong>
              <span>{new Date(m.created_at).toLocaleString()}</span>
            </div>
            <div className="message-content">{m.content}</div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="input-section">
        <form onSubmit={handleSend} className="input-form">
          <input
            type="text"
            placeholder="Type a message..."
            value={messageText}
            onChange={e=>setMessageText(e.target.value)}
            maxLength={4000}
          />
          <button type="submit" disabled={!messageText.trim()}>Send</button>
        </form>
      </div>
    </div>
  )
}
