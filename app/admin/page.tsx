"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/hooks/use-auth"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  BookOpen, 
  Users, 
  Calendar, 
  TrendingUp, 
  Settings, 
  FileText, 
  Shield,
  ArrowRight
} from "lucide-react"
import Link from "next/link"
import { supabase } from "@/lib/supabase"

interface DashboardStats {
  totalBooks: number
  totalUsers: number
  totalRentals: number
  activeRentals: number
  overdueRentals: number
  totalCategories: number
}

interface RecentRental {
  id: string
  created_at: string
  return_date: string
  status: string
  books: {
    title: string
    author: string
  } | null
  profiles: {
    full_name: string
    email: string
  } | null
}

export default function AdminDashboard() {
  const { user } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    totalBooks: 0,
    totalUsers: 0,
    totalRentals: 0,
    activeRentals: 0,
    overdueRentals: 0,
    totalCategories: 0
  })
  const [recentRentals, setRecentRentals] = useState<RecentRental[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check if user is admin
    const checkAdminAccess = async () => {
      if (!user) {
        router.push('/login')
        return
      }

      try {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

        if (error || !profile || profile.role !== 'admin') {
          console.log('User is not admin, redirecting to home')
          router.push('/')
          return
        }

        // ถ้าเป็น admin แล้ว ให้ดึงข้อมูล dashboard
        console.log('User is admin, fetching dashboard data')
        fetchDashboardData()
      } catch (error) {
        console.error('Error checking admin access:', error)
        router.push('/')
      }
    }

    // เรียกใช้ฟังก์ชันตรวจสอบเมื่อ user เปลี่ยน
    if (user) {
      checkAdminAccess()
    }
  }, [user, router])

  const fetchDashboardData = async () => {
    try {
      // Fetch stats
      const [
        { count: totalBooks },
        { count: totalUsers },
        { count: totalRentals },
        { count: activeRentals },
        { count: overdueRentals },
        { count: totalCategories }
      ] = await Promise.all([
        supabase.from('books').select('*', { count: 'exact', head: true }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('rentals').select('*', { count: 'exact', head: true }),
        supabase.from('rentals').select('*', { count: 'exact', head: true }).eq('status', 'active'),
        supabase.from('rentals').select('*', { count: 'exact', head: true }).eq('status', 'overdue'),
        supabase.from('categories').select('*', { count: 'exact', head: true })
      ])

      // Fetch recent rentals
      const { data: rentalsData } = await supabase
        .from('rentals')
        .select(`
          id,
          created_at,
          return_date,
          status,
          books (title, author),
          profiles (full_name, email)
        `)
        .order('created_at', { ascending: false })
        .limit(5)

      setStats({
        totalBooks: totalBooks || 0,
        totalUsers: totalUsers || 0,
        totalRentals: totalRentals || 0,
        activeRentals: activeRentals || 0,
        overdueRentals: overdueRentals || 0,
        totalCategories: totalCategories || 0
      })

      // Transform the data to match the interface
      const transformedRentals = (rentalsData || []).map((rental: any) => ({
        id: rental.id,
        created_at: rental.created_at,
        return_date: rental.return_date,
        status: rental.status,
        books: rental.books ? {
          title: rental.books.title,
          author: rental.books.author
        } : null,
        profiles: rental.profiles ? {
          full_name: rental.profiles.full_name,
          email: rental.profiles.email
        } : null
      }))

      setRecentRentals(transformedRentals)
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">กำลังตรวจสอบสิทธิ์และโหลดข้อมูล...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">แดชบอร์ด</h1>
          <p className="text-gray-600 mt-2">ภาพรวมของระบบ BookRentHub</p>
          <div className="mt-2">
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              <Shield className="h-4 w-4 mr-1" />
              เข้าสู่ระบบแล้ว - สิทธิ์ผู้ดูแลระบบ
            </Badge>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">หนังสือทั้งหมด</CardTitle>
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpen className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-blue-600">{stats.totalBooks.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">เล่มในระบบ</p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">ผู้ใช้ทั้งหมด</CardTitle>
            <div className="p-2 bg-green-100 rounded-lg">
              <Users className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.totalUsers.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">คนในระบบ</p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">การเช่าทั้งหมด</CardTitle>
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="h-4 w-4 text-purple-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-purple-600">{stats.totalRentals.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">ครั้งที่เช่า</p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">การเช่าที่กำลังดำเนินการ</CardTitle>
            <div className="p-2 bg-orange-100 rounded-lg">
              <TrendingUp className="h-4 w-4 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{stats.activeRentals.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">การเช่าที่ยังไม่คืน</p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">การเช่าที่เกินกำหนด</CardTitle>
            <div className="p-2 bg-red-100 rounded-lg">
              <FileText className="h-4 w-4 text-red-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">{stats.overdueRentals.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">การเช่าที่เกินกำหนด</p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">หมวดหมู่</CardTitle>
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Settings className="h-4 w-4 text-indigo-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-indigo-600">{stats.totalCategories.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">หมวดหมู่ทั้งหมด</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin/books">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700">จัดการหนังสือ</CardTitle>
              <BookOpen className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">เพิ่ม แก้ไข ลบหนังสือ</span>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/users">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700">จัดการผู้ใช้</CardTitle>
              <Users className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">ดูข้อมูลผู้ใช้ทั้งหมด</span>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/rentals">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700">จัดการการเช่า</CardTitle>
              <Calendar className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">ดูประวัติการเช่าทั้งหมด</span>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/categories">
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105 cursor-pointer">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-semibold text-gray-700">จัดการหมวดหมู่</CardTitle>
              <Settings className="h-4 w-4 text-indigo-600" />
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">เพิ่ม แก้ไข หมวดหมู่</span>
                <ArrowRight className="h-4 w-4 text-gray-400" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Recent Rentals */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            การเช่าล่าสุด
          </CardTitle>
          <CardDescription>การเช่าหนังสือ 5 รายการล่าสุด</CardDescription>
        </CardHeader>
        <CardContent>
          {recentRentals.length === 0 ? (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">ยังไม่มีการเช่าหนังสือ</p>
            </div>
          ) : (
            <div className="space-y-4">
              {recentRentals.map((rental) => (
                <div key={rental.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <p className="font-medium text-gray-900">
                          {rental.books?.title || 'ไม่พบชื่อหนังสือ'}
                        </p>
                        <p className="text-sm text-gray-600">
                          โดย {rental.profiles?.full_name || rental.profiles?.email || 'ไม่พบชื่อผู้ใช้'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">
                          {new Date(rental.created_at).toLocaleDateString('th-TH')}
                        </p>
                        <Badge 
                          variant={rental.status === 'active' ? 'default' : 'secondary'}
                          className={`mt-1 ${
                            rental.status === 'active' 
                              ? 'bg-green-100 text-green-700 border-green-200' 
                              : 'bg-gray-100 text-gray-700 border-gray-200'
                          }`}
                        >
                          {rental.status === 'active' ? 'กำลังเช่า' : 'คืนแล้ว'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="mt-6">
            <Link href="/admin/rentals">
              <Button variant="outline" className="w-full">
                ดูการเช่าทั้งหมด
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
} 