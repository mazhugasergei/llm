"use client"

import { Markdown } from "@/components/markdown"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Message } from "@/lib/types"
import { cn } from "@/utils"
import React, { useState } from "react"
import { useForm } from "react-hook-form"

type FormData = {
  prompt: string
}

export default function Page() {
  const { register, handleSubmit, reset: resetForm } = useForm<FormData>()
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])

  const onSubmit = async ({ prompt }: FormData) => {
    setIsLoading(true)
    const userMessage: Message = { role: "user", message: prompt }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    resetForm()

    setMessages((prev) => [...prev, { role: "bot", message: "" }])

    const res = await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    })

    const reader = res.body?.getReader()
    const decoder = new TextDecoder("utf-8")
    let buffer = ""
    let message = ""

    if (!reader) {
      setIsLoading(false)
      return
    }

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })

      const lines = buffer.split("\n")
      buffer = lines.pop() || ""

      for (const line of lines) {
        try {
          const json = JSON.parse(line)
          message += json.response
          setMessages((prev) => {
            const res = [...prev]
            res[res.length - 1] = { role: "bot", message }
            return res
          })
        } catch {
          // ignore malformed chunks
        }
      }
    }

    setIsLoading(false)
  }

  return (
    <main className="mx-auto grid h-screen max-w-2xl grid-rows-[1fr_auto] px-4">
      <Chat className={cn("py-4", !messages.length && "flex items-center justify-center")}>
        {!messages.length && <ChatPlaceholder />}

        {messages.map((msg, i) => (
          <Message
            key={i}
            className={cn(
              msg.role === "user" && "self-end text-right md:ml-6",
              msg.role === "bot" && "bg-secondary self-start text-left md:mr-6"
            )}
          >
            <Markdown>{msg.message}</Markdown>
            {isLoading && msg.role === "bot" && i === messages.length - 1 && (
              <LoaderInline
                className={cn(messages[messages.length - 1].message.length === 0 ? "animate-pulse" : "hidden")}
              />
            )}
          </Message>
        ))}
      </Chat>

      <form onSubmit={handleSubmit(onSubmit)} className="flex space-x-2 py-2">
        <Input {...register("prompt", { required: true })} placeholder="Type a message" autoComplete="off" />
        <Button type="submit">Send</Button>
      </form>
    </main>
  )
}

const LoaderInline = ({ children, className, ...props }: React.ComponentProps<"span">) => (
  <span className={cn("bg-muted-foreground inline-block size-3 rounded-full align-middle", className)} {...props}>
    {children}
  </span>
)

const ChatPlaceholder = () => <span className="text-muted-foreground text-center text-xl font-medium">Hello</span>

const Chat = ({ children, className, ...props }: React.ComponentProps<"div">) => (
  <div className={cn("flex flex-col gap-2 overflow-y-auto", className)} {...props}>
    {children}
  </div>
)

const Message = ({ children, className, ...props }: React.ComponentProps<"div">) => (
  <div className={cn("bg-background rounded-md border px-4 py-3 text-sm", className)} {...props}>
    {children}
  </div>
)
