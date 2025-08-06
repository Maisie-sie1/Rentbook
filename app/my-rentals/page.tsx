"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Calendar, BookOpen, RotateCcw } from "lucide-react"
import { format } from "date-fns"
import { th } from "date-fns/locale"
import Image from "next/image"
import Link from "next/link"

interface Rental {
  id: string
  rent_date: string
  due_date: string
  return_date: string | null
  status: string // 'borrowed', 'returned', 'overdue'
  created_at: string
  books: {
    id: string
    title: string
    author: string
    image_url: string
  }
}

export default function MyRentalsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [rentals, setRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [returning, setReturning] = useState<string | null>(null)

  useEffect(() => {
    if (user) {
      fetchRentals()
    }
  }, [user])

  const fetchRentals = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from("rentals")
        .select(`
          *,
          books (
            id,
            title,
            author,
            image_url
          )
        `)
        .eq("user_id", user.id)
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
      const { error: rentalError } = await supabase.from("rentals").update({
        status: "returned",
        return_date: new Date().toISOString().slice(0, 10),
      }).eq("id", rentalId)

      if (rentalError) throw rentalError

      // Update book availability
      const { error: bookError } = await supabase.from("books").update({ available: true }).eq("id", bookId)

      if (bookError) throw bookError

      toast({
        title: "คืนหนังสือสำเร็จ",
        description: "ขอบคุณที่ใช้บริการ BookRentHub",
        variant: "success",
      })

      fetchRentals()
    } catch (error) {
      console.error("Error returning book:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: typeof error?.message === "string" ? error.message : JSON.stringify(error),
        variant: "destructive",
      })
    } finally {
      setReturning(null)
    }
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <BookOpen className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-4">กรุณาเข้าสู่ระบบ</h1>
        <p className="text-muted-foreground mb-6">เข้าสู่ระบบเพื่อดูประวัติการเช่าหนังสือของคุณ</p>
        <Link href="/login">
          <Button>เข้าสู่ระบบ</Button>
        </Link>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">การเช่าของฉัน</h1>
        <div className="grid gap-4">
          {[...Array(3)].map((_, i) => (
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
        <h1 className="text-3xl font-bold tracking-tight">การเช่าของฉัน</h1>
        <p className="text-muted-foreground">ดูประวัติการเช่าหนังสือและจัดการการคืน</p>
      </div>

      {rentals.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">ยังไม่มีการเช่าหนังสือ</h2>
            <p className="text-muted-foreground mb-6">เริ่มต้นเช่าหนังสือเล่มแรกของคุณ</p>
            <Link href="/books">
              <Button>เลือกหนังสือ</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {rentals.map((rental) => (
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
                      <Badge variant={rental.status === "returned" ? "secondary" : "default"}>
                        {rental.status === "returned" ? "คืนแล้ว" : rental.status === "overdue" ? "เลยกำหนด" : "กำลังเช่า"}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                      <div className="flex items-center gap-1">
                        <Calendar className="h-4 w-4" />
                        <span>เช่า: {format(new Date(rental.rent_date), "dd MMM yyyy", { locale: th })}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <RotateCcw className="h-4 w-4" />
                        <span>คืน: {format(new Date(rental.return_date || rental.due_date), "dd MMM yyyy", { locale: th })}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/books/${rental.books.id}`}>
                        <Button variant="outline" size="sm">
                          ดูรายละเอียด
                        </Button>
                      </Link>
                      {!rental.status.startsWith("returned") && (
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
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
