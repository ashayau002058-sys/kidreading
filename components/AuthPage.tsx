"use client"

import React, { useState } from 'react'
import { BookOpen, Mail, Lock, User, Calendar, GraduationCap, ArrowRight, Loader2, HardDrive } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/AuthContext'
import { Badge } from '@/components/ui/badge'

interface AuthPageProps {
  onSuccess?: () => void
}

export default function AuthPage({ onSuccess }: AuthPageProps) {
  const { isLocalMode } = useAuth()
  const [isLogin, setIsLogin] = useState(true)
  const [step, setStep] = useState(1) // 注册步骤: 1-账号信息, 2-孩子信息
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  
  // 表单数据
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [childName, setChildName] = useState('')
  const [childAge, setChildAge] = useState('')
  const [childGrade, setChildGrade] = useState('')

  const { signIn, signUp } = useAuth()

  const gradeOptions = [
    '学前班', '一年级', '二年级', '三年级', 
    '四年级', '五年级', '六年级'
  ]

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const { error } = await signIn(email, password)
    
    if (error) {
      setError(error.message === 'Invalid login credentials' 
        ? '邮箱或密码错误' 
        : error.message)
    } else {
      onSuccess?.()
    }
    
    setLoading(false)
  }

  const handleRegisterStep1 = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('密码至少需要6个字符')
      return
    }
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致')
      return
    }
    
    setStep(2)
  }

  const handleRegisterStep2 = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const age = parseInt(childAge)
    if (isNaN(age) || age < 3 || age > 15) {
      setError('请输入有效的年龄（3-15岁）')
      setLoading(false)
      return
    }

    const { error } = await signUp(email, password, {
      name: childName,
      age,
      grade: childGrade
    })

    if (error) {
      setError(error.message)
    } else {
      onSuccess?.()
    }
    
    setLoading(false)
  }

  const resetForm = () => {
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setChildName('')
    setChildAge('')
    setChildGrade('')
    setStep(1)
    setError('')
  }

  const toggleMode = () => {
    setIsLogin(!isLogin)
    resetForm()
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <BookOpen className="w-10 h-10 text-primary" />
            <span className="text-3xl font-bold">童阅慧</span>
          </div>
          <p className="text-muted-foreground">儿童阅读能力评估与提升系统</p>
        </div>

        <Card className="shadow-card">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">
              {isLogin ? '欢迎回来' : (step === 1 ? '创建账号' : '完善信息')}
            </CardTitle>
            <CardDescription>
              {isLogin 
                ? '登录您的账号，继续阅读之旅' 
                : (step === 1 ? '注册账号以保存学习进度' : '填写孩子的基本信息')}
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            {/* 登录表单 */}
            {isLogin && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">邮箱</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="请输入邮箱"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">密码</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入密码"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                    {error}
                  </p>
                )}

                <Button 
                  type="submit" 
                  variant="gradient" 
                  size="lg" 
                  className="w-full"
                  disabled={loading}
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      登录
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
              </form>
            )}

            {/* 注册表单 - 步骤1 */}
            {!isLogin && step === 1 && (
              <form onSubmit={handleRegisterStep1} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">邮箱</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="请输入邮箱"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">密码</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入密码（至少6位）"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">确认密码</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="请再次输入密码"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                    {error}
                  </p>
                )}

                <Button 
                  type="submit" 
                  variant="gradient" 
                  size="lg" 
                  className="w-full"
                >
                  下一步
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </form>
            )}

            {/* 注册表单 - 步骤2 */}
            {!isLogin && step === 2 && (
              <form onSubmit={handleRegisterStep2} className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">孩子姓名</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="text"
                      value={childName}
                      onChange={(e) => setChildName(e.target.value)}
                      placeholder="请输入孩子的姓名或昵称"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">孩子年龄</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <input
                      type="number"
                      min="3"
                      max="15"
                      value={childAge}
                      onChange={(e) => setChildAge(e.target.value)}
                      placeholder="请输入年龄（3-15岁）"
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">年级</label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                    <select
                      value={childGrade}
                      onChange={(e) => setChildGrade(e.target.value)}
                      required
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-input bg-background focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all appearance-none cursor-pointer"
                    >
                      <option value="">请选择年级</option>
                      {gradeOptions.map(grade => (
                        <option key={grade} value={grade}>{grade}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {error && (
                  <p className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
                    {error}
                  </p>
                )}

                <div className="flex gap-3">
                  <Button 
                    type="button"
                    variant="outline" 
                    size="lg" 
                    className="flex-1"
                    onClick={() => setStep(1)}
                  >
                    上一步
                  </Button>
                  <Button 
                    type="submit" 
                    variant="gradient" 
                    size="lg" 
                    className="flex-1"
                    disabled={loading}
                  >
                    {loading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        完成注册
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            )}

            {/* 切换登录/注册 */}
            <div className="mt-6 text-center">
              <p className="text-sm text-muted-foreground">
                {isLogin ? '还没有账号？' : '已有账号？'}
                <button
                  type="button"
                  onClick={toggleMode}
                  className="ml-1 text-primary font-medium hover:underline"
                >
                  {isLogin ? '立即注册' : '去登录'}
                </button>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 特性介绍 */}
        <div className="mt-8 grid grid-cols-3 gap-4 text-center">
          <div className="p-4">
            <div className="text-3xl mb-2">📊</div>
            <p className="text-sm text-muted-foreground">科学评估</p>
          </div>
          <div className="p-4">
            <div className="text-3xl mb-2">📈</div>
            <p className="text-sm text-muted-foreground">进度追踪</p>
          </div>
          <div className="p-4">
            <div className="text-3xl mb-2">{isLocalMode ? '💾' : '☁️'}</div>
            <p className="text-sm text-muted-foreground">{isLocalMode ? '本地存储' : '云端同步'}</p>
          </div>
        </div>

        {/* 本地模式提示 */}
        {isLocalMode && (
          <div className="mt-4 p-4 rounded-xl bg-accent/10 border border-accent/20">
            <div className="flex items-center gap-2 mb-2">
              <HardDrive className="w-4 h-4 text-accent" />
              <span className="font-medium text-sm">本地存储模式</span>
            </div>
            <p className="text-xs text-muted-foreground">
              数据将保存在您的浏览器中。如需云端同步，请配置 Supabase。
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
