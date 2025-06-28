import { cn } from "@/utils"
import ReactMarkdown from "react-markdown"
import styles from "./markdown.module.css"

export const Markdown = ({ children, className, ...props }: React.ComponentProps<"div"> & { children: string }) => (
  <div className={cn(styles.markdown, className)} {...props}>
    <ReactMarkdown>{children}</ReactMarkdown>
  </div>
)
