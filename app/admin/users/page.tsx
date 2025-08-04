"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Users, Search, Mail, Calendar } from "lucide-react"
import { format } from "date-fns"
import { th } from "date-fns/locale"

interface UserProfile {
  id: string
  email: string
  role: string
  full_name: string
  created_at: string
  rental_count?: number
  active_rentals?: number
}

export default function AdminUsersPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    checkAdminAccess()
    fetchUsers()
  }, [user])

  const checkAdminAccess = async () => {
    if (!user) return

    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (profile?.role !== "admin") {
      toast({
        title: "ไม่มีสิทธิ์เข้าถึง",
        description: "คุณไม่มีสิทธิ์เข้าถึงหน้านี้",
        variant: "destructive",
      })
      return
    }
  }

  const fetchUsers = async () => {
    try {
      // Fetch users with rental statistics
      const { data: profiles, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })

      if (error) throw error

      // Fetch rental counts for each user
      const usersWithStats = await Promise.all(
        (profiles || []).map(async (profile) => {
          const [totalRentals, activeRentals] = await Promise.all([
            supabase.from("rentals").select("*", { count: "exact", head: true }).eq("user_id", profile.id),
            supabase
              .from("rentals")
              .select("*", { count: "exact", head: true })
              .eq("user_id", profile.id)
              .eq("returned", false),
          ])

          return {
            ...profile,
            rental_count: totalRentals.count || 0,
            active_rentals: activeRentals.count || 0,
          }
        }),
      )

      setUsers(usersWithStats)
    } catch (error) {
      console.error("Error fetching users:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลผู้ใช้ได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRoleChange = async (userId: string, newRole: string) => {
    if (userId === user?.id && newRole !== "admin") {
      toast({
        title: "ไม่สามารถดำเนินการได้",
        description: "คุณไม่สามารถเปลี่ยนสิทธิ์ของตัวเองได้",
        variant: "destructive",
      })
      return
    }

    setUpdating(userId)
    try {
      const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", userId)

      if (error) throw error

      toast({
        title: "อัปเดตสิทธิ์สำเร็จ",
        description: "สิทธิ์ผู้ใช้ได้รับการอัปเดตแล้ว",
      })

      fetchUsers()
    } catch (error) {
      console.error("Error updating role:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถอัปเดตสิทธิ์ได้",
        variant: "destructive",
      })
    } finally {
      setUpdating(null)
    }
  }

  const filteredUsers = users.filter((userProfile) => {
    const matchesSearch =
      userProfile.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      userProfile.email.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesRole = roleFilter === "all" || userProfile.role === roleFilter

    return matchesSearch && matchesRole
  })

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">จัดการผู้ใช้</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-6 w-3/4 bg-muted rounded animate-pulse" />
                <div className="h-4 w-1/2 bg-muted rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="h-4 w-full bg-muted rounded animate-pulse" />
                  <div className="h-4 w-3/4 bg-muted rounded animate-pulse" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">จัดการผู้ใช้</h1>
        <p className="text-muted-foreground">ดูและจัดการผู้ใช้งานในระบบ</p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาผู้ใช้..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="สิทธิ์" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ทั้งหมด</SelectItem>
            <SelectItem value="user">ผู้ใช้งานทั่วไป</SelectItem>
            <SelectItem value="admin">ผู้ดูแลระบบ</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        พบ {filteredUsers.length} คนจากทั้งหมด {users.length} คน
      </div>

      {/* Users Grid */}
      {filteredUsers.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">ไม่พบผู้ใช้</h2>
            <p className="text-muted-foreground">ลองเปลี่ยนคำค้นหาหรือตัวกรอง</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((userProfile) => (
            <Card key={userProfile.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="truncate">{userProfile.full_name || "ไม่ระบุชื่อ"}</span>
                  <Badge variant={userProfile.role === "admin" ? "default" : "secondary"}>
                    {userProfile.role === "admin" ? "ผู้ดูแลระบบ" : "ผู้ใช้งาน"}
                  </Badge>
                </CardTitle>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <span className="truncate">{userProfile.email}</span>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span>สมัคร: {format(new Date(userProfile.created_at), "dd MMM yyyy", { locale: th })}</span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-lg font-bold text-blue-600">{userProfile.rental_count}</div>
                    <div className="text-xs text-muted-foreground">เช่าทั้งหมด</div>
                  </div>
                  <div>
                    <div className="text-lg font-bold text-orange-600">{userProfile.active_rentals}</div>
                    <div className="text-xs text-muted-foreground">กำลังเช่า</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">เปลี่ยนสิทธิ์:</label>
                  <Select
                    value={userProfile.role}
                    onValueChange={(value) => handleRoleChange(userProfile.id, value)}
                    disabled={updating === userProfile.id}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user">ผู้ใช้งานทั่วไป</SelectItem>
                      <SelectItem value="admin">ผู้ดูแลระบบ</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
