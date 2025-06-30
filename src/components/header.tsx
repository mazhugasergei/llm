import { ThemeToggle } from "./theme-toggle"

export const Header = () => {
  return (
    <header className="bg-background sticky top-0 z-50 flex items-center justify-between py-4">
      <Logo />
      <ThemeToggle />
    </header>
  )
}

const Logo = () => {
  return <h1 className="text-lg font-bold">Ollama Chat</h1>
}
