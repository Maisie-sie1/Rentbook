"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { User, Lock } from "lucide-react"

export default function SettingsPage() {
  const { user, updatePassword } = useAuth()
  const { toast } = useToast()
  const [profile, setProfile] = useState<any>(null)
  const [fullName, setFullName] = useState("")
  const [updating, setUpdating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [changingPassword, setChangingPassword] = useState(false)
  const [currentPassword, setCurrentPassword] = useState("")

  useEffect(() => {
    if (user) {
      fetchProfile()
    }
  }, [user])

  const fetchProfile = async () => {
    if (!user) return
    try {
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single()
      if (error) throw error
      setProfile(data)
      setFullName(data.full_name || "")
    } catch (error) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลผู้ใช้ได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateProfile = async () => {
    if (!user) return
    setUpdating(true)
    try {
      const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id)
      if (error) throw error
      toast({
        title: "อัปเดตข้อมูลสำเร็จ",
        description: "ชื่อ-นามสกุลของคุณได้รับการอัปเดตแล้ว",
      })
      fetchProfile()
    } catch (error) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถอัปเดตข้อมูลได้",
        variant: "destructive",
      })
    } finally {
      setUpdating(false)
    }
  }

  const handleChangePassword = async () => {
    if (!currentPassword) {
      toast({
        title: "กรุณากรอกรหัสผ่านเดิม",
        description: "ต้องกรอกรหัสผ่านเดิมก่อนเปลี่ยนรหัสผ่านใหม่",
        variant: "destructive",
      })
      return
    }
    if (!password || password !== confirmPassword) {
      toast({
        title: "รหัสผ่านไม่ตรงกัน",
        description: "กรุณากรอกรหัสผ่านให้ตรงกัน",
        variant: "destructive",
      })
      return
    }
    setChangingPassword(true)
    try {
      // ตรวจสอบรหัสผ่านเดิม
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      })
      if (signInError) {
        toast({
          title: "รหัสผ่านเดิมไม่ถูกต้อง",
          description: "กรุณาตรวจสอบรหัสผ่านเดิมของคุณ",
          variant: "destructive",
        })
        setChangingPassword(false)
        return
      }
      // เปลี่ยนรหัสผ่าน
      const { error } = await updatePassword(password)
      if (error) throw error
      toast({
        title: "เปลี่ยนรหัสผ่านสำเร็จ",
        description: "รหัสผ่านของคุณถูกเปลี่ยนแล้ว",
      })
      setPassword("")
      setConfirmPassword("")
      setCurrentPassword("")
    } catch (error) {
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเปลี่ยนรหัสผ่านได้",
        variant: "destructive",
      })
    } finally {
      setChangingPassword(false)
    }
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-4">กรุณาเข้าสู่ระบบ</h1>
        <p className="text-muted-foreground mb-6">เข้าสู่ระบบเพื่อจัดการข้อมูลของคุณ</p>
        <a href="/login">
          <Button>เข้าสู่ระบบ</Button>
        </a>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">ตั้งค่า</h1>
        <Card>
          <CardHeader>
            <div className="h-6 w-32 bg-muted rounded animate-pulse" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="h-10 bg-muted rounded animate-pulse" />
            <div className="h-10 bg-muted rounded animate-pulse" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">ตั้งค่า</h1>
        <p className="text-muted-foreground">แก้ไขข้อมูลส่วนตัวและเปลี่ยนรหัสผ่าน</p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>ข้อมูลส่วนตัว</CardTitle>
          <CardDescription>แก้ไขชื่อ-นามสกุลของคุณ</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">อีเมล</Label>
            <Input id="email" value={profile?.email || ""} disabled />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fullName">ชื่อ-นามสกุล</Label>
            <Input
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="กรอกชื่อ-นามสกุล"
            />
          </div>
          <Button onClick={handleUpdateProfile} disabled={updating} className="w-full">
            {updating ? "กำลังอัปเดต..." : "บันทึก"}
          </Button>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>เปลี่ยนรหัสผ่าน</CardTitle>
          <CardDescription>ตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="currentPassword">รหัสผ่านเดิม</Label>
            <Input
              id="currentPassword"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="กรอกรหัสผ่านเดิม"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">รหัสผ่านใหม่</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="กรอกรหัสผ่านใหม่"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">ยืนยันรหัสผ่านใหม่</Label>
            <Input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="ยืนยันรหัสผ่านใหม่"
            />
          </div>
          <Button onClick={handleChangePassword} disabled={changingPassword} className="w-full">
            {changingPassword ? "กำลังเปลี่ยนรหัสผ่าน..." : "เปลี่ยนรหัสผ่าน"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}