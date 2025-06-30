"use client"

import { Markdown } from "@/components/markdown"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ChatFormData, Message } from "@/lib/types"
import { cn } from "@/utils"
import React, { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"

export function Chat() {
  const { register, handleSubmit, reset: resetForm } = useForm<ChatFormData>()
  const abortControllerRef = useRef<AbortController | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])

  useEffect(() => {
    return () => {
      // abort any pending requests on unmount
      abortControllerRef.current?.abort()
    }
  }, [])

  const onSubmit = async ({ prompt = "" }: ChatFormData) => {
    setIsLoading(true)

    const _prompt = prompt.trim()
    if (!_prompt.length) return

    // handle user message on client side
    const userMessage: Message = { role: "user", content: _prompt }
    const updatedMessages = [...messages, userMessage]
    setMessages(updatedMessages)
    resetForm()

    // create an abort controller
    const controller = new AbortController()
    abortControllerRef.current = controller

    try {
      const response = await fetch("/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
        signal: controller.signal,
      })

      // handle error on client side
      if (!response.ok || !response.body) {
        throw new Error("Ollama API error")
      }

      // create an empty bot message on client side
      setMessages((prev) => [...prev, { role: "bot", content: "" }])

      // scroll to bottom when messages change
      bottomRef.current?.scrollIntoView({ behavior: "smooth" })

      const reader = response.body.getReader()
      const decoder = new TextDecoder("utf-8")
      let buffer = ""
      let message = ""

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
              res[res.length - 1] = { role: "bot", content: message }
              return res
            })
          } catch {
            // ignore malformed chunks
          }
        }
      }
    } catch (error: any) {
      if (error.name === "AbortError") return
      console.error(error)
      setMessages((prev) => [...prev, { role: "bot", content: error.message, variant: "destructive" }])
    } finally {
      setIsLoading(false)
      abortControllerRef.current = null
    }
  }

  return (
    <div className="grid grid-rows-[1fr_auto]">
      <div className="flex flex-col gap-2 overflow-y-auto py-4">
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
            <Markdown>{msg.content}</Markdown>
          </Message>
        ))}

        {isLoading && messages[messages.length - 1].role === "user" && <LoaderInline />}
      </div>

      <form
        onSubmit={isLoading ? undefined : handleSubmit(onSubmit)}
        className="bg-background sticky bottom-0 z-50 py-2"
      >
        <div className="relative isolate flex justify-end">
          <Input
            {...register("prompt", { required: !isLoading })}
            placeholder="Ask anything"
            autoComplete="off"
            className="absolute inset-0 -z-1 h-full w-full rounded-full border-none pr-19 pl-4"
          />
          <div className="p-2">
            {!isLoading && (
              <Button type="submit" size="sm" className="rounded-full">
                Send
              </Button>
            )}
            {isLoading && (
              <Button size="icon" onClick={() => abortControllerRef.current?.abort()} className="size-8 rounded-full">
                <div className="bg-background size-2.5 rounded-[.15rem]" />
              </Button>
            )}
          </div>
        </div>
      </form>

      <div ref={bottomRef} />
    </div>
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
