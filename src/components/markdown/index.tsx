import ReactMarkdown from "react-markdown"
import styles from "./markdown.module.css"

export const Markdown = ({ children }: React.ComponentProps<typeof ReactMarkdown>) => (
  <div className={styles.markdown}>
    <ReactMarkdown>{children}</ReactMarkdown>
  </div>
)
