import React from 'react'

export default function PresenceIndicator({ status }){
  const color = status === 'online' ? 'green' : status === 'away' ? 'orange' : 'gray'
  return <span style={{display:'inline-block', width:10, height:10, background:color, borderRadius:999}} />
}
