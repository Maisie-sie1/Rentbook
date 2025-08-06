"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search } from "lucide-react"
import Link from "next/link"
import Image from "next/image"

interface Book {
  id: string
  title: string
  author: string
  description: string
  image_url: string
  available: boolean
  categories: { name: string } | null
}

interface Category {
  id: string
  name: string
}

export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [loading, setLoading] = useState(true)
  const [rentedBookIds, setRentedBookIds] = useState<string[]>([])

  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (books.length > 0) {
      checkRentedBooks()
    }
  }, [books])

  const fetchData = async () => {
    try {
      const [booksResponse, categoriesResponse] = await Promise.all([
        supabase
          .from("books")
          .select(`
            *,
            categories (name)
          `)
          .order("created_at", { ascending: false }),
        supabase.from("categories").select("*").order("name"),
      ])

      setBooks(booksResponse.data || [])
      setCategories(categoriesResponse.data || [])
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const checkRentedBooks = async () => {
    // ดึง book_id ที่มี rental status != 'returned' (ไม่สน user)
    const { data, error } = await supabase
      .from("rentals")
      .select("book_id, status")
      .not("status", "eq", "returned")
    if (!error && data) {
      // เอาเฉพาะ book_id ที่ไม่ซ้ำกัน
      setRentedBookIds([...new Set(data.map(r => r.book_id))])
    }
  }

  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      book.author.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = selectedCategory === "all" || book.categories?.name === selectedCategory
    return matchesSearch && matchesCategory
  })

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">หนังสือทั้งหมด</h1>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <div className="aspect-[3/4] bg-muted animate-pulse" />
              <CardHeader>
                <div className="h-6 w-3/4 bg-muted rounded animate-pulse" />
                <div className="h-4 w-1/2 bg-muted rounded animate-pulse" />
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">หนังสือทั้งหมด</h1>
        <p className="text-muted-foreground">ค้นหาและเลือกหนังสือที่คุณต้องการเช่า</p>
      </div>

      {/* Search and Filter */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาหนังสือ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-full sm:w-[200px]">
            <SelectValue placeholder="เลือกหมวดหมู่" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">หมวดหมู่ทั้งหมด</SelectItem>
            {categories.map((category) => (
              <SelectItem key={category.id} value={category.name}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Results count */}
      <div className="text-sm text-muted-foreground">
        พบ {filteredBooks.length} เล่มจากทั้งหมด {books.length} เล่ม
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <p className="text-lg font-medium">ไม่พบหนังสือที่ค้นหา</p>
            <p className="text-muted-foreground">ลองเปลี่ยนคำค้นหาหรือหมวดหมู่</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredBooks.map((book) => (
            <Card key={book.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="aspect-[3/4] relative">
                <Image
                  src={book.image_url || "/placeholder.svg?height=400&width=300&query=book cover"}
                  alt={book.title}
                  fill
                  className="object-cover"
                />
                <div className="absolute top-2 right-2">
                  <Badge variant={book.available && !rentedBookIds.includes(book.id) ? "default" : "destructive"}>
                    {book.available && !rentedBookIds.includes(book.id) ? "พร้อมเช่า" : "ไม่ว่าง"}
                  </Badge>
                </div>
              </div>
              <CardHeader>
                <CardTitle className="line-clamp-2">{book.title}</CardTitle>
                <CardDescription>โดย {book.author}</CardDescription>
                {book.categories && (
                  <Badge variant="outline" className="w-fit">
                    {book.categories.name}
                  </Badge>
                )}
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground line-clamp-3 mb-4">{book.description}</p>
                <Link href={`/books/${book.id}`}>
                  <Button className="w-full" disabled={!book.available || rentedBookIds.includes(book.id)}>
                    {book.available && !rentedBookIds.includes(book.id) ? "ดูรายละเอียด" : "ไม่ว่าง"}
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
