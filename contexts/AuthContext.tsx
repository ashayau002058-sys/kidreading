"use client"

import React, { createContext, useContext, useEffect, useState } from 'react'
import { User, Session } from '@supabase/supabase-js'
import { supabase, isSupabaseConfigured, UserProfile, AssessmentRecord, ReadingProgress } from '@/lib/supabase'

// 本地存储键
const LOCAL_STORAGE_KEYS = {
  USER: 'kidreading_user',
  PROFILE: 'kidreading_profile',
  ASSESSMENTS: 'kidreading_assessments',
  PROGRESS: 'kidreading_progress',
}

interface LocalUser {
  id: string
  email: string
}

interface AuthContextType {
  user: User | LocalUser | null
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  isLocalMode: boolean
  signUp: (email: string, password: string, childInfo: { name: string; age: number; grade: string }) => Promise<{ error: Error | null }>
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  updateProfile: (data: Partial<UserProfile>) => Promise<{ error: Error | null }>
  saveAssessment: (assessment: Omit<AssessmentRecord, 'id' | 'user_id' | 'created_at'>) => Promise<{ error: Error | null }>
  getAssessmentHistory: () => Promise<AssessmentRecord[]>
  getReadingProgress: () => Promise<ReadingProgress | null>
  updateReadingProgress: (data: Partial<ReadingProgress>) => Promise<{ error: Error | null }>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | LocalUser | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const isLocalMode = !isSupabaseConfigured

  useEffect(() => {
    if (isLocalMode) {
      // 本地模式：从 localStorage 加载
      initLocalMode()
    } else {
      // Supabase 模式
      initSupabaseMode()
    }
  }, [])

  const initLocalMode = () => {
    try {
      const savedUser = localStorage.getItem(LOCAL_STORAGE_KEYS.USER)
      const savedProfile = localStorage.getItem(LOCAL_STORAGE_KEYS.PROFILE)
      
      if (savedUser) {
        setUser(JSON.parse(savedUser))
      }
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile))
      }
    } catch (e) {
      console.error('Failed to load local data:', e)
    }
    setLoading(false)
  }

  const initSupabaseMode = async () => {
    if (!supabase) {
      setLoading(false)
      return
    }

    // 获取初始会话
    const { data: { session } } = await supabase.auth.getSession()
    setSession(session)
    setUser(session?.user ?? null)
    if (session?.user) {
      fetchProfile(session.user.id)
    }
    setLoading(false)

    // 监听认证状态变化
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setProfile(null)
      }
    })

    return () => subscription.unsubscribe()
  }

  const fetchProfile = async (userId: string) => {
    if (!supabase) return
    
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    
    if (!error && data) {
      setProfile(data)
    }
  }

  // 本地模式注册
  const localSignUp = async (email: string, password: string, childInfo: { name: string; age: number; grade: string }) => {
    try {
      const userId = `local_${Date.now()}`
      const newUser: LocalUser = { id: userId, email }
      const newProfile: UserProfile = {
        id: userId,
        email,
        child_name: childInfo.name,
        child_age: childInfo.age,
        child_grade: childInfo.grade,
        created_at: new Date().toISOString(),
      }

      // 检查是否已存在
      const existingUsers = JSON.parse(localStorage.getItem('kidreading_all_users') || '[]')
      if (existingUsers.some((u: any) => u.email === email)) {
        throw new Error('该邮箱已注册')
      }

      // 保存用户（带密码哈希）
      existingUsers.push({ email, passwordHash: btoa(password), userId })
      localStorage.setItem('kidreading_all_users', JSON.stringify(existingUsers))

      // 保存当前用户
      localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(newUser))
      localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(newProfile))
      localStorage.setItem(LOCAL_STORAGE_KEYS.ASSESSMENTS, JSON.stringify([]))

      setUser(newUser)
      setProfile(newProfile)

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  // 本地模式登录
  const localSignIn = async (email: string, password: string) => {
    try {
      const existingUsers = JSON.parse(localStorage.getItem('kidreading_all_users') || '[]')
      const userRecord = existingUsers.find((u: any) => u.email === email)

      if (!userRecord) {
        throw new Error('用户不存在')
      }

      if (btoa(password) !== userRecord.passwordHash) {
        throw new Error('密码错误')
      }

      // 加载用户数据
      const savedProfile = localStorage.getItem(`kidreading_profile_${userRecord.userId}`) 
        || localStorage.getItem(LOCAL_STORAGE_KEYS.PROFILE)
      
      const newUser: LocalUser = { id: userRecord.userId, email }
      localStorage.setItem(LOCAL_STORAGE_KEYS.USER, JSON.stringify(newUser))
      
      setUser(newUser)
      if (savedProfile) {
        setProfile(JSON.parse(savedProfile))
      }

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const signUp = async (email: string, password: string, childInfo: { name: string; age: number; grade: string }) => {
    if (isLocalMode) {
      return localSignUp(email, password, childInfo)
    }

    if (!supabase) {
      return { error: new Error('Supabase 未配置') }
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      })

      if (error) throw error

      if (data.user) {
        // 创建用户资料
        const { error: profileError } = await supabase
          .from('profiles')
          .insert({
            id: data.user.id,
            email,
            child_name: childInfo.name,
            child_age: childInfo.age,
            child_grade: childInfo.grade,
          })

        if (profileError) throw profileError

        // 初始化阅读进度
        await supabase
          .from('reading_progress')
          .insert({
            user_id: data.user.id,
            books_read: 0,
            total_reading_time: 0,
            current_streak: 0,
          })
      }

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const signIn = async (email: string, password: string) => {
    if (isLocalMode) {
      return localSignIn(email, password)
    }

    if (!supabase) {
      return { error: new Error('Supabase 未配置') }
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })
      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const signOut = async () => {
    if (isLocalMode) {
      localStorage.removeItem(LOCAL_STORAGE_KEYS.USER)
      setUser(null)
      setProfile(null)
      return
    }

    if (supabase) {
      await supabase.auth.signOut()
    }
    setProfile(null)
  }

  const updateProfile = async (data: Partial<UserProfile>) => {
    try {
      if (!user) throw new Error('未登录')

      if (isLocalMode) {
        const newProfile = { ...profile, ...data } as UserProfile
        localStorage.setItem(LOCAL_STORAGE_KEYS.PROFILE, JSON.stringify(newProfile))
        localStorage.setItem(`kidreading_profile_${user.id}`, JSON.stringify(newProfile))
        setProfile(newProfile)
        return { error: null }
      }

      if (!supabase) {
        return { error: new Error('Supabase 未配置') }
      }
      
      const { error } = await supabase
        .from('profiles')
        .update(data)
        .eq('id', user.id)

      if (error) throw error

      setProfile(prev => prev ? { ...prev, ...data } : null)
      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const saveAssessment = async (assessment: Omit<AssessmentRecord, 'id' | 'user_id' | 'created_at'>) => {
    try {
      if (!user) throw new Error('未登录')

      if (isLocalMode) {
        const existingAssessments = JSON.parse(
          localStorage.getItem(LOCAL_STORAGE_KEYS.ASSESSMENTS) || '[]'
        )
        const newAssessment: AssessmentRecord = {
          id: `assessment_${Date.now()}`,
          user_id: user.id,
          created_at: new Date().toISOString(),
          ...assessment,
        }
        existingAssessments.unshift(newAssessment)
        localStorage.setItem(LOCAL_STORAGE_KEYS.ASSESSMENTS, JSON.stringify(existingAssessments))
        return { error: null }
      }

      if (!supabase) {
        return { error: new Error('Supabase 未配置') }
      }

      const { error } = await supabase
        .from('assessment_records')
        .insert({
          user_id: user.id,
          ...assessment,
        })

      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  const getAssessmentHistory = async (): Promise<AssessmentRecord[]> => {
    if (!user) return []

    if (isLocalMode) {
      try {
        return JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEYS.ASSESSMENTS) || '[]')
      } catch {
        return []
      }
    }

    if (!supabase) return []

    const { data, error } = await supabase
      .from('assessment_records')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('获取评估历史失败:', error)
      return []
    }

    return data || []
  }

  const getReadingProgress = async (): Promise<ReadingProgress | null> => {
    if (!user) return null

    if (isLocalMode) {
      try {
        const progress = localStorage.getItem(LOCAL_STORAGE_KEYS.PROGRESS)
        return progress ? JSON.parse(progress) : null
      } catch {
        return null
      }
    }

    if (!supabase) return null

    const { data, error } = await supabase
      .from('reading_progress')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (error) {
      console.error('获取阅读进度失败:', error)
      return null
    }

    return data
  }

  const updateReadingProgress = async (data: Partial<ReadingProgress>) => {
    try {
      if (!user) throw new Error('未登录')

      if (isLocalMode) {
        const existingProgress = JSON.parse(
          localStorage.getItem(LOCAL_STORAGE_KEYS.PROGRESS) || '{}'
        )
        const newProgress = { ...existingProgress, ...data, updated_at: new Date().toISOString() }
        localStorage.setItem(LOCAL_STORAGE_KEYS.PROGRESS, JSON.stringify(newProgress))
        return { error: null }
      }

      if (!supabase) {
        return { error: new Error('Supabase 未配置') }
      }

      const { error } = await supabase
        .from('reading_progress')
        .update({ ...data, updated_at: new Date().toISOString() })
        .eq('user_id', user.id)

      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  }

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      loading,
      isLocalMode,
      signUp,
      signIn,
      signOut,
      updateProfile,
      saveAssessment,
      getAssessmentHistory,
      getReadingProgress,
      updateReadingProgress,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
