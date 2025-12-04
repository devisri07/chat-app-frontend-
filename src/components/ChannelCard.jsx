import React from 'react'

export default function ChannelCard({ channel, onOpen }){
  return (
    <div style={{padding:8, borderBottom:'1px solid #eee'}}>
      <div style={{display:'flex', justifyContent:'space-between'}}>
        <div>
          <strong>{channel.name}</strong>
        </div>
        <div>
          <button onClick={onOpen}>Open</button>
        </div>
      </div>
    </div>
  )
}
