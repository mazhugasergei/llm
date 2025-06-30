import { NextRequest } from "next/server"

export const POST = async (req: NextRequest) => {
  const body = await req.json()

  const response = await fetch("http://localhost:11434/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.MODEL ?? "llama3",
      messages: body.messages,
      stream: true,
    }),
  })

  if (!response.body) {
    return new Response("No body in Ollama response", { status: 500 })
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  const stream = new ReadableStream({
    async start(controller) {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split("\n").filter(Boolean)

        for (const line of lines) {
          try {
            const json = JSON.parse(line)
            if (json.message) {
              controller.enqueue(new TextEncoder().encode(JSON.stringify({ response: json.message.content }) + "\n"))
            }
          } catch {
            // ignore malformed chunks
          }
        }
      }

      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson",
    },
  })
}
