"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Search, RotateCcw, User } from "lucide-react"
import { format } from "date-fns"
import { th } from "date-fns/locale"
import Image from "next/image"

interface Rental {
  id: string
  rent_date: string
  return_date: string
  returned: boolean
  created_at: string
  profiles: {
    full_name: string
    email: string
  }
  books: {
    id: string
    title: string
    author: string
    image_url: string
  }
}

export default function AdminRentalsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [rentals, setRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [returning, setReturning] = useState<string | null>(null)

  useEffect(() => {
    checkAdminAccess()
    fetchRentals()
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

  const fetchRentals = async () => {
    try {
      const { data, error } = await supabase
        .from("rentals")
        .select(`
          *,
          profiles (
            full_name,
            email
          ),
          books (
            id,
            title,
            author,
            image_url
          )
        `)
        .order("created_at", { ascending: false })

      if (error) throw error
      setRentals(data || [])
    } catch (error) {
      console.error("Error fetching rentals:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลการเช่าได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleReturn = async (rentalId: string, bookId: string) => {
    setReturning(rentalId)
    try {
      // Update rental status
      const { error: rentalError } = await supabase.from("rentals").update({ returned: true }).eq("id", rentalId)

      if (rentalError) throw rentalError

      // Update book availability
      const { error: bookError } = await supabase.from("books").update({ available: true }).eq("id", bookId)

      if (bookError) throw bookError

      toast({
        title: "คืนหนังสือสำเร็จ",
        description: "หนังสือได้รับการคืนและพร้อมให้เช่าใหม่",
      })

      fetchRentals()
    } catch (error) {
      console.error("Error returning book:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถคืนหนังสือได้",
        variant: "destructive",
      })
    } finally {
      setReturning(null)
    }
  }

  const filteredRentals = rentals.filter((rental) => {
    const matchesSearch =
      rental.books.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rental.books.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rental.profiles.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rental.profiles.email.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && !rental.returned) ||
      (statusFilter === "returned" && rental.returned)

    return matchesSearch && matchesStatus
  })

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">จัดการการเช่า</h1>
        <div className="grid gap-4">
          {[...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="w-16 h-20 bg-muted rounded animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-6 w-3/4 bg-muted rounded animate-pulse" />
                    <div className="h-4 w-1/2 bg-muted rounded animate-pulse" />
                    <div className="h-4 w-1/4 bg-muted rounded animate-pulse" />
                  </div>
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
        <h1 className="text-3xl font-bold tracking-tight">จัดการการเช่า</h1>
        <p className="text-muted-foreground">ดูและจัดการการเช่าหนังสือทั้งหมดในระบบ</p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาหนังสือ, ผู้เช่า..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="สถานะ" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">ทั้งหมด</SelectItem>
            <SelectItem value="active">กำลังเช่า</SelectItem>
            <SelectItem value="returned">คืนแล้ว</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        พบ {filteredRentals.length} รายการจากทั้งหมด {rentals.length} รายการ
      </div>

      {/* Rentals List */}
      {filteredRentals.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">ไม่พบรายการเช่า</h2>
            <p className="text-muted-foreground">ลองเปลี่ยนคำค้นหาหรือตัวกรอง</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredRentals.map((rental) => (
            <Card key={rental.id}>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <div className="w-16 h-20 relative rounded overflow-hidden flex-shrink-0">
                    <Image
                      src={rental.books.image_url || "/placeholder.svg?height=80&width=64&query=book cover"}
                      alt={rental.books.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-semibold text-lg truncate">{rental.books.title}</h3>
                        <p className="text-muted-foreground">โดย {rental.books.author}</p>
                      </div>
                      <Badge variant={rental.returned ? "secondary" : "default"}>
                        {rental.returned ? "คืนแล้ว" : "กำลังเช่า"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                      <User className="h-4 w-4" />
                      <span>{rental.profiles.full_name || rental.profiles.email}</span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        <span>เช่า: {format(new Date(rental.rent_date), "dd MMM yyyy", { locale: th })}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <RotateCcw className="h-4 w-4" />
                        <span>คืน: {format(new Date(rental.return_date), "dd MMM yyyy", { locale: th })}</span>
                      </div>
                    </div>
                    {!rental.returned && (
                      <Button
                        size="sm"
                        onClick={() => handleReturn(rental.id, rental.books.id)}
                        disabled={returning === rental.id}
                      >
                        {returning === rental.id ? "กำลังคืน..." : "คืนหนังสือ"}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
