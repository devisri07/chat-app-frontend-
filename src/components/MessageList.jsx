import React from 'react'

function MessageItem({ message, currentUser }){
  const mine = message.user_id === currentUser.id
  const senderName = message.user?.display_name || message.user_id || 'Unknown'
  const timestamp = new Date(message.created_at).toLocaleString()
  
  return (
    <div style={{padding:8, background: mine ? '#e6ffe6' : '#f5f5f5', marginBottom:8, borderRadius:6, borderLeft: mine ? '4px solid #4caf50' : '4px solid #ccc'}}>
      <div style={{fontSize:12, color:'#666', marginBottom:4}}>
        <strong>{senderName}</strong> • {timestamp}
      </div>
      <div style={{wordWrap:'break-word'}}>{message.content}</div>
    </div>
  )
}

export default function MessageList({ messages, currentUser }){
  return (
    <div>
      {messages.map(m => <MessageItem key={m.id || m.temp_id} message={m} currentUser={currentUser} />)}
    </div>
  )
}
