"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useToast } from "@/hooks/use-toast"
import { CalendarIcon, ArrowLeft } from "lucide-react"
import { format, addDays } from "date-fns"
import { th } from "date-fns/locale"
import Image from "next/image"
import Link from "next/link"

interface Book {
  id: string
  title: string
  author: string
  description: string
  image_url: string
  available: boolean
  categories: { name: string } | null
}

export default function BookDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const [book, setBook] = useState<Book | null>(null)
  const [loading, setLoading] = useState(true)
  const [renting, setRenting] = useState(false)
  const [rentDate, setRentDate] = useState<Date>(new Date())
  const [returnDate, setReturnDate] = useState<Date>(addDays(new Date(), 7))

  useEffect(() => {
    if (params.id) {
      fetchBook()
    }
  }, [params.id])

  const fetchBook = async () => {
    try {
      const { data, error } = await supabase
        .from("books")
        .select(`
          *,
          categories (name)
        `)
        .eq("id", params.id)
        .single()

      if (error) throw error
      setBook(data)
    } catch (error) {
      console.error("Error fetching book:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลหนังสือได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRent = async () => {
    if (!user) {
      router.push("/login")
      return
    }

    if (!book) return

    setRenting(true)
    try {
      // Create rental record
      const { error: rentalError } = await supabase.from("rentals").insert({
        user_id: user.id,
        book_id: book.id,
        rent_date: format(rentDate, "yyyy-MM-dd"),
        return_date: format(returnDate, "yyyy-MM-dd"),
      })

      if (rentalError) throw rentalError

      // Update book availability
      const { error: updateError } = await supabase.from("books").update({ available: false }).eq("id", book.id)

      if (updateError) throw updateError

      toast({
        title: "เช่าหนังสือสำเร็จ",
        description: `คุณได้เช่าหนังสือ "${book.title}" เรียบร้อยแล้ว`,
      })

      router.push("/my-rentals")
    } catch (error) {
      console.error("Error renting book:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถเช่าหนังสือได้ กรุณาลองใหม่อีกครั้ง",
        variant: "destructive",
      })
    } finally {
      setRenting(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="h-10 w-20 bg-muted rounded animate-pulse" />
          <div className="h-8 w-48 bg-muted rounded animate-pulse" />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="aspect-[3/4] bg-muted rounded animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 bg-muted rounded animate-pulse" />
            <div className="h-6 w-1/2 bg-muted rounded animate-pulse" />
            <div className="space-y-2">
              <div className="h-4 w-full bg-muted rounded animate-pulse" />
              <div className="h-4 w-full bg-muted rounded animate-pulse" />
              <div className="h-4 w-3/4 bg-muted rounded animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (!book) {
    return (
      <div className="text-center py-12">
        <h1 className="text-2xl font-bold mb-4">ไม่พบหนังสือ</h1>
        <Link href="/books">
          <Button>กลับไปหน้าหนังสือ</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/books">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            กลับ
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">รายละเอียดหนังสือ</h1>
      </div>

      {/* Book Details */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Book Image */}
        <div className="aspect-[3/4] relative rounded-lg overflow-hidden">
          <Image
            src={book.image_url || "/placeholder.svg?height=600&width=450&query=book cover"}
            alt={book.title}
            fill
            className="object-cover"
          />
        </div>

        {/* Book Info */}
        <div className="space-y-6">
          <div>
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-3xl font-bold">{book.title}</h2>
              <Badge variant={book.available ? "default" : "secondary"}>{book.available ? "พร้อมเช่า" : "ไม่ว่าง"}</Badge>
            </div>
            <p className="text-xl text-muted-foreground mb-4">โดย {book.author}</p>
            {book.categories && <Badge variant="outline">{book.categories.name}</Badge>}
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">เรื่องย่อ</h3>
            <p className="text-muted-foreground leading-relaxed">{book.description || "ไม่มีเรื่องย่อ"}</p>
          </div>

          {book.available && user && (
            <Card>
              <CardHeader>
                <CardTitle>เช่าหนังสือ</CardTitle>
                <CardDescription>เลือกวันที่เช่าและวันที่คืน</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium">วันที่เช่า</label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {format(rentDate, "dd MMM yyyy", { locale: th })}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={rentDate}
                          onSelect={(date) => {
                            if (date) {
                              setRentDate(date)
                              setReturnDate(addDays(date, 7))
                            }
                          }}
                          disabled={(date) => date < new Date()}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div>
                    <label className="text-sm font-medium">วันที่คืน</label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal bg-transparent">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {format(returnDate, "dd MMM yyyy", { locale: th })}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <Calendar
                          mode="single"
                          selected={returnDate}
                          onSelect={(date) => date && setReturnDate(date)}
                          disabled={(date) => date <= rentDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
                <Button className="w-full" onClick={handleRent} disabled={renting}>
                  {renting ? "กำลังเช่า..." : "เช่าหนังสือ"}
                </Button>
              </CardContent>
            </Card>
          )}

          {!book.available && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-muted-foreground">หนังสือเล่มนี้ไม่ว่างในขณะนี้</p>
              </CardContent>
            </Card>
          )}

          {!user && (
            <Card>
              <CardContent className="pt-6 text-center">
                <p className="mb-4">กรุณาเข้าสู่ระบบเพื่อเช่าหนังสือ</p>
                <Link href="/login">
                  <Button>เข้าสู่ระบบ</Button>
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
