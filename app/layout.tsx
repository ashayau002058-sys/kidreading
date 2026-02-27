import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { AuthProvider } from '@/contexts/AuthContext'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: '童阅慧 - 儿童阅读能力评估与提升系统',
  description: '专业的儿童阅读能力评估系统，通过科学测评、个性化规划、持续追踪，帮助孩子提升阅读能力',
  keywords: '儿童阅读,阅读能力评估,阅读提升,阅读规划',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="zh-CN">
      <body className={inter.className}>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  )
}
