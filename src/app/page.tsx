"use client"

import { Markdown } from "@/components/markdown"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { Message } from "@/lib/types"
import { cn } from "@/utils"
import React, { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"

type FormData = {
  prompt: string
}

export default function Page() {
  const { register, handleSubmit, reset: resetForm } = useForm<FormData>()
  const abortControllerRef = useRef<AbortController | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const onSubmit = async ({ prompt = "" }: FormData) => {
    if (isLoading || !prompt.length) {
      abortControllerRef.current?.abort()
      return
    }

    setIsLoading(true)
    const userMessage: Message = { role: "user", message: prompt }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    resetForm()

    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      const res = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      })

      setMessages((prev) => [...prev, { role: "bot", message: "" }])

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
    } catch (error: any) {
      if (error.name === "AbortError") {
        // ignore abort errors
      } else {
        console.error(error)
        setMessages((prev) => [...prev, { role: "bot", message: error.message, variant: "destructive" }])
      }
    } finally {
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }

  return (
    <main className="grid grid-rows-[1fr_auto]">
      <Chat className="py-4">
        {!messages.length && <ChatPlaceholder />}

        {messages.map((msg, i) => (
          <Message
            key={i}
            variant={msg.variant ?? (msg.role === "bot" ? "secondary" : "default")}
            className={cn(
              msg.role === "user" && "self-end text-right md:ml-6",
              msg.role === "bot" && "self-start text-left md:mr-6"
            )}
          >
            <Markdown>{msg.message}</Markdown>
          </Message>
        ))}

        {isLoading && messages[messages.length - 1].role === "user" && <LoaderInline />}
      </Chat>

      <form onSubmit={handleSubmit(onSubmit)} className="bg-background sticky bottom-0 z-50 py-2">
        <div className="relative isolate flex justify-end">
          <Input
            {...register("prompt", { required: !isLoading })}
            placeholder="Type a message"
            autoComplete="off"
            className="absolute inset-0 -z-1 h-full w-full pr-19 pl-4"
          />
          <Button type="submit" size="sm" className="m-2 rounded-full">
            {isLoading ? <div className="bg-background size-3" /> : "Send"}
          </Button>
        </div>
      </form>
    </main>
  )
}

const LoaderInline = ({ children, className, ...props }: React.ComponentProps<"span">) => (
  <span
    className={cn("bg-muted-foreground inline-block size-3 animate-pulse rounded-full align-middle", className)}
    {...props}
  >
    {children}
  </span>
)

const ChatPlaceholder = () => (
  <div className="flex flex-1 items-center justify-center">
    <span className="text-muted-foreground text-center text-xl font-medium">Hello</span>
  </div>
)

const Chat = ({ children, className, ...props }: React.ComponentProps<"div">) => (
  <div className={cn("flex flex-col gap-2 overflow-y-auto", className)} {...props}>
    {children}
  </div>
)

const Message = ({
  children,
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & { variant?: "default" | "destructive" | "secondary" }) => (
  <div
    className={cn(
      "bg-background rounded-md border px-4 py-3 text-sm",
      variant === "default" && "bg-background",
      variant === "secondary" && "bg-secondary",
      variant === "destructive" && "bg-background border-destructive text-destructive",
      className
    )}
    {...props}
  >
    {children}
  </div>
)
