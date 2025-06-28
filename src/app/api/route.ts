import { NextRequest } from "next/server"

export const POST = async (req: NextRequest) => {
  const body = await req.json()

  const response = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.MODEL ?? "codellama",
      prompt: body.prompt,
      system: "Response in markdown format. Avoiding starting with a heading.",
    }),
  })

  const reader = response.body?.getReader()
  const decoder = new TextDecoder()

  const stream = new ReadableStream({
    async start(controller) {
      if (!reader) {
        controller.close()
        return
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split("\n").filter(Boolean)

        for (const line of lines) {
          try {
            const json = JSON.parse(line)
            if (json.response) {
              controller.enqueue(new TextEncoder().encode(JSON.stringify({ response: json.response }) + "\n"))
            }
          } catch {
            // ignore
          }
        }
      }

      controller.close()
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "application/json",
      "Transfer-Encoding": "chunked",
    },
  })
}
