import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { Header } from "@/components/header"
import { BookOpen } from "lucide-react"
import Link from "next/link"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "BookRentHub - เช่าหนังสือออนไลน์",
  description: "ระบบเช่าหนังสือออนไลน์ที่ทันสมัยและใช้งานง่าย",
  generator: 'v0.dev'
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="th">
      <body className={`${inter.className} bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 min-h-screen`}>
        <main className="flex-1 flex flex-col min-h-screen">
          <Header />

          {/* Main Content */}
          <div className="flex-1 flex flex-col">
            {/* Page Content */}
            <div className="flex-1 p-6">
              <div className="max-w-7xl mx-auto">
                {children}
              </div>
            </div>
          </div>

          {/* Modern Footer */}
          <footer className="bg-white/80 backdrop-blur-sm border-t border-gray-200/50 mt-auto">
            <div className="px-6 py-8">
              <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                  {/* Brand Section */}
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg">
                        <BookOpen className="h-5 w-5 text-white" />
                      </div>
                      <h3 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                        BookRentHub
                      </h3>
                    </div>
                    <p className="text-sm text-gray-600">
                      ระบบเช่าหนังสือออนไลน์ที่ทันสมัยและใช้งานง่าย
                    </p>
                  </div>

                  {/* Quick Links */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">ลิงก์ด่วน</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li><a href="/books" className="hover:text-blue-600 transition-colors">หนังสือทั้งหมด</a></li>
                      <li><a href="/categories" className="hover:text-blue-600 transition-colors">หมวดหมู่</a></li>
                      <li><a href="/about" className="hover:text-blue-600 transition-colors">เกี่ยวกับเรา</a></li>
                      <li><a href="/contact" className="hover:text-blue-600 transition-colors">ติดต่อเรา</a></li>
                    </ul>
                  </div>

                  {/* Services */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">บริการ</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li><a href="/rent" className="hover:text-blue-600 transition-colors">เช่าหนังสือ</a></li>
                      <li><a href="/return" className="hover:text-blue-600 transition-colors">คืนหนังสือ</a></li>
                      <li><a href="/reserve" className="hover:text-blue-600 transition-colors">จองหนังสือ</a></li>
                      <li><a href="/history" className="hover:text-blue-600 transition-colors">ประวัติการเช่า</a></li>
                    </ul>
                  </div>

                  {/* Support */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">ช่วยเหลือ</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                      <li><a href="/help" className="hover:text-blue-600 transition-colors">คู่มือการใช้งาน</a></li>
                      <li><a href="/faq" className="hover:text-blue-600 transition-colors">คำถามที่พบบ่อย</a></li>
                      <li><a href="/terms" className="hover:text-blue-600 transition-colors">เงื่อนไขการใช้งาน</a></li>
                      <li><a href="/privacy" className="hover:text-blue-600 transition-colors">นโยบายความเป็นส่วนตัว</a></li>
                    </ul>
                  </div>
                </div>

                {/* Bottom Section */}
                <div className="mt-8 pt-8 border-t border-gray-200/50">
                  <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                    <p className="text-sm text-gray-600">
                      © 2024 BookRentHub. สงวนลิขสิทธิ์ทั้งหมด
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <a href="/terms" className="hover:text-blue-600 transition-colors">เงื่อนไข</a>
                      <a href="/privacy" className="hover:text-blue-600 transition-colors">ความเป็นส่วนตัว</a>
                      <a href="/cookies" className="hover:text-blue-600 transition-colors">คุกกี้</a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </footer>
        </main>
        <Toaster />
      </body>
    </html>
  )
}
