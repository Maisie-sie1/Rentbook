"use client"

import { useAuth } from "@/hooks/use-auth"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { 
  BookOpen, 
  Users, 
  Calendar, 
  Settings, 
  FileText, 
  Shield,
  Home,
  LogOut
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { usePathname } from "next/navigation"

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    const checkAdminAccess = async () => {
      // ถ้าไม่มี user ให้ redirect ไปหน้า login
      if (!user) {
        router.push('/login')
        return
      }

      try {
        // ตรวจสอบ role ของผู้ใช้
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()

        // ถ้าไม่มี profile หรือ role ไม่ใช่ admin ให้ redirect ไปหน้าหลัก
        if (error || !profile || profile.role !== 'admin') {
          console.log('User is not admin, redirecting to home')
          router.push('/')
          return
        }

        // ถ้าเป็น admin แล้ว ให้อยู่ที่หน้า admin ได้เลย
        console.log('User is admin, access granted')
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

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  const navigation = [
    { name: 'แดชบอร์ด', href: '/admin', icon: Home },
    { name: 'จัดการหนังสือ', href: '/admin/books', icon: BookOpen },
    { name: 'จัดการผู้ใช้', href: '/admin/users', icon: Users },
    { name: 'จัดการการเช่า', href: '/admin/rentals', icon: Calendar },
    { name: 'จัดการหมวดหมู่', href: '/admin/categories', icon: Settings },
    { name: 'รายงาน', href: '/admin/reports', icon: FileText },
  ]

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-white shadow-lg">
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="flex items-center gap-3 p-6 border-b border-gray-200">
            <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
              <Shield className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">จัดการระบบ</h1>
                             <p className="text-xs text-gray-500">BookRentHub</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-6 space-y-2">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link key={item.name} href={item.href}>
                  <div className={`
                    flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer
                    ${isActive 
                      ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-600' 
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }
                  `}>
                    <item.icon className="h-5 w-5" />
                    <span className="text-sm font-medium">{item.name}</span>
                  </div>
                </Link>
              )
            })}
          </nav>

          {/* User Info & Logout */}
          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                 <span className="text-white text-sm font-semibold">
                   {user?.user_metadata?.full_name?.charAt(0) || user?.email?.charAt(0) || ""}
                 </span>
              </div>
                                              <div className="flex-1">
                   <p className="text-sm font-medium text-gray-900">
                     {user?.user_metadata?.full_name || user?.email || ""}
                   </p>
                   <p className="text-xs text-gray-500">{user?.email}</p>
                 </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSignOut}
              className="w-full text-red-600 border-red-200 hover:bg-red-50"
            >
              <LogOut className="h-4 w-4 mr-2" />
              ออกจากระบบ
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
                             <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                 <Shield className="h-4 w-4 mr-1" />
                 {user?.user_metadata?.full_name || user?.email || ""}
               </Badge>
              <span className="text-sm text-gray-500">•</span>
              <span className="text-sm text-gray-600">
                {navigation.find(item => item.href === pathname)?.name || 'จัดการระบบ'}
              </span>
            </div>
            <Link href="/">
              <Button variant="ghost" size="sm">
                กลับหน้าหลัก
              </Button>
            </Link>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </div>
    </div>
  )
} 