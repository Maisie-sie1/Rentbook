"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Search, BookOpen, Users, Calendar, TrendingUp, Star, ArrowRight, Plus, Filter } from "lucide-react"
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

interface Stats {
  totalBooks: number
  availableBooks: number
  totalRentals: number
}

export default function HomePage() {
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [stats, setStats] = useState<Stats>({ totalBooks: 0, availableBooks: 0, totalRentals: 0 })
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
      // Fetch books with categories
      const { data: booksData } = await supabase
        .from("books")
        .select(`
          *,
          categories (name)
        `)
        .order("created_at", { ascending: false })
        .limit(12)

      // Fetch categories
      const { data: categoriesData } = await supabase.from("categories").select("*").order("name")

      // Fetch stats
      const { count: totalBooks } = await supabase.from("books").select("*", { count: "exact", head: true })

      const { count: availableBooks } = await supabase
        .from("books")
        .select("*", { count: "exact", head: true })
        .eq("available", true)

      const { count: totalRentals } = await supabase.from("rentals").select("*", { count: "exact", head: true })

      setBooks(booksData || [])
      setCategories(categoriesData || [])
      setStats({
        totalBooks: totalBooks || 0,
        availableBooks: availableBooks || 0,
        totalRentals: totalRentals || 0,
      })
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
      <div className="space-y-8">
        {/* Header Skeleton */}
        <div className="space-y-4">
          <div className="h-10 w-80 bg-gray-200 rounded-lg animate-pulse" />
          <div className="h-6 w-96 bg-gray-200 rounded animate-pulse" />
        </div>

        {/* Stats Skeleton */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 w-4 bg-gray-200 rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 bg-gray-200 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Search Skeleton */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="h-12 bg-gray-200 rounded-lg animate-pulse flex-1" />
          <div className="h-12 bg-gray-200 rounded-lg animate-pulse w-48" />
        </div>

        {/* Books Grid Skeleton */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg overflow-hidden">
              <div className="aspect-[3/4] bg-gray-200 animate-pulse" />
              <CardHeader>
                <div className="h-6 w-32 bg-gray-200 rounded animate-pulse mb-2" />
                <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-4 w-full bg-gray-200 rounded animate-pulse mb-2" />
                <div className="h-4 w-3/4 bg-gray-200 rounded animate-pulse mb-4" />
                <div className="h-10 w-full bg-gray-200 rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center space-y-6">
        <div className="flex justify-center mb-6">
          <div className="p-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl shadow-2xl">
            <BookOpen className="h-16 w-16 text-white" />
          </div>
        </div>
        <div className="space-y-4">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            ยินดีต้อนรับสู่ BookRentHub
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            ค้นหาและเช่าหนังสือที่คุณชื่นชอบได้ง่ายๆ พร้อมระบบจัดการที่ทันสมัยและปลอดภัย
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-8 py-4 text-lg rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
              <BookOpen className="mr-2 h-5 w-5" />
              เริ่มต้นเช่าหนังสือ
            </Button>
            <Button variant="outline" className="border-2 border-gray-300 hover:border-blue-500 font-semibold px-8 py-4 text-lg rounded-xl transition-all duration-200">
              ดูหนังสือทั้งหมด
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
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

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">พร้อมให้เช่า</CardTitle>
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-green-600">{stats.availableBooks.toLocaleString()}</div>
            <p className="text-xs text-gray-500 mt-1">เล่มพร้อมเช่า</p>
          </CardContent>
        </Card>

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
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

        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-semibold text-gray-700">หมวดหมู่</CardTitle>
            <div className="p-2 bg-orange-100 rounded-lg">
              <Users className="h-4 w-4 text-orange-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-orange-600">{categories.length}</div>
            <p className="text-xs text-gray-500 mt-1">หมวดหมู่</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter Section */}
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-8 shadow-lg border-0">
        <div className="flex flex-col lg:flex-row gap-6 items-center">
          <div className="flex-1 w-full">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder="ค้นหาหนังสือที่คุณสนใจ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-12 pl-12 text-base border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="h-12 w-48 border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                <Filter className="mr-2 h-4 w-4" />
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
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-6 py-3 rounded-lg shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
              <Plus className="mr-2 h-4 w-4" />
              เพิ่มหนังสือ
            </Button>
          </div>
        </div>
      </div>

      {/* Books Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Star className="h-8 w-8 text-yellow-500" />
            <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              หนังสือแนะนำ
            </h2>
          </div>
          <Link href="/books">
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-105">
              ดูทั้งหมด
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </Link>
        </div>

        {filteredBooks.length === 0 ? (
          <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
            <CardContent className="flex flex-col items-center justify-center py-20">
              <BookOpen className="h-20 w-20 text-gray-400 mb-6" />
              <p className="text-2xl font-semibold text-gray-600 mb-2">ไม่พบหนังสือที่ค้นหา</p>
              <p className="text-gray-500 text-lg">ลองเปลี่ยนคำค้นหาหรือหมวดหมู่</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredBooks.map((book) => (
              <Card key={book.id} className="bg-white/80 backdrop-blur-sm border-0 shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105 overflow-hidden group">
                <div className="aspect-[3/4] relative overflow-hidden">
                  <Image
                    src={book.image_url || "/placeholder.svg?height=400&width=300&query=book cover"}
                    alt={book.title}
                    fill
                    className="object-cover group-hover:scale-110 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <div className="absolute top-4 right-4">
                    <Badge
                      variant={book.available && !rentedBookIds.includes(book.id) ? "success" : "destructive"}
                    >
                      {book.available && !rentedBookIds.includes(book.id) ? "พร้อมเช่า" : "ไม่ว่าง"}
                    </Badge>
                  </div>
                </div>
                <CardHeader className="pb-4">
                  <CardTitle className="line-clamp-2 text-xl font-bold text-gray-800 group-hover:text-blue-600 transition-colors duration-200">
                    <Link href={`/books/${book.id}`} className="hover:underline">
                      {book.title}
                    </Link>
                  </CardTitle>
                  <CardDescription className="text-gray-600 font-medium text-base">
                    โดย {book.author}
                  </CardDescription>
                  {book.categories && (
                    <Badge variant="outline" className="w-fit bg-blue-50 text-blue-700 border-blue-200">
                      {book.categories.name}
                    </Badge>
                  )}
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-gray-600 line-clamp-3 mb-6 leading-relaxed">
                    {book.description}
                  </p>
                  <Link href={`/books/${book.id}`}>
                    <Button
                      className={`w-full font-semibold text-base py-3 transition-all duration-200 ${
                        book.available && !rentedBookIds.includes(book.id)
                          ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transform hover:scale-105"
                          : "bg-gray-300 text-gray-500 cursor-not-allowed"
                      }`}
                      disabled={!book.available || rentedBookIds.includes(book.id)}
                    >
                      {book.available && !rentedBookIds.includes(book.id) ? "ดูรายละเอียด" : "ไม่ว่าง"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
