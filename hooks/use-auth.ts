"use client"

import { useEffect, useState } from "react"
import type { User } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  const checkUserExists = async (email: string) => {
    try {
      // Check if user exists in profiles table (simpler approach)
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, full_name')
        .eq('email', email)
        .single()

      if (profileError) {
        // If no profile found, user doesn't exist
        if (profileError.code === 'PGRST116') {
          return { exists: false, error: null }
        }
        return { exists: false, error: "เกิดข้อผิดพลาดในการตรวจสอบผู้ใช้" }
      }

      return { exists: !!profileData, data: profileData, error: null }
    } catch (error) {
      return { exists: false, error: "เกิดข้อผิดพลาดในการตรวจสอบผู้ใช้" }
    }
  }

  const signIn = async (email: string, password: string) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) {
        // Handle specific error messages
        let errorMessage = error.message
        if (error.message.includes("Invalid login credentials")) {
          errorMessage = "อีเมลหรือรหัสผ่านไม่ถูกต้อง"
        } else if (error.message.includes("Email not confirmed")) {
          errorMessage = "เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง"
        } else if (error.message.includes("User not found")) {
          errorMessage = "ไม่พบผู้ใช้นี้ในระบบ"
        }

        return { data, error: { ...error, message: errorMessage } }
      }

      return { data, error }
    } catch (error) {
      return { 
        data: null, 
        error: { 
          message: "เกิดข้อผิดพลาดในการเข้าสู่ระบบ กรุณาลองใหม่อีกครั้ง" 
        } 
      }
    }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
          // Disable email confirmation
          emailRedirectTo: undefined,
        },
      })

      if (error) {
        // Handle specific error messages
        let errorMessage = error.message
        if (error.message.includes("User already registered")) {
          errorMessage = "อีเมลนี้ถูกใช้งานแล้ว"
        } else if (error.message.includes("Password should be at least")) {
          errorMessage = "รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร"
        } else if (error.message.includes("Invalid email")) {
          errorMessage = "รูปแบบอีเมลไม่ถูกต้อง"
        } else if (error.message.includes("Unable to validate email")) {
          errorMessage = "ไม่สามารถตรวจสอบอีเมลได้ กรุณาตรวจสอบรูปแบบอีเมล"
        } else if (error.message.includes("Database error")) {
          errorMessage = "เกิดข้อผิดพลาดในการบันทึกข้อมูล กรุณาลองใหม่อีกครั้ง"
        } else if (error.message.includes("Failed to fetch")) {
          errorMessage = "ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต"
        }

        return { data, error: { ...error, message: errorMessage } }
      }

      // Wait a moment for the database trigger to create the profile
      if (data.user) {
        // Try to get the user profile to confirm it was created
        setTimeout(async () => {
          try {
            const { data: profileData, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', data.user!.id)
              .single()
            
            if (profileError || !profileData) {
              console.warn('Profile not created automatically, creating manually...')
              // If profile wasn't created by trigger, create it manually
              const { error: insertError } = await supabase
                .from('profiles')
                .insert({
                  id: data.user!.id,
                  email: data.user!.email,
                  full_name: fullName,
                  role: 'user',
                  status: 'active'
                })
              
              if (insertError) {
                console.error('Error creating profile manually:', insertError)
              } else {
                console.log('Profile created manually successfully')
              }
            } else {
              console.log('Profile created automatically by trigger')
            }
          } catch (profileError) {
            console.error('Error checking/creating profile:', profileError)
          }
        }, 2000) // เพิ่มเวลาเป็น 2 วินาที
      }

      return { data, error }
    } catch (error) {
      console.error('SignUp error:', error)
      return { 
        data: null, 
        error: { 
          message: "เกิดข้อผิดพลาดในการสมัครสมาชิก กรุณาลองใหม่อีกครั้ง" 
        } 
      }
    }
  }

  const signOut = async () => {
    try {
      const { error } = await supabase.auth.signOut()
      return { error }
    } catch (error) {
      return { 
        error: { 
          message: "เกิดข้อผิดพลาดในการออกจากระบบ" 
        } 
      }
    }
  }

  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      return { error }
    } catch (error) {
      return { 
        error: { 
          message: "เกิดข้อผิดพลาดในการรีเซ็ตรหัสผ่าน" 
        } 
      }
    }
  }

  const updatePassword = async (newPassword: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })
      return { error }
    } catch (error) {
      return { 
        error: { 
          message: "เกิดข้อผิดพลาดในการอัปเดตรหัสผ่าน" 
        } 
      }
    }
  }

  const getUserProfile = async (userId?: string) => {
    try {
      const id = userId || user?.id
      if (!id) return { data: null, error: { message: "ไม่พบข้อมูลผู้ใช้" } }

      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', id)
        .single()

      return { data, error }
    } catch (error) {
      return { 
        data: null, 
        error: { 
          message: "เกิดข้อผิดพลาดในการดึงข้อมูลผู้ใช้" 
        } 
      }
    }
  }

  const updateUserProfile = async (updates: {
    full_name?: string
    phone?: string
    address?: string
    avatar_url?: string
  }) => {
    try {
      if (!user?.id) {
        return { 
          data: null, 
          error: { message: "ไม่พบข้อมูลผู้ใช้" } 
        }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single()

      return { data, error }
    } catch (error) {
      return { 
        data: null, 
        error: { 
          message: "เกิดข้อผิดพลาดในการอัปเดตข้อมูลผู้ใช้" 
        } 
      }
    }
  }

  return {
    user,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword,
    getUserProfile,
    updateUserProfile,
    checkUserExists,
  }
}
