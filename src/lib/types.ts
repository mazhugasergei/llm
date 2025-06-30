export type Message = {
  role: "user" | "bot"
  content: string
  variant?: "default" | "destructive"
}

export type ChatFormData = {
  prompt: string
}
