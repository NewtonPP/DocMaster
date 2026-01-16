import React from 'react'
import { FileUploadComponent } from '../components/FileUploadComponent'
import { ChatComponent } from '../components/ChatComponent'

export const ChatPage = () => {
  return (
    <div className='h-screen w-screen flex'>
        <div className='w-[30%] bg-gray-300 border-r-2 flex items-center justify-center'>
            <FileUploadComponent/>
        </div>

        <div className='w-[70%]'>
            <ChatComponent/>
        </div>
    </div>
  )
}
