import React, { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'

export default function MessageInput({ onSend }){
  const [text, setText] = useState('')

  const submit = (e)=>{
    e.preventDefault()
    if(!text.trim()) return
    const tempId = `temp-${uuidv4()}`
    onSend(text.trim(), tempId)
    setText('')
  }

  return (
    <form onSubmit={submit} style={{display:'flex', gap:8}}>
      <input style={{flex:1}} value={text} onChange={e=>setText(e.target.value)} placeholder="Message..." />
      <button type="submit">Send</button>
    </form>
  )
}
