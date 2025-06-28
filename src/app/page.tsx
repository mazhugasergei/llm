"use client"

import type { Message } from "@/lib/types"
import { useState } from "react"

export default function Page() {
  const [input, setInput] = useState("")
  const [messages, setMessages] = useState<Message[]>([])

  const handleSend = async () => {
    const userMessage: Message = { role: "user", content: input }
    const updatedMessages = [...messages, userMessage]

    setMessages(updatedMessages)
    setInput("")

    const res = await fetch("/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: input }),
    })

    const reader = res.body?.getReader()
    const decoder = new TextDecoder("utf-8")
    let buffer = ""
    let botResponse = ""

    // Start bot message with empty content
    setMessages((prev) => [...prev, { role: "bot", content: "" }])

    if (!reader) return
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split("\n")
      buffer = lines.pop() || ""

      for (const line of lines) {
        try {
          const json = JSON.parse(line)
          botResponse += json.response
          setMessages((prev) => {
            const newMessages = [...prev]
            newMessages[newMessages.length - 1] = {
              role: "bot",
              content: botResponse,
            }
            return newMessages
          })
        } catch {
          // ignore malformed chunks
        }
      }
    }
  }

  return (
    <div className="p-4 max-w-xl mx-auto space-y-4">
      <div className="space-y-2">
        {messages.map((msg, i) => (
          <div
            key={i}
            className={`p-2 rounded ${msg.role === "user" ? "bg-blue-100 text-right" : "bg-gray-100 text-left"}`}
          >
            <span>{msg.content}</span>
          </div>
        ))}
      </div>
      <div className="flex space-x-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          className="flex-1 border p-2 rounded"
          placeholder="Type a message"
        />
        <button onClick={handleSend} className="bg-blue-500 text-white px-4 py-2 rounded">
          Send
        </button>
      </div>
    </div>
  )
}
