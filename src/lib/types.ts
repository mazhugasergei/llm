export type Message = {
  role: "user" | "bot"
  message: string
  variant?: "default" | "destructive"
}
