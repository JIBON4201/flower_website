import { notFound } from "next/navigation"

export default function NotFound() {
  notFound()
}

export const metadata = {
  title: "Not Found",
  robots: "noindex",
}

