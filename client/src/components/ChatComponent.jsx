import React from 'react'
import { useState } from 'react'

export const ChatComponent = () => {
  const [userMessage, setUserMessage] = useState('')
  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(false)

  const HandleUserSubmitButton = async (message) =>{
    setIsLoading(true)
    setMessages(prev => [...prev, {message: message, by: 'user', id: crypto.randomUUID()}])
    setUserMessage('')
    const res = await fetch(`${import.meta.env.VITE_GET_CHAT_URL}?message=${message}`)
    const data =  await res.json()
    setIsLoading(false)
    setMessages(prev => [...prev, {message: data.message, by: 'system', id: crypto.randomUUID()}])
  }

  return (
    <div className='h-full flex flex-col bg-gray-200'>
  <div className="h-[90%] w-full  p-4 space-y-2 overflow-y-auto">

    {
      messages.length == 0 && 
      <div className='w-full h-full flex justify-center items-center text-2xl'>
        <h2>Welcome, What should I summarize?</h2>
      </div>
    }

    {messages.map((m) => (
      <div
        key={m.id}
        className={`flex ${m.by === "system" ? "justify-start" : "justify-end"}`}
      >
        <div
          className={`
            max-w-[70%]
            px-4 py-2
            rounded-2xl
            text-sm
            ${
              m.by === "system"
                ? "bg-white text-gray-800 rounded-bl-none"
                : "bg-blue-500 text-white rounded-br-none" 
            }
          `}
        >
          {m.message}
        </div>
      </div>
    ))}
  </div>

        <div className='h-[10%] flex items-center justify-center gap-1'>
            <input type='text' className='h-10 w-[80%] border-2 rounded-xl px-2' placeholder='Enter your query here'
            value={userMessage}
            onChange={(e)=>setUserMessage(e.target.value)}
            ></input>
            <button type='submit' className='h-10 border-2 px-4 rounded-xl hover:bg-gray-100 cursor-pointer'
            disabled={userMessage.trim().length == 0}
            onClick={()=>HandleUserSubmitButton(userMessage)}
            > Send </button>
        </div>

    </div>
  )
}
