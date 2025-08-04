"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import { Plus, Edit, Trash2, BookOpen } from "lucide-react"
import Image from "next/image"

interface Book {
  id: string
  title: string
  author: string
  description: string
  image_url: string
  available: boolean
  categories: { id: string; name: string } | null
}

interface Category {
  id: string
  name: string
}

export default function AdminBooksPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [books, setBooks] = useState<Book[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [formData, setFormData] = useState({
    title: "",
    author: "",
    description: "",
    image_url: "",
    category_id: "",
  })

  useEffect(() => {
    checkAdminAccess()
    fetchData()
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

  const fetchData = async () => {
    try {
      const [booksResponse, categoriesResponse] = await Promise.all([
        supabase
          .from("books")
          .select(`
            *,
            categories (id, name)
          `)
          .order("created_at", { ascending: false }),
        supabase.from("categories").select("*").order("name"),
      ])

      setBooks(booksResponse.data || [])
      setCategories(categoriesResponse.data || [])
    } catch (error) {
      console.error("Error fetching data:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      if (editingBook) {
        // Update existing book
        const { error } = await supabase
          .from("books")
          .update({
            title: formData.title,
            author: formData.author,
            description: formData.description,
            image_url: formData.image_url,
            category_id: formData.category_id || null,
          })
          .eq("id", editingBook.id)

        if (error) throw error

        toast({
          title: "แก้ไขหนังสือสำเร็จ",
          description: "ข้อมูลหนังสือได้รับการอัปเดตแล้ว",
        })
      } else {
        // Create new book
        const { error } = await supabase.from("books").insert({
          title: formData.title,
          author: formData.author,
          description: formData.description,
          image_url: formData.image_url,
          category_id: formData.category_id || null,
        })

        if (error) throw error

        toast({
          title: "เพิ่มหนังสือสำเร็จ",
          description: "หนังสือใหม่ได้รับการเพิ่มแล้ว",
        })
      }

      setDialogOpen(false)
      setEditingBook(null)
      setFormData({
        title: "",
        author: "",
        description: "",
        image_url: "",
        category_id: "",
      })
      fetchData()
    } catch (error) {
      console.error("Error saving book:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถบันทึกข้อมูลได้",
        variant: "destructive",
      })
    }
  }

  const handleEdit = (book: Book) => {
    setEditingBook(book)
    setFormData({
      title: book.title,
      author: book.author,
      description: book.description || "",
      image_url: book.image_url || "",
      category_id: book.categories?.id || "",
    })
    setDialogOpen(true)
  }

  const handleDelete = async (bookId: string, bookTitle: string) => {
    if (!confirm(`คุณต้องการลบหนังสือ "${bookTitle}" หรือไม่?`)) {
      return
    }

    try {
      const { error } = await supabase.from("books").delete().eq("id", bookId)

      if (error) throw error

      toast({
        title: "ลบหนังสือสำเร็จ",
        description: `หนังสือ "${bookTitle}" ได้รับการลบแล้ว`,
      })

      fetchData()
    } catch (error) {
      console.error("Error deleting book:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถลบหนังสือได้",
        variant: "destructive",
      })
    }
  }

  const openAddDialog = () => {
    setEditingBook(null)
    setFormData({
      title: "",
      author: "",
      description: "",
      image_url: "",
      category_id: "",
    })
    setDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">จัดการหนังสือ</h1>
          <div className="h-10 w-32 bg-muted rounded animate-pulse" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="w-16 h-20 bg-muted rounded animate-pulse" />
                  <div className="flex-1 space-y-2">
                    <div className="h-5 w-3/4 bg-muted rounded animate-pulse" />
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">จัดการหนังสือ</h1>
          <p className="text-muted-foreground">เพิ่ม แก้ไข และลบหนังสือในระบบ</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              เพิ่มหนังสือ
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingBook ? "แก้ไขหนังสือ" : "เพิ่มหนังสือใหม่"}</DialogTitle>
              <DialogDescription>{editingBook ? "แก้ไขข้อมูลหนังสือ" : "กรอกข้อมูลหนังสือใหม่"}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">ชื่อหนังสือ</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="author">ผู้แต่ง</Label>
                <Input
                  id="author"
                  value={formData.author}
                  onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">หมวดหมู่</Label>
                <Select
                  value={formData.category_id}
                  onValueChange={(value) => setFormData({ ...formData, category_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="เลือกหมวดหมู่" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="image_url">URL รูปภาพ</Label>
                <Input
                  id="image_url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">เรื่องย่อ</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingBook ? "บันทึกการแก้ไข" : "เพิ่มหนังสือ"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  ยกเลิก
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {books.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">ยังไม่มีหนังสือในระบบ</h2>
            <p className="text-muted-foreground mb-6">เริ่มต้นเพิ่มหนังสือเล่มแรกของคุณ</p>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              เพิ่มหนังสือ
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => (
            <Card key={book.id}>
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <div className="w-16 h-20 relative rounded overflow-hidden flex-shrink-0">
                    <Image
                      src={book.image_url || "/placeholder.svg?height=80&width=64&query=book cover"}
                      alt={book.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold truncate">{book.title}</h3>
                        <p className="text-sm text-muted-foreground truncate">โดย {book.author}</p>
                      </div>
                      <Badge variant={book.available ? "default" : "secondary"} className="ml-2">
                        {book.available ? "ว่าง" : "ไม่ว่าง"}
                      </Badge>
                    </div>
                    {book.categories && (
                      <Badge variant="outline" className="text-xs mb-2">
                        {book.categories.name}
                      </Badge>
                    )}
                    <div className="flex gap-1">
                      <Button size="sm" variant="outline" onClick={() => handleEdit(book)}>
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => handleDelete(book.id, book.title)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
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
