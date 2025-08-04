"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { User, Mail, Calendar, BookOpen } from "lucide-react"
import Link from "next/link"

interface Profile {
  id: string
  email: string
  role: string
  full_name: string
  created_at: string
}

interface Stats {
  totalRentals: number
  activeRentals: number
  returnedBooks: number
}

export default function ProfilePage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [stats, setStats] = useState<Stats>({ totalRentals: 0, activeRentals: 0, returnedBooks: 0 })
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [fullName, setFullName] = useState("")

  useEffect(() => {
    if (user) {
      fetchProfile()
      fetchStats()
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
      console.error("Error fetching profile:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลโปรไฟล์ได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    if (!user) return

    try {
      const { count: totalRentals } = await supabase
        .from("rentals")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)

      const { count: activeRentals } = await supabase
        .from("rentals")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("returned", false)

      const { count: returnedBooks } = await supabase
        .from("rentals")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("returned", true)

      setStats({
        totalRentals: totalRentals || 0,
        activeRentals: activeRentals || 0,
        returnedBooks: returnedBooks || 0,
      })
    } catch (error) {
      console.error("Error fetching stats:", error)
    }
  }

  const handleUpdateProfile = async () => {
    if (!user || !profile) return

    setUpdating(true)
    try {
      const { error } = await supabase.from("profiles").update({ full_name: fullName }).eq("id", user.id)

      if (error) throw error

      toast({
        title: "อัปเดตโปรไฟล์สำเร็จ",
        description: "ข้อมูลโปรไฟล์ของคุณได้รับการอัปเดตแล้ว",
      })

      fetchProfile()
    } catch (error) {
      console.error("Error updating profile:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถอัปเดตโปรไฟล์ได้",
        variant: "destructive",
      })
    } finally {
      setUpdating(false)
    }
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <User className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-4">กรุณาเข้าสู่ระบบ</h1>
        <p className="text-muted-foreground mb-6">เข้าสู่ระบบเพื่อดูและจัดการโปรไฟล์ของคุณ</p>
        <Link href="/login">
          <Button>เข้าสู่ระบบ</Button>
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">โปรไฟล์</h1>
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="h-6 w-32 bg-muted rounded animate-pulse" />
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="h-10 bg-muted rounded animate-pulse" />
              <div className="h-10 bg-muted rounded animate-pulse" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="h-6 w-32 bg-muted rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="text-center">
                    <div className="h-8 w-16 bg-muted rounded animate-pulse mx-auto mb-2" />
                    <div className="h-4 w-20 bg-muted rounded animate-pulse mx-auto" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">โปรไฟล์</h1>
        <p className="text-muted-foreground">จัดการข้อมูลส่วนตัวและดูสถิติการใช้งาน</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              ข้อมูลส่วนตัว
            </CardTitle>
            <CardDescription>จัดการข้อมูลบัญชีของคุณ</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">อีเมล</Label>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <Input id="email" value={profile?.email || ""} disabled />
              </div>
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
            <div className="space-y-2">
              <Label>สิทธิ์การใช้งาน</Label>
              <div>
                <Badge variant={profile?.role === "admin" ? "default" : "secondary"}>
                  {profile?.role === "admin" ? "" : "ผู้ใช้งานทั่วไป"}
                </Badge>
              </div>
            </div>
            <div className="space-y-2">
              <Label>วันที่สมัครสมาชิก</Label>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                {profile?.created_at ? new Date(profile.created_at).toLocaleDateString("th-TH") : "-"}
              </div>
            </div>
            <Button onClick={handleUpdateProfile} disabled={updating} className="w-full">
              {updating ? "กำลังอัปเดต..." : "อัปเดตโปรไฟล์"}
            </Button>
          </CardContent>
        </Card>

        {/* Statistics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              สถิติการใช้งาน
            </CardTitle>
            <CardDescription>ข้อมูลการเช่าหนังสือของคุณ</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-blue-600">{stats.totalRentals}</div>
                <div className="text-sm text-muted-foreground">เช่าทั้งหมด</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-orange-600">{stats.activeRentals}</div>
                <div className="text-sm text-muted-foreground">กำลังเช่า</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">{stats.returnedBooks}</div>
                <div className="text-sm text-muted-foreground">คืนแล้ว</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>การดำเนินการด่วน</CardTitle>
          <CardDescription>ลิงก์ไปยังหน้าต่างๆ ที่เกี่ยวข้อง</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Link href="/my-rentals">
              <Button variant="outline">ดูการเช่าของฉัน</Button>
            </Link>
            <Link href="/books">
              <Button variant="outline">เลือกหนังสือ</Button>
            </Link>
            {profile?.role === "admin" && (
              <Link href="/admin/books">
                <Button variant="outline">จัดการระบบ</Button>
              </Link>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
