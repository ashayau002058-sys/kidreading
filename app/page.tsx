"use client"

import React, { useState, useEffect } from 'react'
import { 
  BookOpen, 
  Target, 
  TrendingUp, 
  Clock, 
  Star, 
  ChevronRight,
  Play,
  CheckCircle2,
  BarChart3,
  Calendar,
  Sparkles,
  Brain,
  Eye,
  MessageSquare,
  Lightbulb,
  Award,
  LogOut,
  History,
  User
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useAuth } from '@/contexts/AuthContext'
import AuthPage from '@/components/AuthPage'
import { AssessmentRecord } from '@/lib/supabase'

// 默认数据
const defaultReadingAbilities = [
  { name: "识字能力", score: 0, icon: Eye, color: "primary", key: "literacy" },
  { name: "阅读流利度", score: 0, icon: BookOpen, color: "secondary", key: "fluency" },
  { name: "阅读理解", score: 0, icon: Brain, color: "accent", key: "comprehension" },
  { name: "词汇量", score: 0, icon: MessageSquare, color: "success", key: "vocabulary" },
  { name: "推理能力", score: 0, icon: Lightbulb, color: "warning", key: "reasoning" },
]

const readingPlan = [
  { id: 1, title: "《小王子》第三章", type: "必读", duration: 20, completed: true },
  { id: 2, title: "识字练习 - 常用字50个", type: "练习", duration: 15, completed: true },
  { id: 3, title: "阅读理解 - 故事续写", type: "训练", duration: 25, completed: false },
  { id: 4, title: "《格林童话》选读", type: "拓展", duration: 30, completed: false },
]

const achievements = [
  { icon: "🏆", title: "阅读先锋", desc: "连续阅读7天" },
  { icon: "📚", title: "书虫达人", desc: "完成20本书" },
  { icon: "⭐", title: "理解之星", desc: "理解测试满分" },
]

export default function HomePage() {
  const { user, profile, loading, signOut, saveAssessment, getAssessmentHistory, isLocalMode } = useAuth()
  
  const [activeTab, setActiveTab] = useState("dashboard")
  const [showAssessment, setShowAssessment] = useState(false)
  const [currentQuestion, setCurrentQuestion] = useState(0)
  const [assessmentAnswers, setAssessmentAnswers] = useState<number[]>([])
  const [assessmentComplete, setAssessmentComplete] = useState(false)
  const [savingAssessment, setSavingAssessment] = useState(false)
  const [assessmentHistory, setAssessmentHistory] = useState<AssessmentRecord[]>([])
  const [readingAbilities, setReadingAbilities] = useState(defaultReadingAbilities)
  const [showHistory, setShowHistory] = useState(false)

  // 加载评估历史
  useEffect(() => {
    if (user) {
      loadAssessmentHistory()
    }
  }, [user])

  const loadAssessmentHistory = async () => {
    const history = await getAssessmentHistory()
    setAssessmentHistory(history)
    
    // 如果有历史记录，更新能力分数
    if (history.length > 0) {
      const latest = history[0]
      setReadingAbilities([
        { name: "识字能力", score: latest.literacy_score || 0, icon: Eye, color: "primary", key: "literacy" },
        { name: "阅读流利度", score: latest.fluency_score || 0, icon: BookOpen, color: "secondary", key: "fluency" },
        { name: "阅读理解", score: latest.comprehension_score || 0, icon: Brain, color: "accent", key: "comprehension" },
        { name: "词汇量", score: latest.vocabulary_score || 0, icon: MessageSquare, color: "success", key: "vocabulary" },
        { name: "推理能力", score: latest.reasoning_score || 0, icon: Lightbulb, color: "warning", key: "reasoning" },
      ])
    }
  }

  // 评估问题
  const assessmentQuestions = [
    {
      type: "识字",
      abilityKey: "literacy",
      question: "请选择「明亮」的正确读音",
      options: ["míng liàng", "míng làng", "mín liàng", "míng liang"],
      correct: 0
    },
    {
      type: "理解",
      abilityKey: "comprehension",
      question: "小红花开了，小蜜蜂飞来了。这句话主要在说什么？",
      options: ["小红花很美", "蜜蜂喜欢花", "春天来了", "花和蜜蜂的关系"],
      correct: 3
    },
    {
      type: "词汇",
      abilityKey: "vocabulary",
      question: "「高兴」的反义词是什么？",
      options: ["开心", "快乐", "难过", "激动"],
      correct: 2
    },
    {
      type: "推理",
      abilityKey: "reasoning",
      question: "小明比小红高，小红比小华高，那么谁最矮？",
      options: ["小明", "小红", "小华", "无法判断"],
      correct: 2
    },
    {
      type: "流利度",
      abilityKey: "fluency",
      question: "下面哪个句子读起来最通顺？",
      options: [
        "我昨天去了公园玩",
        "昨天我去公园玩了",
        "去公园我昨天玩了",
        "公园我昨天去玩了"
      ],
      correct: 1
    }
  ]

  const handleAnswer = (answerIndex: number) => {
    const newAnswers = [...assessmentAnswers, answerIndex]
    setAssessmentAnswers(newAnswers)
    
    if (currentQuestion < assessmentQuestions.length - 1) {
      setCurrentQuestion(currentQuestion + 1)
    } else {
      setAssessmentComplete(true)
      // 自动保存评估结果
      saveAssessmentResult(newAnswers)
    }
  }

  const calculateScores = (answers: number[]) => {
    const scores: Record<string, number> = {
      literacy: 0,
      fluency: 0,
      comprehension: 0,
      vocabulary: 0,
      reasoning: 0
    }
    
    answers.forEach((answer, index) => {
      const question = assessmentQuestions[index]
      if (answer === question.correct) {
        scores[question.abilityKey] = 100
      } else {
        scores[question.abilityKey] = Math.floor(Math.random() * 40 + 40) // 40-80分
      }
    })
    
    return scores
  }

  const calculateScore = () => {
    let correct = 0
    assessmentAnswers.forEach((answer, index) => {
      if (answer === assessmentQuestions[index].correct) {
        correct++
      }
    })
    return Math.round((correct / assessmentQuestions.length) * 100)
  }

  const saveAssessmentResult = async (answers: number[]) => {
    setSavingAssessment(true)
    const scores = calculateScores(answers)
    const totalScore = Math.round(
      (scores.literacy + scores.fluency + scores.comprehension + scores.vocabulary + scores.reasoning) / 5
    )
    
    const { error } = await saveAssessment({
      score: totalScore,
      literacy_score: scores.literacy,
      fluency_score: scores.fluency,
      comprehension_score: scores.comprehension,
      vocabulary_score: scores.vocabulary,
      reasoning_score: scores.reasoning,
      answers: answers,
    })
    
    if (!error) {
      await loadAssessmentHistory()
    }
    
    setSavingAssessment(false)
  }

  const resetAssessment = () => {
    setShowAssessment(false)
    setCurrentQuestion(0)
    setAssessmentAnswers([])
    setAssessmentComplete(false)
  }

  const getOverallScore = () => {
    if (assessmentHistory.length === 0) return 0
    return assessmentHistory[0].score
  }

  const getScoreChange = () => {
    if (assessmentHistory.length < 2) return 0
    return assessmentHistory[0].score - assessmentHistory[1].score
  }

  // Loading 状态
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <BookOpen className="w-12 h-12 text-primary mx-auto mb-4 animate-pulse" />
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  // 未登录显示登录页
  if (!user) {
    return <AuthPage />
  }

  // 获取孩子数据
  const childData = {
    name: profile?.child_name || "小朋友",
    age: profile?.child_age || 8,
    grade: profile?.child_grade || "三年级",
    avatar: "🧒",
    totalBooks: 23,
    currentStreak: 7,
    totalReadingTime: 1260,
    level: getOverallScore() >= 80 ? "阅读小达人" : getOverallScore() >= 60 ? "阅读小能手" : "阅读新手"
  }

  // 渲染仪表盘
  const renderDashboard = () => (
    <div className="space-y-6 animate-fade-in">
      {/* 欢迎区域 */}
      <div className="gradient-hero rounded-3xl p-8 relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-4 mb-4">
            <div className="text-6xl">{childData.avatar}</div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">
                你好，{childData.name}！
              </h1>
              <p className="text-muted-foreground mt-1">
                {childData.grade} · {childData.level}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-card/80 backdrop-blur rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-primary">{childData.totalBooks}</div>
              <div className="text-sm text-muted-foreground">已读书籍</div>
            </div>
            <div className="bg-card/80 backdrop-blur rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-secondary">{childData.currentStreak}</div>
              <div className="text-sm text-muted-foreground">连续天数</div>
            </div>
            <div className="bg-card/80 backdrop-blur rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-accent">{Math.round(childData.totalReadingTime / 60)}h</div>
              <div className="text-sm text-muted-foreground">阅读时长</div>
            </div>
            <div className="bg-card/80 backdrop-blur rounded-xl p-4 text-center">
              <div className="text-2xl font-bold text-success">{getOverallScore() || '--'}</div>
              <div className="text-sm text-muted-foreground">综合能力</div>
            </div>
          </div>
        </div>
        <div className="absolute -right-10 -bottom-10 text-[200px] opacity-5">📚</div>
      </div>

      {/* 快捷操作 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card 
          className="cursor-pointer hover:border-primary/50 transition-all group"
          onClick={() => setShowAssessment(true)}
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl gradient-primary flex items-center justify-center text-primary-foreground group-hover:scale-110 transition-transform">
              <Target className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg">开始评估</h3>
              <p className="text-sm text-muted-foreground">测试当前阅读能力</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:border-secondary/50 transition-all group"
          onClick={() => setActiveTab("plan")}
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl gradient-secondary flex items-center justify-center text-secondary-foreground group-hover:scale-110 transition-transform">
              <Calendar className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg">今日计划</h3>
              <p className="text-sm text-muted-foreground">2/4 已完成</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-secondary transition-colors" />
          </CardContent>
        </Card>

        <Card 
          className="cursor-pointer hover:border-accent/50 transition-all group"
          onClick={() => setActiveTab("progress")}
        >
          <CardContent className="p-6 flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl gradient-accent flex items-center justify-center text-accent-foreground group-hover:scale-110 transition-transform">
              <TrendingUp className="w-7 h-7" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-lg">查看进度</h3>
              <p className="text-sm text-muted-foreground">
                {getScoreChange() > 0 ? `本月提升 +${getScoreChange()}%` : '开始你的第一次评估'}
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-accent transition-colors" />
          </CardContent>
        </Card>
      </div>

      {/* 能力概览 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            阅读能力概览
          </CardTitle>
          <CardDescription>
            {assessmentHistory.length > 0 
              ? `基于最近一次评估结果 (${new Date(assessmentHistory[0].created_at).toLocaleDateString('zh-CN')})`
              : '完成评估后查看能力分析'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {readingAbilities.map((ability) => (
              <div key={ability.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ability.icon className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">{ability.name}</span>
                  </div>
                  <span className="text-sm font-bold">{ability.score || '--'}分</span>
                </div>
                <Progress 
                  value={ability.score} 
                  variant={ability.color as "default" | "success" | "warning" | "accent"}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 成就展示 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-accent" />
            我的成就
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {achievements.map((achievement, index) => (
              <div 
                key={index}
                className="text-center p-4 rounded-xl bg-muted/50 hover:bg-muted transition-colors"
              >
                <div className="text-4xl mb-2">{achievement.icon}</div>
                <div className="font-medium text-sm">{achievement.title}</div>
                <div className="text-xs text-muted-foreground mt-1">{achievement.desc}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )

  // 渲染阅读计划
  const renderPlan = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">今日阅读计划</h2>
          <p className="text-muted-foreground">完成今日任务，保持阅读习惯</p>
        </div>
        <Badge variant="secondary" className="text-base px-4 py-2">
          <Clock className="w-4 h-4 mr-2" />
          预计 90 分钟
        </Badge>
      </div>

      <div className="space-y-4">
        {readingPlan.map((item, index) => (
          <Card 
            key={item.id}
            className={`transition-all ${item.completed ? 'bg-success/5 border-success/30' : 'hover:border-primary/50'}`}
          >
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                  item.completed 
                    ? 'bg-success/20 text-success' 
                    : 'bg-muted text-muted-foreground'
                }`}>
                  {item.completed ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <span className="text-lg font-bold">{index + 1}</span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className={`font-semibold ${item.completed ? 'line-through text-muted-foreground' : ''}`}>
                      {item.title}
                    </h3>
                    <Badge variant={
                      item.type === "必读" ? "default" : 
                      item.type === "练习" ? "secondary" : 
                      item.type === "训练" ? "accent" : "outline"
                    }>
                      {item.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    <Clock className="w-3 h-3 inline mr-1" />
                    {item.duration} 分钟
                  </p>
                </div>
                {!item.completed && (
                  <Button variant="gradient" size="lg">
                    <Play className="w-4 h-4 mr-2" />
                    开始
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-dashed">
        <CardContent className="p-8 text-center">
          <Sparkles className="w-12 h-12 mx-auto text-primary mb-4" />
          <h3 className="text-lg font-semibold mb-2">想要更多阅读内容？</h3>
          <p className="text-muted-foreground mb-4">
            系统会根据你的能力和兴趣推荐更多适合的读物
          </p>
          <Button variant="outline">浏览推荐书单</Button>
        </CardContent>
      </Card>
    </div>
  )

  // 渲染进度追踪
  const renderProgress = () => (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">能力成长追踪</h2>
          <p className="text-muted-foreground">查看阅读能力的提升趋势</p>
        </div>
        <Button variant="outline" onClick={() => setShowHistory(true)}>
          <History className="w-4 h-4 mr-2" />
          评估历史
        </Button>
      </div>

      {/* 综合能力趋势图 */}
      <Card>
        <CardHeader>
          <CardTitle>综合能力趋势</CardTitle>
          <CardDescription>
            {assessmentHistory.length > 0 
              ? `共完成 ${assessmentHistory.length} 次评估`
              : '完成评估后查看趋势'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {assessmentHistory.length > 0 ? (
            <>
              <div className="h-64 flex items-end justify-between gap-4 px-4">
                {assessmentHistory.slice(0, 6).reverse().map((item, index) => (
                  <div key={item.id} className="flex-1 flex flex-col items-center gap-2">
                    <div 
                      className="w-full gradient-primary rounded-t-lg transition-all duration-500 hover:opacity-80"
                      style={{ height: `${(item.score / 100) * 200}px` }}
                    />
                    <span className="text-xs text-muted-foreground">
                      {new Date(item.created_at).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-6 mt-6 pt-4 border-t">
                <div className="text-center">
                  <div className={`text-3xl font-bold ${getScoreChange() >= 0 ? 'text-success' : 'text-destructive'}`}>
                    {getScoreChange() >= 0 ? '+' : ''}{getScoreChange()}
                  </div>
                  <div className="text-sm text-muted-foreground">分数变化</div>
                </div>
                <div className="w-px h-12 bg-border" />
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary">{getOverallScore()}</div>
                  <div className="text-sm text-muted-foreground">当前分数</div>
                </div>
                <div className="w-px h-12 bg-border" />
                <div className="text-center">
                  <div className="text-3xl font-bold text-accent">100</div>
                  <div className="text-sm text-muted-foreground">目标分数</div>
                </div>
              </div>
            </>
          ) : (
            <div className="h-64 flex items-center justify-center">
              <div className="text-center">
                <Target className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
                <p className="text-muted-foreground">完成第一次评估后查看趋势图</p>
                <Button variant="gradient" className="mt-4" onClick={() => setShowAssessment(true)}>
                  开始首次评估
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 各项能力对比 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {readingAbilities.map((ability) => (
          <Card key={ability.name}>
            <CardContent className="p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center bg-muted`}>
                  <ability.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">{ability.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {ability.score > 0 ? (
                      <span className="text-success">已评估</span>
                    ) : (
                      <span>待评估</span>
                    )}
                  </p>
                </div>
                <div className="ml-auto text-2xl font-bold">{ability.score || '--'}</div>
              </div>
              <Progress value={ability.score} variant={ability.color as "default" | "success" | "warning" | "accent"} />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 下次评估提醒 */}
      <Card className="gradient-hero border-0">
        <CardContent className="p-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Calendar className="w-8 h-8 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-lg">定期评估建议</h3>
            <p className="text-muted-foreground">建议每周进行一次评估，追踪能力提升</p>
          </div>
          <Button variant="gradient" onClick={() => setShowAssessment(true)}>
            立即评估
          </Button>
        </CardContent>
      </Card>
    </div>
  )

  // 渲染评估界面
  const renderAssessment = () => {
    if (assessmentComplete) {
      const score = calculateScore()
      return (
        <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg animate-scale-in">
            <CardContent className="p-8 text-center">
              <div className="text-6xl mb-4">
                {score >= 80 ? "🎉" : score >= 60 ? "👍" : "💪"}
              </div>
              <h2 className="text-2xl font-bold mb-2">评估完成！</h2>
              <p className="text-muted-foreground mb-6">
                本次评估得分
              </p>
              <div className="text-6xl font-bold text-gradient mb-6">{score}</div>
              <div className="space-y-3 text-left bg-muted/50 rounded-xl p-4 mb-6">
                <p className="text-sm">
                  <span className="font-medium">评估建议：</span>
                  {score >= 80 
                    ? "表现优秀！继续保持，可以挑战更高难度的阅读材料。" 
                    : score >= 60 
                    ? "表现良好！建议多做阅读理解和推理能力的训练。"
                    : "还需努力！建议从基础的识字和流利度开始加强训练。"
                  }
                </p>
                {savingAssessment && (
                  <p className="text-sm text-muted-foreground">正在保存评估结果...</p>
                )}
                {!savingAssessment && user && (
                  <p className="text-sm text-success">
                    评估结果已自动保存{isLocalMode ? '到本地' : '到云端'}
                  </p>
                )}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1" onClick={resetAssessment}>
                  返回首页
                </Button>
                <Button variant="gradient" className="flex-1" onClick={() => {
                  resetAssessment()
                  setActiveTab("plan")
                }}>
                  查看训练计划
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }

    const question = assessmentQuestions[currentQuestion]
    return (
      <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl animate-scale-in">
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <Badge variant="secondary">{question.type}能力</Badge>
              <span className="text-sm text-muted-foreground">
                {currentQuestion + 1} / {assessmentQuestions.length}
              </span>
            </div>
            <Progress 
              value={(currentQuestion + 1) / assessmentQuestions.length * 100} 
              className="h-2"
            />
          </CardHeader>
          <CardContent className="p-8">
            <h2 className="text-xl font-semibold mb-6">{question.question}</h2>
            <div className="space-y-3">
              {question.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleAnswer(index)}
                  className="w-full p-4 text-left rounded-xl border-2 border-muted hover:border-primary hover:bg-primary/5 transition-all"
                >
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-muted text-sm font-medium mr-3">
                    {String.fromCharCode(65 + index)}
                  </span>
                  {option}
                </button>
              ))}
            </div>
            <Button 
              variant="ghost" 
              className="mt-6 w-full"
              onClick={resetAssessment}
            >
              取消评估
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // 渲染评估历史弹窗
  const renderHistoryModal = () => (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl max-h-[80vh] overflow-hidden animate-scale-in">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="w-5 h-5" />
            评估历史记录
          </CardTitle>
          <CardDescription>
            共 {assessmentHistory.length} 条评估记录
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-y-auto max-h-[50vh]">
          {assessmentHistory.length > 0 ? (
            <div className="space-y-3">
              {assessmentHistory.map((record, index) => (
                <div 
                  key={record.id}
                  className="p-4 rounded-xl border bg-card hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-muted-foreground">
                      {new Date(record.created_at).toLocaleString('zh-CN')}
                    </span>
                    <Badge variant={record.score >= 80 ? 'success' : record.score >= 60 ? 'secondary' : 'outline'}>
                      {record.score} 分
                    </Badge>
                  </div>
                  <div className="grid grid-cols-5 gap-2 text-xs">
                    <div className="text-center p-2 rounded bg-muted/50">
                      <div className="font-medium">{record.literacy_score}</div>
                      <div className="text-muted-foreground">识字</div>
                    </div>
                    <div className="text-center p-2 rounded bg-muted/50">
                      <div className="font-medium">{record.fluency_score}</div>
                      <div className="text-muted-foreground">流利度</div>
                    </div>
                    <div className="text-center p-2 rounded bg-muted/50">
                      <div className="font-medium">{record.comprehension_score}</div>
                      <div className="text-muted-foreground">理解</div>
                    </div>
                    <div className="text-center p-2 rounded bg-muted/50">
                      <div className="font-medium">{record.vocabulary_score}</div>
                      <div className="text-muted-foreground">词汇</div>
                    </div>
                    <div className="text-center p-2 rounded bg-muted/50">
                      <div className="font-medium">{record.reasoning_score}</div>
                      <div className="text-muted-foreground">推理</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Target className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
              <p className="text-muted-foreground">暂无评估记录</p>
            </div>
          )}
        </CardContent>
        <div className="p-6 pt-0">
          <Button variant="outline" className="w-full" onClick={() => setShowHistory(false)}>
            关闭
          </Button>
        </div>
      </Card>
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      {/* 导航栏 */}
      <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-8 h-8 text-primary" />
            <span className="text-xl font-bold">童阅慧</span>
          </div>
          <nav>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList>
                <TabsTrigger value="dashboard">首页</TabsTrigger>
                <TabsTrigger value="plan">阅读计划</TabsTrigger>
                <TabsTrigger value="progress">能力追踪</TabsTrigger>
              </TabsList>
            </Tabs>
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" title={profile?.email || ''}>
              <User className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={signOut} title="退出登录">
              <LogOut className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="container mx-auto px-4 py-8">
        {activeTab === "dashboard" && renderDashboard()}
        {activeTab === "plan" && renderPlan()}
        {activeTab === "progress" && renderProgress()}
      </main>

      {/* 评估弹窗 */}
      {showAssessment && renderAssessment()}
      
      {/* 历史记录弹窗 */}
      {showHistory && renderHistoryModal()}
    </div>
  )
}
