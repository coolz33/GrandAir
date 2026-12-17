import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "@fontsource/bagel-fat-one/latin-400.css"
import "@fontsource/atkinson-hyperlegible/latin-400.css"
import "@fontsource/atkinson-hyperlegible/latin-700.css"
import "../index.css"
import { AdminApp } from "./AdminApp"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AdminApp />
  </StrictMode>,
)
