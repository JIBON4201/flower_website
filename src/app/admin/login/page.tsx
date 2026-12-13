"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase/client"
import LoginForm from "@/components/admin/login-form"

export default function LoginPage() {
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        router.push("/admin/dashboard")
      }
    }
    void checkAuth()
  }, [])

  return <LoginForm />
}
