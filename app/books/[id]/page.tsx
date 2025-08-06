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
  categories: { name: string } | null
  rentals: { user_id: string; status: string }[]
}

interface Rental {
  user_id: string
}

export default function BookDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { user } = useAuth()
  const { toast } = useToast()
  const [book, setBook] = useState<Book | null>(null)
  const [rental, setRental] = useState<Rental | null>(null)
  const [isRented, setIsRented] = useState(false)
  const [loading, setLoading] = useState(true)
  const [renting, setRenting] = useState(false)
  const [rentDate, setRentDate] = useState<Date>(new Date())
  const [returnDate, setReturnDate] = useState<Date>(addDays(new Date(), 7))

  const fetchBookData = async () => {
    if (!params.id) return
    setLoading(true)
    try {
      // Fetch book details and active rental status in one go
      const { data: bookData, error: bookError } = await supabase
        .from("books")
        .select(`
          *,
          categories (name),
          rentals ( user_id, status )
        `)
        .eq("id", params.id)
        .single()

      if (bookError) throw bookError

      // Determine if the book is rented and who rented it
      const activeRental = bookData.rentals.find((r: { status: string }) => r.status !== 'returned')
      const is_rented = !!activeRental

      setBook(bookData)
      setIsRented(is_rented)

      // Set rental info if an active rental exists
      if (activeRental) {
        setRental({ user_id: activeRental.user_id })
      } else {
        setRental(null)
      }
    } catch (error) {
      console.error("Error fetching book data:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลหนังสือได้",
        variant: "destructive",
      })
      setBook(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchBookData()
  }, [params.id])

  const handleRent = async () => {
    if (!user || !book) {
      router.push("/login")
      return
    }

    setRenting(true)
    try {
      const { error: rentalError } = await supabase.from("rentals").insert({
        user_id: user.id,
        book_id: book.id,
        rent_date: format(rentDate, "yyyy-MM-dd"),
        due_date: format(returnDate, "yyyy-MM-dd"),
        status: 'borrowed'
      })

      if (rentalError) throw rentalError

      toast({
        title: "เช่าหนังสือสำเร็จ",
        description: `คุณได้เช่าหนังสือ "${book.title}" เรียบร้อยแล้ว`,
      })

      // Refresh data to show updated status
      await fetchBookData()
      // Optional: redirect after a delay or let user stay on page
      // setTimeout(() => router.push("/my-rentals"), 2000)

    } catch (error) {
      console.error("Error renting book:", error)
      toast({
        title: "เกิดข้อผิดพลาดในการเช่า",
        description: "หนังสือเล่มนี้อาจถูกเช่าไปแล้ว โปรดลองรีเฟรชหน้า",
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

  const isRentedByCurrentUser = user && rental?.user_id === user.id;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          กลับ
        </Button>
        <h1 className="text-2xl font-bold">รายละเอียดหนังสือ</h1>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="aspect-[3/4] relative rounded-lg overflow-hidden">
          <Image
            src={book.image_url || "/placeholder.svg?height=600&width=450&query=book cover"}
            alt={book.title}
            fill
            className="object-cover"
          />
        </div>

        <div className="space-y-6">
          <div>
            <div className="flex items-start justify-between mb-2">
              <h2 className="text-3xl font-bold">{book.title}</h2>
              <Badge variant={isRented ? "destructive" : "default"}>
                {isRented ? "ไม่ว่าง" : "พร้อมเช่า"}
              </Badge>
            </div>
            <p className="text-xl text-muted-foreground mb-4">โดย {book.author}</p>
            {book.categories && <Badge variant="outline">{book.categories.name}</Badge>}
          </div>

          <div>
            <h3 className="text-lg font-semibold mb-2">เรื่องย่อ</h3>
            <p className="text-muted-foreground leading-relaxed">{book.description || "ไม่มีเรื่องย่อ"}</p>
          </div>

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

          {user && !isRented && (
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
                  {renting ? "กำลังดำเนินการ..." : "ยืนยันการเช่า"}
                </Button>
              </CardContent>
            </Card>
          )}

          {isRented && (
            <Card>
              <CardContent className="pt-6">
                <p className="text-center text-destructive font-semibold">
                  {isRentedByCurrentUser
                    ? "คุณกำลังเช่าหนังสือเล่มนี้อยู่"
                    : "หนังสือเล่มนี้ถูกเช่าไปแล้ว"}
                </p>
                 {isRentedByCurrentUser && (
                   <Link href="/my-rentals" passHref>
                      <Button variant="secondary" className="w-full mt-4">
                        ดูรายการเช่าของฉัน
                      </Button>
                   </Link>
                 )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
