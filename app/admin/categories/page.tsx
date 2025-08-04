"use client"

import type React from "react"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useToast } from "@/hooks/use-toast"
import { Plus, Edit, Trash2, Tag } from "lucide-react"

interface Category {
  id: string
  name: string
  created_at: string
  book_count?: number
}

export default function AdminCategoriesPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [categoryName, setCategoryName] = useState("")

  useEffect(() => {
    checkAdminAccess()
    fetchCategories()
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

  const fetchCategories = async () => {
    try {
      const { data: categoriesData, error } = await supabase.from("categories").select("*").order("name")

      if (error) throw error

      // Fetch book count for each category
      const categoriesWithCount = await Promise.all(
        (categoriesData || []).map(async (category) => {
          const { count } = await supabase
            .from("books")
            .select("*", { count: "exact", head: true })
            .eq("category_id", category.id)

          return {
            ...category,
            book_count: count || 0,
          }
        }),
      )

      setCategories(categoriesWithCount)
    } catch (error) {
      console.error("Error fetching categories:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถโหลดข้อมูลหมวดหมู่ได้",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!categoryName.trim()) {
      toast({
        title: "กรุณากรอกชื่อหมวดหมู่",
        description: "ชื่อหมวดหมู่ไม่สามารถเว้นว่างได้",
        variant: "destructive",
      })
      return
    }

    try {
      if (editingCategory) {
        // Update existing category
        const { error } = await supabase
          .from("categories")
          .update({ name: categoryName.trim() })
          .eq("id", editingCategory.id)

        if (error) throw error

        toast({
          title: "แก้ไขหมวดหมู่สำเร็จ",
          description: "หมวดหมู่ได้รับการอัปเดตแล้ว",
        })
      } else {
        // Create new category
        const { error } = await supabase.from("categories").insert({ name: categoryName.trim() })

        if (error) throw error

        toast({
          title: "เพิ่มหมวดหมู่สำเร็จ",
          description: "หมวดหมู่ใหม่ได้รับการเพิ่มแล้ว",
        })
      }

      setDialogOpen(false)
      setEditingCategory(null)
      setCategoryName("")
      fetchCategories()
    } catch (error: any) {
      console.error("Error saving category:", error)

      if (error.code === "23505") {
        toast({
          title: "ชื่อหมวดหมู่ซ้ำ",
          description: "มีหมวดหมู่นี้อยู่แล้วในระบบ",
          variant: "destructive",
        })
      } else {
        toast({
          title: "เกิดข้อผิดพลาด",
          description: "ไม่สามารถบันทึกข้อมูลได้",
          variant: "destructive",
        })
      }
    }
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setCategoryName(category.name)
    setDialogOpen(true)
  }

  const handleDelete = async (categoryId: string, categoryName: string, bookCount: number) => {
    if (bookCount > 0) {
      toast({
        title: "ไม่สามารถลบได้",
        description: `หมวดหมู่ "${categoryName}" มีหนังสือ ${bookCount} เล่ม กรุณาย้ายหนังสือก่อน`,
        variant: "destructive",
      })
      return
    }

    if (!confirm(`คุณต้องการลบหมวดหมู่ "${categoryName}" หรือไม่?`)) {
      return
    }

    try {
      const { error } = await supabase.from("categories").delete().eq("id", categoryId)

      if (error) throw error

      toast({
        title: "ลบหมวดหมู่สำเร็จ",
        description: `หมวดหมู่ "${categoryName}" ได้รับการลบแล้ว`,
      })

      fetchCategories()
    } catch (error) {
      console.error("Error deleting category:", error)
      toast({
        title: "เกิดข้อผิดพลาด",
        description: "ไม่สามารถลบหมวดหมู่ได้",
        variant: "destructive",
      })
    }
  }

  const openAddDialog = () => {
    setEditingCategory(null)
    setCategoryName("")
    setDialogOpen(true)
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">จัดการหมวดหมู่</h1>
          <div className="h-10 w-32 bg-muted rounded animate-pulse" />
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-6 w-3/4 bg-muted rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-4 w-1/2 bg-muted rounded animate-pulse" />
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
          <h1 className="text-3xl font-bold tracking-tight">จัดการหมวดหมู่</h1>
          <p className="text-muted-foreground">เพิ่ม แก้ไข และลบหมวดหมู่หนังสือ</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              เพิ่มหมวดหมู่
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingCategory ? "แก้ไขหมวดหมู่" : "เพิ่มหมวดหมู่ใหม่"}</DialogTitle>
              <DialogDescription>{editingCategory ? "แก้ไขชื่อหมวดหมู่" : "กรอกชื่อหมวดหมู่ใหม่"}</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="categoryName">ชื่อหมวดหมู่</Label>
                <Input
                  id="categoryName"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="เช่น นิยาย, วิทยาศาสตร์"
                  required
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1">
                  {editingCategory ? "บันทึกการแก้ไข" : "เพิ่มหมวดหมู่"}
                </Button>
                <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                  ยกเลิก
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {categories.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Tag className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">ยังไม่มีหมวดหมู่</h2>
            <p className="text-muted-foreground mb-6">เริ่มต้นเพิ่มหมวดหมู่แรกของคุณ</p>
            <Button onClick={openAddDialog}>
              <Plus className="h-4 w-4 mr-2" />
              เพิ่มหมวดหมู่
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <Card key={category.id}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Tag className="h-5 w-5" />
                    {category.name}
                  </span>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => handleEdit(category)}>
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDelete(category.id, category.name, category.book_count || 0)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{category.book_count} หนังสือในหมวดหมู่นี้</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
