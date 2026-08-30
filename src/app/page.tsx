'use client'

import React, { useEffect, useCallback, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { useAppStore, calcGoalProgress, getDeadlineStatus, getMemberProgress, getLeaderboard, getDashboardStats } from '@/lib/store'
import type { Task, Goal, AppNotification, ActivityLog, User, Category, TaskChecklist, Comment, Attachment, MemberProgress as MemberProgressType, LeaderboardEntry, ReportData, GoalTemplate, TaskPriority, TaskStatus, GoalTimeframe, Notice, NoticePriority, Meeting } from '@/lib/types'
import { PRIORITY_CONFIG, STATUS_CONFIG, DEFAULT_CATEGORIES, GOAL_TEMPLATES_DATA, NOTICE_PRIORITY_CONFIG } from '@/lib/types'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import {
 LayoutDashboard, Target, ListTodo, Users, BarChart3, Activity, Bell, Search, Filter,
 Plus, Moon, Sun, LogOut, Menu, X, ChevronRight, Clock, Calendar, CheckCircle2,
 Circle, AlertTriangle, TrendingUp, Trophy, Flame, Send, Paperclip, XCircle,
 FileText, Download, RefreshCw, ArrowUpRight, UserPlus, Edit, Trash2, Eye,
 MessageSquare, Tag, Zap, ChevronDown, ChevronUp, MoreVertical, Star, Award,
 Timer, Copy, Check, PlayCircle, PauseCircle, GripVertical, CalendarDays,
 Megaphone, Code, Palette, Briefcase, StickyNote, Upload, Image, File,
 Link as LinkIcon, ExternalLink, ArrowLeft, CheckCheck, ListChecks,
 Sparkles, Rocket, Flag, LayoutGrid, ZapIcon, TargetIcon, RotateCcw, PanelLeftClose, Crown, LogIn,
 MegaphoneIcon, Video, SparkleIcon, Pencil
} from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { format, formatDistanceToNow, isAfter, isBefore, addDays, differenceInDays, startOfDay, isToday, isYesterday, parseISO } from 'date-fns'
import { toast } from 'sonner'

// ===================== API HELPERS =====================
const API = {
 get: (url: string) => fetch(url).then(r => r.json()),
 post: (url: string, body: any) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => {
  if (!r.ok) return r.json().then(d => { throw d })
  return r.json()
 }),
 put: (url: string, body: any) => fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => {
  if (!r.ok) return r.json().then(d => { throw d })
  return r.json()
 }),
 del: (url: string) => fetch(url, { method: 'DELETE' }).then(r => r.json()),
}

// ===================== LOGIN SCREEN =====================
const ROLE_LABELS: Record<string, string> = {
  MANAGER: 'Manager & Co-Founder',
  OPERATIONS_LEAD: 'Ops Lead',
  DEVELOPER: 'Developer',
}

const roleLabel = (role: string) => ROLE_LABELS[role] || role.replace('_', ' ')

function LoginScreen() {
 const { setCurrentUser, setUsers, users } = useAppStore()
 const [loading, setLoading] = useState(false)
 const [selectedUser, setSelectedUser] = useState<User | null>(null)
 const [password, setPassword] = useState('')
 const [loginError, setLoginError] = useState('')

 useEffect(() => {
  API.get('/api/auth').then((data) => {
   if (Array.isArray(data) && data.length === 0) {
    // No users found - auto-seed on first visit (needed for Vercel)
    API.post('/api/seed', {}).then(() => {
     API.get('/api/auth').then(setUsers).catch(() => {})
    }).catch(() => {})
   } else {
    setUsers(data)
   }
  }).catch(() => {})
 }, [])

 const handleSeedAndLoad = async () => {
 setLoading(true)
 try {
 await API.post('/api/seed', {})
 const usersData = await API.get('/api/auth')
 setUsers(usersData)
 toast.success('Database ready! Select your account to login.')
 } catch (e) {
 toast.error('Failed to initialize')
 }
 setLoading(false)
 }

 const handleLogin = async () => {
 if (!selectedUser || !password.trim()) return
 setLoading(true)
 setLoginError('')
 try {
 const user = await API.post('/api/auth', { email: selectedUser.email, password: password.trim() })
 setCurrentUser(user)
 toast.success(`Welcome, ${user.name}!`)
 } catch (err) {
 const msg = (err as any)?.error || 'Login failed'
 setLoginError(msg === 'Wrong password' ? 'Wrong password! Try again.' : msg)
 }
 setLoading(false)
 }

 const handleKeyDown = (e: React.KeyboardEvent) => {
 if (e.key === 'Enter') handleLogin()
 if (e.key === 'Escape') { setSelectedUser(null); setPassword(''); setLoginError('') }
 }

 const roleConfig: Record<string, { icon: React.ReactNode; color: string; desc: string }> = {
 MANAGER: { icon: <Crown size={24} />, color: 'from-orange-500 to-red-500', desc: 'Co-Founder & Face of Banaras Ghumo' },
 OPERATIONS_LEAD: { icon: <Megaphone size={24} />, color: 'from-purple-500 to-pink-500', desc: 'Social media & website management' },
 DEVELOPER: { icon: <Code size={24} />, color: 'from-emerald-500 to-teal-500', desc: 'Main coder, build & ship features' },
 }

 // Password entry screen
 if (selectedUser) {
 const cfg = roleConfig[selectedUser.role] || { icon: <Users size={24} />, color: 'from-gray-500 to-gray-600', desc: 'Team member' }
 return (
 <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
  <div className="w-full max-w-md">
   <div className="text-center mb-8">
    <div className="inline-flex items-center gap-3 mb-4">
     <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-orange-500/25">BG</div>
     <div className="text-left">
      <h1 className="text-3xl font-bold tracking-tight">Banaras Ghumo</h1>
      <p className="text-sm text-muted-foreground">Team Project Dashboard</p>
     </div>
    </div>
   </div>
   <Card className="border-border/50 shadow-xl">
    <CardContent className="p-6">
     <div className="flex items-center gap-4 mb-6">
      <button onClick={() => { setSelectedUser(null); setPassword(''); setLoginError('') }} className="p-1.5 rounded-lg hover:bg-muted transition-colors">
       <ArrowLeft size={18} />
      </button>
      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${cfg.color} flex items-center justify-center text-white shadow-md`}>
       {cfg.icon}
      </div>
      <div>
       <h2 className="font-semibold text-lg">{selectedUser.name}</h2>
       <p className="text-xs text-muted-foreground">{roleLabel(selectedUser.role)}</p>
      </div>
     </div>
     <div className="space-y-3">
      <div className="space-y-2">
       <Label htmlFor="login-pw">Enter Password</Label>
       <div className="relative">
        <Input id="login-pw" type="password" placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={handleKeyDown} disabled={loading} autoFocus className="h-12 text-base pr-10" />
        {password && <button type="button" onClick={() => setPassword('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"><XCircle size={16} /></button>}
       </div>
      </div>
      {loginError && <p className="text-sm text-red-500 flex items-center gap-1.5"><AlertTriangle size={14} /> {loginError}</p>}
      <Button onClick={handleLogin} disabled={loading || !password.trim()} className="w-full h-12 text-base gap-2">
       {loading ? <><RefreshCw size={16} className="animate-spin" /> Verifying...</> : <><LogIn size={16} /> Login</>}
      </Button>
     </div>
    </CardContent>
   </Card>
   <p className="text-center text-xs text-muted-foreground mt-6">Banaras Ghumo &copy; {new Date().getFullYear()}</p>
  </div>
 </div>
 )
 }

 // User selection screen
 return (
 <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50/30 to-amber-50/20 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex items-center justify-center p-4">
  <div className="w-full max-w-2xl">
   <div className="text-center mb-8">
    <div className="inline-flex items-center gap-3 mb-4">
     <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg shadow-orange-500/25">BG</div>
     <div className="text-left">
      <h1 className="text-3xl font-bold tracking-tight">Banaras Ghumo</h1>
      <p className="text-sm text-muted-foreground">Team Project Dashboard</p>
     </div>
    </div>
    <p className="text-muted-foreground">Select your account to get started</p>
   </div>
   {users.length === 0 && (
    <div className="mb-6 text-center">
     <Button onClick={handleSeedAndLoad} disabled={loading} size="lg" className="gap-2">
      <Rocket size={18} /> Initialize Database & Load Team
     </Button>
    </div>
   )}
   <div className="grid gap-4">
    {users.map(user => {
     const cfg = roleConfig[user.role] || { icon: <Users size={24} />, color: 'from-gray-500 to-gray-600', desc: 'Team member' }
     return (
      <button key={user.id} onClick={() => { setSelectedUser(user); setPassword(''); setLoginError('') }} disabled={loading} className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-left transition-all hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5 disabled:opacity-50">
       <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${cfg.color} flex items-center justify-center text-white shadow-md`}>{cfg.icon}</div>
        <div className="flex-1 min-w-0">
         <div className="flex items-center gap-2">
          <h3 className="font-semibold text-lg">{user.name}</h3>
          <Badge variant="secondary" className="text-xs">{roleLabel(user.role)}</Badge>
         </div>
         <p className="text-sm text-muted-foreground">{cfg.desc}</p>
        </div>
        <ChevronRight className="text-muted-foreground group-hover:text-primary transition-colors" size={20} />
       </div>
       <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
     )
    })}
   </div>
  </div>
 </div>
 )
}

// ===================== HEADER =====================
function AppHeader() {
 const { currentUser, logout, notifications, unreadCount, markAllNotificationsRead, markNotificationRead, setSidebarOpen, sidebarOpen } = useAppStore()
 const { theme, setTheme } = useTheme()
 const [notifOpen, setNotifOpen] = useState(false)
 const unread = unreadCount()

 if (!currentUser) return null

 const isManager = currentUser.role === 'MANAGER' || currentUser.role === 'OPERATIONS_LEAD'

 return (
 <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md">
 <div className="flex h-14 items-center gap-2 px-4">
 <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
 <PanelLeftClose size={20} className={`hidden md:block transition-transform ${sidebarOpen ? '' : 'rotate-180'}`} />
 <Menu size={20} className="md:hidden" />
 </Button>

 <div className="flex items-center gap-2">
 <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white text-xs font-bold">BG</div>
 <span className="font-bold text-lg hidden sm:inline">Banaras Ghumo</span>
 </div>

 <div className="flex-1" />

 <TooltipProvider>
 <Tooltip>
 <TooltipTrigger asChild>
 <Button variant="ghost" size="icon" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
 <Sun size={18} className="rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
 <Moon size={18} className="absolute rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
 </Button>
 </TooltipTrigger>
 <TooltipContent>Toggle theme</TooltipContent>
 </Tooltip>
 </TooltipProvider>

 <div className="relative">
 <Button variant="ghost" size="icon" onClick={() => setNotifOpen(!notifOpen)} className="relative">
 <Bell size={18} />
 {unread > 0 && (
 <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">{unread}</span>
 )}
 </Button>

 {notifOpen && (
 <div className="absolute right-0 top-12 w-80 max-h-96 rounded-lg border bg-card shadow-lg z-50">
 <div className="flex items-center justify-between p-3 border-b">
 <h4 className="font-semibold text-sm">Notifications</h4>
 {unread > 0 && (
 <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => { markAllNotificationsRead(); API.put('/api/notifications/read-all', { userId: currentUser.id }) }}>
 Mark all read
 </Button>
 )}
 </div>
 <ScrollArea className="max-h-72">
 {notifications.length === 0 ? (
 <div className="p-6 text-center text-muted-foreground text-sm">No notifications</div>
 ) : (
 notifications.slice(0, 20).map(n => (
 <div key={n.id} className={`p-3 border-b last:border-0 text-sm cursor-pointer hover:bg-muted/50 transition-colors ${!n.isRead ? 'bg-primary/5' : ''}`} onClick={() => { markNotificationRead(n.id); API.put(`/api/notifications/${n.id}`, {}) }}>
 <p className={n.isRead ? 'text-muted-foreground' : ''}>{n.message}</p>
 <p className="text-xs text-muted-foreground mt-1">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</p>
 </div>
 ))
 )}
 </ScrollArea>
 </div>
 )}
 </div>

 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <Button variant="ghost" className="gap-2">
 <Avatar className="w-7 h-7">
 <AvatarFallback className="text-xs bg-gradient-to-br from-orange-500 to-red-500 text-white">
 {currentUser.name.split(' ').map(n => n[0]).join('')}
 </AvatarFallback>
 </Avatar>
 <span className="hidden sm:inline text-sm font-medium">{currentUser.name}</span>
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="end">
 <div className="px-2 py-1.5">
 <p className="text-sm font-medium">{currentUser.name}</p>
 <p className="text-xs text-muted-foreground">{roleLabel(currentUser.role)}</p>
 </div>
 <DropdownMenuSeparator />
 <DropdownMenuItem onClick={logout} className="text-red-500">
 <LogOut size={14} className="mr-2" /> Logout
 </DropdownMenuItem>
 </DropdownMenuContent>
 </DropdownMenu>
 </div>
 </header>
 )
}

// ===================== SIDEBAR =====================
const NAV_ITEMS = [
 { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
 { id: 'goals' as const, label: 'Goals', icon: Target },
 { id: 'tasks' as const, label: 'Tasks', icon: ListTodo },
 { id: 'meetings' as const, label: 'Meetings', icon: Video },
 { id: 'notices' as const, label: 'Notices', icon: MegaphoneIcon },
 { id: 'team' as const, label: 'Team', icon: Users },
 { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
 { id: 'activity' as const, label: 'Activity', icon: Activity },
]

function AppSidebar() {
 const { currentUser, activeView, setActiveView, sidebarOpen, setSidebarOpen, selectedGoalId, setSelectedGoalId } = useAppStore()
 if (!currentUser) return null

 const collapsed = !sidebarOpen

 return (
 <>
 {/* Mobile overlay */}
 {sidebarOpen && (
 <div
 className="fixed inset-0 z-40 bg-black/50 md:hidden"
 onClick={() => setSidebarOpen(false)}
 />
 )}

 {/* Mobile: fixed sliding drawer */}
 <aside
 className={[
 'fixed top-14 left-0 z-40 h-[calc(100vh-3.5rem)] w-64 border-r bg-card/50 backdrop-blur-sm transition-transform duration-200 ease-in-out md:hidden',
 sidebarOpen ? 'translate-x-0' : '-translate-x-full',
 ].join(' ')}
 >
 <ScrollArea className="h-full py-4">
 <nav className="space-y-1 px-3">
 {NAV_ITEMS.map(item => (
 <button
 key={item.id}
 onClick={() => { setActiveView(item.id); setSelectedGoalId(null); setSidebarOpen(false) }}
 className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${activeView === item.id ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}
 >
 <item.icon size={18} className="shrink-0" />
 <span>{item.label}</span>
 </button>
 ))}
 </nav>
 </ScrollArea>
 </aside>

 {/* Desktop: inline flex child that smoothly collapses to icons-only */}
 <aside
 className={`hidden md:flex flex-col shrink-0 border-r bg-card/50 backdrop-blur-sm h-[calc(100vh-3.5rem)] transition-all duration-300 ease-in-out ${collapsed ? 'w-[4.25rem]' : 'w-64'}`}
 >
 <ScrollArea className="flex-1 py-4">
 <nav className="space-y-1 px-2">
 {NAV_ITEMS.map(item => {
 const isActive = activeView === item.id
 return (
 <Tooltip key={item.id}>
 <TooltipTrigger asChild>
 <button
 onClick={() => { setActiveView(item.id); setSelectedGoalId(null) }}
 className={`w-full flex items-center rounded-lg py-2.5 text-sm font-medium transition-colors ${collapsed ? 'justify-center px-0' : 'gap-3 px-3'} ${isActive ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'}`}
 >
 <item.icon size={18} className="shrink-0" />
 {!collapsed && <span>{item.label}</span>}
 </button>
 </TooltipTrigger>
 {collapsed && (
 <TooltipContent side="right" sideOffset={8}>
 {item.label}
 </TooltipContent>
 )}
 </Tooltip>
 )
 })}
 </nav>
 </ScrollArea>

 {/* Collapse toggle at the bottom */}
 <div className="border-t p-2">
 <Button
 variant="ghost"
 size="icon"
 className="w-full h-9"
 onClick={() => setSidebarOpen(!sidebarOpen)}
 >
 <PanelLeftClose size={18} className={`transition-transform duration-300 ${collapsed ? 'rotate-180' : ''}`} />
 </Button>
 </div>
 </aside>
 </>
 )
}

// ===================== OVERALL PROGRESS BAR =====================
function OverallProgressBar({ goals, tasks }: { goals: Goal[]; tasks: Task[] }) {
 const stats = getDashboardStats(goals, tasks)
 return (
 <Card className="border-2 border-primary/10">
 <CardContent className="p-6">
 <div className="flex items-center justify-between mb-3">
 <div>
 <h3 className="font-semibold">Company Overall Progress</h3>
 <p className="text-sm text-muted-foreground">{stats.completedTasks} of {stats.totalTasks} tasks completed</p>
 </div>
 <span className="text-3xl font-bold text-primary">{stats.overallProgress}%</span>
 </div>
 <Progress value={stats.overallProgress} className="h-4" />
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
 <MiniStat icon={<Target size={14} />} label="Active Goals" value={stats.activeGoals} />
 <MiniStat icon={<CheckCircle2 size={14} />} label="Completed" value={stats.completedTasks} />
 <MiniStat icon={<PlayCircle size={14} />} label="In Progress" value={stats.inProgressTasks} />
 <MiniStat icon={<AlertTriangle size={14} />} label="Overdue" value={stats.overdueTasks} color="text-red-500" />
 </div>
 </CardContent>
 </Card>
 )
}

function MiniStat({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color?: string }) {
 return (
 <div className="flex items-center gap-2 text-sm">
 <span className={color || 'text-muted-foreground'}>{icon}</span>
 <span className="text-muted-foreground">{label}:</span>
 <span className={`font-semibold ${color || ''}`}>{value}</span>
 </div>
 )
}

// ===================== GOAL FORM =====================
function GoalForm({ onClose }: { onClose: () => void }) {
 const { currentUser, addGoal, addActivity } = useAppStore()
 const [title, setTitle] = useState('')
 const [description, setDescription] = useState('')
 const [timeframe, setTimeframe] = useState<GoalTimeframe>('WEEKLY')
 const [endDate, setEndDate] = useState('')
 const [templateId, setTemplateId] = useState('')
 const [loading, setLoading] = useState(false)
 const [templates, setTemplates] = useState<GoalTemplate[]>([])

 useEffect(() => {
 API.get('/api/templates').then(setTemplates).catch(() => {})
 }, [])

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault()
 if (!title.trim() || !currentUser) return
 setLoading(true)
 try {
 const goal = await API.post('/api/goals', {
 title, description, timeframe, endDate: endDate || null,
 createdById: currentUser.id, goalTemplateId: templateId && templateId !== '_none' ? templateId : null
 })
 addGoal(goal)
 addActivity({
 id: Date.now().toString(), action: 'GOAL_CREATED', description: `${currentUser.name} created goal: "${title}"`,
 userId: currentUser.id, goalId: goal.id, taskId: null, createdAt: new Date().toISOString(), user: currentUser
 })
 toast.success('Goal created!')
 onClose()
 } catch { toast.error('Failed to create goal') }
 setLoading(false)
 }

 return (
 <form onSubmit={handleSubmit} className="space-y-4">
 <div className="space-y-2">
 <Label>Goal Title</Label>
 <Input placeholder="e.g., Launch V1 & Publish 30 Reels" value={title} onChange={e => setTitle(e.target.value)} required />
 </div>
 <div className="space-y-2">
 <Label>Description</Label>
 <Textarea placeholder="Describe the goal..." value={description} onChange={e => setDescription(e.target.value)} rows={3} />
 </div>
 <div className="grid grid-cols-2 gap-3">
 <div className="space-y-2">
 <Label>Timeframe</Label>
 <Select value={timeframe} onValueChange={v => setTimeframe(v as GoalTimeframe)}>
 <SelectTrigger><SelectValue /></SelectTrigger>
 <SelectContent>
 <SelectItem value="WEEKLY">Weekly</SelectItem>
 <SelectItem value="MONTHLY">1-Month</SelectItem>
 <SelectItem value="CUSTOM">Custom</SelectItem>
 </SelectContent>
 </Select>
 </div>
 <div className="space-y-2">
 <Label>End Date</Label>
 <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
 </div>
 </div>
 {templates.length > 0 && (
 <div className="space-y-2">
 <Label>Quick Start from Template</Label>
 <Select value={templateId} onValueChange={setTemplateId}>
 <SelectTrigger><SelectValue placeholder="Choose a template..." /></SelectTrigger>
 <SelectContent>
 <SelectItem value="_none">No template</SelectItem>
 {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
 </SelectContent>
 </Select>
 </div>
 )}
 <div className="flex gap-2 justify-end">
 <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
 <Button type="submit" disabled={loading || !title.trim()}>{loading ? 'Creating...' : 'Create Goal'}</Button>
 </div>
 </form>
 )
}

// ===================== TASK FORM =====================
function TaskForm({ goalId, onClose }: { goalId: string; onClose: () => void }) {
 const { currentUser, users, categories, addTask, addActivity, tasks } = useAppStore()
 const [title, setTitle] = useState('')
 const [description, setDescription] = useState('')
 const [priority, setPriority] = useState<TaskPriority>('MEDIUM')
 const [weightage, setWeightage] = useState(1)
 const [deadline, setDeadline] = useState('')
 const [assigneeId, setAssigneeId] = useState('')
 const [categoryId, setCategoryId] = useState('')
 const [isRecurring, setIsRecurring] = useState(false)
 const [recurringInterval, setRecurringInterval] = useState('WEEKLY')
 const [loading, setLoading] = useState(false)

 const teamMembers = (currentUser?.role === 'MANAGER' || currentUser?.role === 'OPERATIONS_LEAD') ? users : [currentUser!].filter(Boolean)

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault()
 if (!title.trim() || !assigneeId || !currentUser) return
 setLoading(true)
 try {
 const task = await API.post('/api/tasks', {
 title, description: description || null, priority, weightage: Number(weightage),
 deadline: deadline || null, goalId, assigneeId, categoryId: categoryId && categoryId !== '_none' ? categoryId : null,
 createdById: currentUser.id, isRecurring, recurringInterval: isRecurring ? recurringInterval : null
 })
 addTask(task)
 const assignee = users.find(u => u.id === assigneeId)
 addActivity({
 id: Date.now().toString(), action: 'TASK_ASSIGNED',
 description: `${currentUser.name} assigned "${title}" → ${assignee?.name || 'Unknown'}`,
 userId: currentUser.id, goalId, taskId: task.id, createdAt: new Date().toISOString(), user: currentUser
 })
 toast.success('Task created!')
 onClose()
 } catch { toast.error('Failed to create task') }
 setLoading(false)
 }

 return (
 <form onSubmit={handleSubmit} className="space-y-4">
 <div className="space-y-2">
 <Label>Task Title</Label>
 <Input placeholder="e.g., Design banner for reel" value={title} onChange={e => setTitle(e.target.value)} required />
 </div>
 <div className="space-y-2">
 <Label>Description</Label>
 <Textarea placeholder="Task details..." value={description} onChange={e => setDescription(e.target.value)} rows={3} />
 </div>
 <div className="grid grid-cols-2 gap-3">
 <div className="space-y-2">
 <Label>Priority</Label>
 <Select value={priority} onValueChange={v => setPriority(v as TaskPriority)}>
 <SelectTrigger><SelectValue /></SelectTrigger>
 <SelectContent>
 {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
 <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>
 ))}
 </SelectContent>
 </Select>
 </div>
 <div className="space-y-2">
 <Label>Weightage</Label>
 <Select value={String(weightage)} onValueChange={v => setWeightage(Number(v))}>
 <SelectTrigger><SelectValue /></SelectTrigger>
 <SelectContent>
 <SelectItem value="1">1x (10 pts)</SelectItem>
 <SelectItem value="2">2x (20 pts)</SelectItem>
 <SelectItem value="3">3x (30 pts)</SelectItem>
 </SelectContent>
 </Select>
 </div>
 </div>
 <div className="grid grid-cols-2 gap-3">
 <div className="space-y-2">
 <Label>Assign To</Label>
 <Select value={assigneeId} onValueChange={setAssigneeId}>
 <SelectTrigger><SelectValue placeholder="Select member" /></SelectTrigger>
 <SelectContent>
 {teamMembers.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
 </SelectContent>
 </Select>
 </div>
 <div className="space-y-2">
 <Label>Deadline</Label>
 <Input type="date" value={deadline} onChange={e => setDeadline(e.target.value)} />
 </div>
 </div>
 <div className="space-y-2">
 <Label>Category</Label>
 <Select value={categoryId} onValueChange={setCategoryId}>
 <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
 <SelectContent>
 <SelectItem value="_none">None</SelectItem>
 {categories.map(c => (
 <SelectItem key={c.id} value={c.id}>
 <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: c.color }} />{c.name}</span>
 </SelectItem>
 ))}
 </SelectContent>
 </Select>
 </div>
 <div className="flex items-center gap-3">
 <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
 <Label>Recurring Task</Label>
 {isRecurring && (
 <Select value={recurringInterval} onValueChange={setRecurringInterval}>
 <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
 <SelectContent>
 <SelectItem value="DAILY">Daily</SelectItem>
 <SelectItem value="WEEKLY">Weekly</SelectItem>
 <SelectItem value="MONTHLY">Monthly</SelectItem>
 </SelectContent>
 </Select>
 )}
 </div>
 <div className="flex gap-2 justify-end">
 <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
 <Button type="submit" disabled={loading || !title.trim() || !assigneeId}>{loading ? 'Creating...' : 'Create Task'}</Button>
 </div>
 </form>
 )
}

// ===================== TASK CARD =====================
function TaskCard({ task, onSelect }: { task: Task; onSelect: (id: string) => void }) {
 const { currentUser, updateTask, addActivity, users } = useAppStore()
 const dlStatus = getDeadlineStatus(task.deadline)
 const isManager = currentUser?.role === 'MANAGER'
 const pCfg = PRIORITY_CONFIG[task.priority]
 const sCfg = STATUS_CONFIG[task.status]
 const checklistDone = task._count?.completedChecklists || 0
 const checklistTotal = task._count?.checklists || 0

 const handleStatusChange = async (newStatus: TaskStatus) => {
 if (!currentUser) return
 try {
 const updated = await API.put(`/api/tasks/${task.id}`, { status: newStatus })
 updateTask(task.id, updated)
 if (newStatus === 'IN_PROGRESS') {
 addActivity({ id: Date.now().toString(), action: 'TASK_STARTED', description: `${currentUser.name} started working on "${task.title}"`, userId: currentUser.id, goalId: task.goalId, taskId: task.id, createdAt: new Date().toISOString(), user: currentUser })
 }
 if (newStatus === 'COMPLETED') {
 addActivity({ id: Date.now().toString(), action: 'TASK_COMPLETED', description: `${currentUser.name} completed "${task.title}" ✅`, userId: currentUser.id, goalId: task.goalId, taskId: task.id, createdAt: new Date().toISOString(), user: currentUser })
 toast.success('Task completed! 🎉')
 }
 } catch { toast.error('Failed to update task') }
 }

 return (
 <div
 className={`group rounded-xl border p-4 transition-all hover:shadow-md cursor-pointer ${dlStatus === 'overdue' && task.status !== 'COMPLETED' ? 'border-red-300 dark:border-red-800 animate-pulse' : 'border-border hover:border-primary/20'} ${task.status === 'COMPLETED' ? 'opacity-70' : ''}`}
 onClick={() => onSelect(task.id)}
 >
 <div className="flex items-start gap-3">
 <div className="flex flex-col items-center gap-1 pt-0.5">
 {isManager ? (
 <DropdownMenu>
 <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
 <button className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${task.status === 'COMPLETED' ? 'bg-emerald-500 border-emerald-500 text-white' : task.status === 'IN_PROGRESS' ? 'border-blue-500 bg-blue-100 dark:bg-blue-900/30' : 'border-muted-foreground/30 hover:border-primary'}`}>
 {task.status === 'COMPLETED' && <Check size={12} />}
 {task.status === 'IN_PROGRESS' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
 </button>
 </DropdownMenuTrigger>
 <DropdownMenuContent>
 <DropdownMenuItem onClick={e => { e.stopPropagation(); handleStatusChange('TODO') }}>☐ To-Do</DropdownMenuItem>
 <DropdownMenuItem onClick={e => { e.stopPropagation(); handleStatusChange('IN_PROGRESS') }}>🔄 In Progress</DropdownMenuItem>
 <DropdownMenuItem onClick={e => { e.stopPropagation(); handleStatusChange('COMPLETED') }}>✅ Completed</DropdownMenuItem>
 </DropdownMenuContent>
 </DropdownMenu>
 ) : (
 <button onClick={e => { e.stopPropagation(); handleStatusChange(task.status === 'TODO' ? 'IN_PROGRESS' : task.status === 'IN_PROGRESS' ? 'COMPLETED' : 'TODO') }} className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${task.status === 'COMPLETED' ? 'bg-emerald-500 border-emerald-500 text-white' : task.status === 'IN_PROGRESS' ? 'border-blue-500 bg-blue-100 dark:bg-blue-900/30' : 'border-muted-foreground/30 hover:border-primary'}`}>
 {task.status === 'COMPLETED' && <Check size={12} />}
 {task.status === 'IN_PROGRESS' && <div className="w-2 h-2 rounded-full bg-blue-500" />}
 </button>
 )}
 </div>

 <div className="flex-1 min-w-0">
 <div className="flex items-center gap-2 flex-wrap">
 <span className={`font-medium text-sm ${task.status === 'COMPLETED' ? 'line-through text-muted-foreground' : ''}`}>{task.title}</span>
 {task.weightage > 1 && <Badge variant="outline" className="text-[10px] px-1.5 py-0">{task.weightage}x</Badge>}
 </div>

 <div className="flex items-center gap-2 mt-1.5 flex-wrap">
 <Badge variant="secondary" className={`text-[10px] ${pCfg.color} ${pCfg.bg}`}>
 {pCfg.emoji} {pCfg.label}
 </Badge>
 <Badge variant="secondary" className={`text-[10px] ${sCfg.color} ${sCfg.bg}`}>
 {sCfg.label}
 </Badge>
 {task.category && (
 <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
 <span className="w-2.5 h-2.5 rounded-full" style={{ background: task.category.color }} />
 {task.category.name}
 </span>
 )}
 {checklistTotal > 0 && (
 <span className="text-[10px] text-muted-foreground">☑ {checklistDone}/{checklistTotal}</span>
 )}
 </div>

 <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
 {task.assignee && (
 <span className="flex items-center gap-1">
 <Avatar className="w-4 h-4"><AvatarFallback className="text-[8px]">{task.assignee.name[0]}</AvatarFallback></Avatar>
 {task.assignee.name.split(' ')[0]}
 </span>
 )}
 {task.deadline && (
 <span className={`flex items-center gap-1 ${dlStatus === 'overdue' ? 'text-red-500 font-semibold' : dlStatus === 'urgent' ? 'text-orange-500 font-semibold' : dlStatus === 'soon' ? 'text-yellow-500' : ''}`}>
 <Clock size={12} />
 {dlStatus === 'overdue' ? 'Overdue!' : dlStatus === 'urgent' ? 'Due today!' : dlStatus === 'soon' ? 'Due soon' : format(new Date(task.deadline), 'MMM d')}
 </span>
 )}
 </div>
 </div>
 </div>
 </div>
 )
}

// ===================== TASK DETAIL PANEL =====================
function TaskDetailPanel({ taskId, onClose }: { taskId: string; onClose: () => void }) {
 const { currentUser, tasks, users, updateTask, addActivity, addNotification, setTasks } = useAppStore()
 const [comment, setComment] = useState('')
 const [newChecklist, setNewChecklist] = useState('')
 const [comments, setComments] = useState<Comment[]>([])
 const [attachments, setAttachments] = useState<Attachment[]>([])
 const [checklists, setChecklists] = useState<TaskChecklist[]>([])
 const task = tasks.find(t => t.id === taskId)
 const [loadingComment, setLoadingComment] = useState(false)
 const fileInputRef = useRef<HTMLInputElement>(null)

 const loadDetails = useCallback(async () => {
 if (!taskId) return
 const [taskData, commentsData, attachData] = await Promise.all([
 API.get(`/api/tasks/${taskId}`),
 API.get(`/api/tasks/${taskId}/comments`),
 API.get(`/api/tasks/${taskId}/attachments`)
 ])
 if (taskData.checklists) setChecklists(taskData.checklists)
 if (taskData.comments) setComments(taskData.comments)
 else setComments(commentsData)
 setAttachments(attachData)
 if (taskData.assignee || taskData.category || taskData.creator || taskData.goal) {
 updateTask(taskId, taskData)
 }
 }, [taskId, updateTask])

 useEffect(() => { loadDetails() }, [loadDetails])

 if (!task || !currentUser) return null
 const dlStatus = getDeadlineStatus(task.deadline)
 const pCfg = PRIORITY_CONFIG[task.priority]

 const handleStatusChange = async (status: TaskStatus) => {
 try {
 const updated = await API.put(`/api/tasks/${taskId}`, { status })
 updateTask(taskId, updated)
 addActivity({ id: Date.now().toString(), action: status === 'COMPLETED' ? 'TASK_COMPLETED' : status === 'IN_PROGRESS' ? 'TASK_STARTED' : 'TASK_CREATED', description: `${currentUser.name} ${status === 'COMPLETED' ? 'completed' : status === 'IN_PROGRESS' ? 'started' : 'moved to todo'} "${task.title}"`, userId: currentUser.id, goalId: task.goalId, taskId, createdAt: new Date().toISOString(), user: currentUser })
 if (status === 'COMPLETED') toast.success('Task completed! 🎉')
 } catch { toast.error('Failed to update') }
 }

 const handleReassign = async (newAssigneeId: string) => {
 try {
 const updated = await API.put(`/api/tasks/${taskId}`, { assigneeId: newAssigneeId })
 updateTask(taskId, updated)
 const newAssignee = users.find(u => u.id === newAssigneeId)
 addActivity({ id: Date.now().toString(), action: 'TASK_REASSIGNED', description: `Task reassigned: ${task.assignee?.name} → ${newAssignee?.name}`, userId: currentUser.id, goalId: task.goalId, taskId, createdAt: new Date().toISOString(), user: currentUser })
 toast.success(`Task reassigned to ${newAssignee?.name}`)
 } catch { toast.error('Failed to reassign') }
 }

 const handleAddComment = async () => {
 if (!comment.trim()) return
 setLoadingComment(true)
 try {
 const c = await API.post(`/api/tasks/${taskId}/comments`, { content: comment, userId: currentUser.id })
 setComments(prev => [...prev, c])
 setComment('')
 } catch { toast.error('Failed to add comment') }
 setLoadingComment(false)
 }

 const handleAddChecklist = async () => {
 if (!newChecklist.trim()) return
 try {
 const cl = await API.post(`/api/tasks/${taskId}/checklist`, { title: newChecklist })
 setChecklists(prev => [...prev, cl])
 setNewChecklist('')
 } catch { toast.error('Failed') }
 }

 const handleToggleChecklist = async (clId: string, isCompleted: boolean) => {
 try {
 await API.put(`/api/checklist/${clId}`, { isCompleted: !isCompleted })
 setChecklists(prev => prev.map(c => c.id === clId ? { ...c, isCompleted: !isCompleted } : c))
 } catch {}
 }

 const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
 const file = e.target.files?.[0]
 if (!file) return
 const reader = new FileReader()
 reader.onload = async () => {
 const base64 = reader.result as string
 try {
 const a = await API.post(`/api/tasks/${taskId}/attachments`, {
 fileName: file.name, fileData: base64, fileType: file.type.startsWith('image') ? 'image' : 'file',
 uploadedBy: currentUser.id
 })
 setAttachments(prev => [...prev, a])
 toast.success('File uploaded!')
 } catch { toast.error('Upload failed') }
 }
 reader.readAsDataURL(file)
 e.target.value = ''
 }

 const completedCL = checklists.filter(c => c.isCompleted).length
 const isManager = currentUser.role === 'MANAGER' || currentUser.role === 'OPERATIONS_LEAD'

 return (
 <div className="fixed inset-0 z-50 flex">
 <div className="absolute inset-0 bg-black/50" onClick={onClose} />
 <div className="relative ml-auto w-full max-w-2xl bg-background shadow-xl flex flex-col max-h-screen">
 <div className="flex items-center justify-between p-4 border-b">
 <h3 className="font-semibold text-lg">Task Details</h3>
 <Button variant="ghost" size="icon" onClick={onClose}><X size={20} /></Button>
 </div>

 <ScrollArea className="flex-1">
 <div className="p-4 space-y-6">
 {/* Header */}
 <div>
 <h2 className={`text-xl font-bold ${task.status === 'COMPLETED' ? 'line-through text-muted-foreground' : ''}`}>{task.title}</h2>
 <div className="flex items-center gap-2 mt-2 flex-wrap">
 <Badge className={`${pCfg.color} ${pCfg.bg}`}>{pCfg.emoji} {pCfg.label}</Badge>
 <Badge variant="outline">{task.weightage}x weight</Badge>
 {task.category && <Badge variant="outline"><span className="w-2 h-2 rounded-full mr-1" style={{ background: task.category.color }} />{task.category.name}</Badge>}
 {task.isRecurring && <Badge variant="outline">🔄 {task.recurringInterval || 'Recurring'}</Badge>}
 </div>
 </div>

 {/* Status Actions */}
 <div className="flex gap-2">
 {task.status === 'TODO' && (
 <Button onClick={() => handleStatusChange('IN_PROGRESS')} className="gap-2"><PlayCircle size={16} /> Start Working</Button>
 )}
 {task.status === 'IN_PROGRESS' && (
 <Button onClick={() => handleStatusChange('COMPLETED')} className="gap-2 bg-emerald-600 hover:bg-emerald-700"><CheckCircle2 size={16} /> Mark Complete</Button>
 )}
 {task.status === 'COMPLETED' && (
 <Button onClick={() => handleStatusChange('TODO')} variant="outline" className="gap-2"><RotateCcw size={16} /> Reopen</Button>
 )}
 </div>

 {/* Info Grid */}
 <div className="grid grid-cols-2 gap-4">
 <div className="space-y-1">
 <p className="text-xs text-muted-foreground">Assigned To</p>
 <div className="flex items-center gap-2">
 <Avatar className="w-6 h-6"><AvatarFallback className="text-[10px]">{task.assignee?.name?.[0]}</AvatarFallback></Avatar>
 <span className="text-sm font-medium">{task.assignee?.name}</span>
 </div>
 {isManager && (
 <Select onValueChange={handleReassign}>
 <SelectTrigger className="h-7 text-xs mt-1"><SelectValue placeholder="Reassign to..." /></SelectTrigger>
 <SelectContent>
 {users.filter(u => u.id !== task.assigneeId).map(u => (
 <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
 ))}
 </SelectContent>
 </Select>
 )}
 </div>
 <div className="space-y-1">
 <p className="text-xs text-muted-foreground">Deadline</p>
 <p className={`text-sm font-medium flex items-center gap-1 ${dlStatus === 'overdue' ? 'text-red-500' : dlStatus === 'urgent' ? 'text-orange-500' : ''}`}>
 <Clock size={14} />
 {task.deadline ? format(new Date(task.deadline), 'PPP') : 'No deadline'}
 </p>
 </div>
 </div>

 {/* Description */}
 {task.description && (
 <div>
 <p className="text-xs text-muted-foreground mb-1">Description</p>
 <div className="text-sm bg-muted/50 rounded-lg p-3 whitespace-pre-wrap">{task.description}</div>
 </div>
 )}

 {/* Checklist */}
 <div>
 <div className="flex items-center justify-between mb-2">
 <p className="text-sm font-medium">Checklist ({completedCL}/{checklists.length})</p>
 {checklists.length > 0 && <Progress value={checklists.length ? (completedCL / checklists.length) * 100 : 0} className="w-24 h-2" />}
 </div>
 <div className="space-y-1">
 {checklists.map(cl => (
 <div key={cl.id} className="flex items-center gap-2 py-1">
 <Checkbox checked={cl.isCompleted} onCheckedChange={() => handleToggleChecklist(cl.id, cl.isCompleted)} />
 <span className={`text-sm ${cl.isCompleted ? 'line-through text-muted-foreground' : ''}`}>{cl.title}</span>
 </div>
 ))}
 </div>
 <div className="flex gap-2 mt-2">
 <Input placeholder="Add checklist item..." value={newChecklist} onChange={e => setNewChecklist(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddChecklist()} className="h-8 text-sm" />
 <Button size="sm" variant="outline" onClick={handleAddChecklist} className="h-8">Add</Button>
 </div>
 </div>

 {/* Attachments */}
 <div>
 <div className="flex items-center justify-between mb-2">
 <p className="text-sm font-medium">Attachments ({attachments.length})</p>
 <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => fileInputRef.current?.click()}>
 <Upload size={12} /> Upload
 </Button>
 <input ref={fileInputRef} type="file" className="hidden" accept="image/*,.pdf,.doc,.docx" onChange={handleFileUpload} />
 </div>
 {attachments.length > 0 && (
 <div className="grid grid-cols-3 gap-2">
 {attachments.map(a => (
 <div key={a.id} className="rounded-lg border p-2 text-center">
 {a.fileType === 'image' ? (
 <img src={a.fileData} alt={a.fileName} className="w-full h-20 object-cover rounded" />
 ) : (
 <File size={24} className="mx-auto text-muted-foreground" />
 )}
 <p className="text-[10px] text-muted-foreground mt-1 truncate">{a.fileName}</p>
 </div>
 ))}
 </div>
 )}
 </div>

 {/* Comments */}
 <div>
 <p className="text-sm font-medium mb-2">Comments ({comments.length})</p>
 <div className="space-y-3 max-h-60 overflow-y-auto">
 {comments.map(c => (
 <div key={c.id} className="flex gap-2">
 <Avatar className="w-7 h-7 flex-shrink-0"><AvatarFallback className="text-[10px]">{c.user?.name?.[0]}</AvatarFallback></Avatar>
 <div className="flex-1">
 <div className="flex items-center gap-2">
 <span className="text-sm font-medium">{c.user?.name}</span>
 <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
 </div>
 <p className="text-sm text-muted-foreground mt-0.5">{c.content}</p>
 </div>
 </div>
 ))}
 </div>
 <div className="flex gap-2 mt-3">
 <Input placeholder="Write a comment..." value={comment} onChange={e => setComment(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddComment()} className="text-sm" />
 <Button size="sm" onClick={handleAddComment} disabled={!comment.trim() || loadingComment}><Send size={14} /></Button>
 </div>
 </div>
 </div>
 </ScrollArea>
 </div>
 </div>
 )
}

// ===================== GOAL CARD =====================
function GoalCard({ goal, tasks, onSelect }: { goal: Goal; tasks: Task[]; onSelect: () => void }) {
 const goalTasks = tasks.filter(t => t.goalId === goal.id)
 const progress = calcGoalProgress(goalTasks)
 const completed = goalTasks.filter(t => t.status === 'COMPLETED').length
 const overdue = goalTasks.filter(t => t.deadline && new Date(t.deadline) < new Date() && t.status !== 'COMPLETED').length

 return (
 <Card className={`transition-all hover:shadow-lg cursor-pointer ${goal.status === 'COMPLETED' ? 'opacity-60' : ''}`} onClick={onSelect}>
 <CardHeader className="pb-3">
 <div className="flex items-start justify-between">
 <div className="flex-1">
 <CardTitle className="text-base">{goal.title}</CardTitle>
 {goal.description && <CardDescription className="text-xs mt-1 line-clamp-2">{goal.description}</CardDescription>}
 </div>
 <Badge variant={goal.status === 'ACTIVE' ? 'default' : goal.status === 'COMPLETED' ? 'secondary' : 'outline'} className="text-[10px]">
 {goal.status}
 </Badge>
 </div>
 </CardHeader>
 <CardContent>
 <div className="flex items-center justify-between text-sm mb-2">
 <span className="text-muted-foreground">{completed}/{goalTasks.length} tasks</span>
 <span className={`font-bold ${progress === 100 ? 'text-emerald-500' : progress > 50 ? 'text-orange-500' : 'text-red-500'}`}>{progress}%</span>
 </div>
 <Progress value={progress} className="h-2.5" />
 <div className="flex items-center gap-3 mt-3 text-xs text-muted-foreground">
 <span className="flex items-center gap-1"><Calendar size={12} />{goal.timeframe}</span>
 {overdue > 0 && <span className="text-red-500 font-semibold flex items-center gap-1"><AlertTriangle size={12} />{overdue} overdue</span>}
 </div>
 </CardContent>
 </Card>
 )
}

// ===================== LEADERBOARD =====================
function Leaderboard({ tasks, users }: { tasks: Task[]; users: User[] }) {
 const leaderboard = getLeaderboard(tasks, users)
 const medals = ['🥇', '🥈', '🥉']

 return (
 <Card>
 <CardHeader className="pb-3">
 <CardTitle className="text-base flex items-center gap-2"><Trophy size={18} className="text-amber-500" /> This Week&apos;s Leaderboard</CardTitle>
 </CardHeader>
 <CardContent>
 <div className="space-y-2">
 {leaderboard.map((entry, i) => (
 <div key={entry.userId} className={`flex items-center gap-3 p-2.5 rounded-lg ${i === 0 ? 'bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800' : 'hover:bg-muted/50'}`}>
 <span className="text-lg w-8 text-center">{medals[i] || `${i + 1}.`}</span>
 <Avatar className="w-8 h-8">
 <AvatarFallback className="text-xs bg-gradient-to-br from-orange-400 to-red-400 text-white">
 {entry.userName.split(' ').map(n => n[0]).join('')}
 </AvatarFallback>
 </Avatar>
 <div className="flex-1 min-w-0">
 <p className="text-sm font-medium truncate">{entry.userName}</p>
 <p className="text-[10px] text-muted-foreground">{roleLabel(entry.userRole)} · {entry.tasksCompleted} tasks</p>
 </div>
 <div className="text-right">
 <p className="text-sm font-bold text-primary">{entry.points} pts</p>
 {entry.streak > 0 && (
 <p className="text-[10px] flex items-center gap-0.5 justify-end"><Flame size={10} className="text-orange-500" />{entry.streak} day streak</p>
 )}
 </div>
 </div>
 ))}
 </div>
 </CardContent>
 </Card>
 )
}

// ===================== ACTIVITY FEED =====================
function ActivityFeed({ activities }: { activities: ActivityLog[] }) {
 const actionIcons: Record<string, React.ReactNode> = {
 GOAL_CREATED: <Target size={14} className="text-blue-500" />,
 TASK_CREATED: <Plus size={14} className="text-green-500" />,
 TASK_ASSIGNED: <UserPlus size={14} className="text-purple-500" />,
 TASK_STARTED: <PlayCircle size={14} className="text-blue-500" />,
 TASK_COMPLETED: <CheckCircle2 size={14} className="text-emerald-500" />,
 TASK_REASSIGNED: <ArrowUpRight size={14} className="text-orange-500" />,
 COMMENT_ADDED: <MessageSquare size={14} className="text-sky-500" />,
 ATTACHMENT_UPLOADED: <Paperclip size={14} className="text-slate-500" />,
 }

 return (
 <Card>
 <CardHeader className="pb-3">
 <CardTitle className="text-base flex items-center gap-2"><Activity size={18} /> Activity Feed</CardTitle>
 </CardHeader>
 <CardContent>
 <ScrollArea className="max-h-96">
 <div className="space-y-3">
 {activities.length === 0 ? (
 <p className="text-sm text-muted-foreground text-center py-4">No activity yet</p>
 ) : activities.slice(0, 30).map(a => (
 <div key={a.id} className="flex gap-3 items-start">
 <div className="mt-0.5">{actionIcons[a.action] || <Circle size={14} className="text-muted-foreground" />}</div>
 <div className="flex-1 min-w-0">
 <p className="text-sm">{a.description}</p>
 <p className="text-[10px] text-muted-foreground mt-0.5">{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</p>
 </div>
 </div>
 ))}
 </div>
 </ScrollArea>
 </CardContent>
 </Card>
 )
}

// ===================== MEMBER PROGRESS CARD =====================
function MemberProgressCard({ member }: { member: MemberProgressType }) {
 const roleColors: Record<string, string> = {
 MANAGER: 'from-orange-500 to-red-500',
 OPERATIONS_LEAD: 'from-purple-500 to-pink-500',
 DEVELOPER: 'from-emerald-500 to-teal-500',
 }

 return (
 <Card className="hover:shadow-md transition-shadow">
 <CardContent className="p-4">
 <div className="flex items-center gap-3 mb-3">
 <Avatar className="w-10 h-10">
 <AvatarFallback className={`text-sm bg-gradient-to-br ${roleColors[member.userRole] || 'from-gray-500 to-gray-600'} text-white`}>
 {member.userName.split(' ').map(n => n[0]).join('')}
 </AvatarFallback>
 </Avatar>
 <div className="flex-1">
 <p className="font-medium text-sm">{member.userName}</p>
 <p className="text-[10px] text-muted-foreground">{roleLabel(member.userRole)}</p>
 </div>
 {member.streak > 0 && (
 <div className="flex items-center gap-1 text-xs text-orange-500 font-medium">
 <Flame size={14} />{member.streak}
 </div>
 )}
 </div>

 <div className="grid grid-cols-4 gap-2 text-center mb-3">
 <div><p className="text-lg font-bold">{member.assigned}</p><p className="text-[10px] text-muted-foreground">Assigned</p></div>
 <div><p className="text-lg font-bold text-emerald-500">{member.completed}</p><p className="text-[10px] text-muted-foreground">Done</p></div>
 <div><p className="text-lg font-bold text-blue-500">{member.inProgress}</p><p className="text-[10px] text-muted-foreground">Active</p></div>
 <div><p className="text-lg font-bold text-amber-500">{member.pending}</p><p className="text-[10px] text-muted-foreground">Pending</p></div>
 </div>

 <div className="flex items-center justify-between text-xs mb-1.5">
 <span className="text-muted-foreground">Completion Rate</span>
 <span className={`font-semibold ${member.completionRate >= 70 ? 'text-emerald-500' : member.completionRate >= 40 ? 'text-amber-500' : 'text-red-500'}`}>{member.completionRate}%</span>
 </div>
 <Progress value={member.completionRate} className="h-2" />
 <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
 <span className="flex items-center gap-1"><Zap size={12} className="text-amber-500" />{member.points} points</span>
 </div>
 </CardContent>
 </Card>
 )
}

// ===================== URGENT TASKS ALERT =====================
function UrgentTasksAlert({ tasks }: { tasks: Task[] }) {
 const now = new Date()
 const overdue = tasks.filter(t => t.deadline && new Date(t.deadline) < now && t.status !== 'COMPLETED')
 const urgent = tasks.filter(t => {
 if (!t.deadline || t.status === 'COMPLETED') return false
 const diff = differenceInDays(new Date(t.deadline), now)
 return diff >= 0 && diff <= 1
 })

 if (overdue.length === 0 && urgent.length === 0) return null

 return (
 <Alert variant="destructive" className="border-red-300 dark:border-red-800">
 <AlertTriangle className="h-4 w-4" />
 <AlertTitle>Urgent Tasks Alert!</AlertTitle>
 <AlertDescription>
 {overdue.length > 0 && <span className="text-red-600 dark:text-red-400 font-semibold">{overdue.length} task{overdue.length > 1 ? 's' : ''} overdue! </span>}
 {urgent.length > 0 && <span className="text-orange-600 dark:text-orange-400 font-semibold">{urgent.length} task{urgent.length > 1 ? 's' : ''} due within 24hrs!</span>}
 </AlertDescription>
 </Alert>
 )
}

// ===================== SEARCH & FILTER BAR =====================
function TaskFilterBar() {
 const { taskFilters, setTaskFilter, resetTaskFilters, categories, users, currentUser } = useAppStore()
 const isManager = currentUser?.role === 'MANAGER'

 return (
 <div className="flex flex-wrap gap-2 items-center">
 <div className="relative flex-1 min-w-[200px]">
 <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
 <Input placeholder="Search tasks..." value={taskFilters.search} onChange={e => setTaskFilter('search', e.target.value)} className="pl-9 h-9" />
 </div>
 <Select value={taskFilters.status} onValueChange={v => setTaskFilter('status', v === '_all' ? '' : v)}>
 <SelectTrigger className="w-32 h-9"><SelectValue placeholder="Status" /></SelectTrigger>
 <SelectContent>
 <SelectItem value="_all">All Status</SelectItem>
 <SelectItem value="TODO">To-Do</SelectItem>
 <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
 <SelectItem value="COMPLETED">Completed</SelectItem>
 </SelectContent>
 </Select>
 <Select value={taskFilters.priority} onValueChange={v => setTaskFilter('priority', v === '_all' ? '' : v)}>
 <SelectTrigger className="w-32 h-9"><SelectValue placeholder="Priority" /></SelectTrigger>
 <SelectContent>
 <SelectItem value="_all">All Priority</SelectItem>
 <SelectItem value="URGENT">🚨 Urgent</SelectItem>
 <SelectItem value="HIGH">🔴 High</SelectItem>
 <SelectItem value="MEDIUM">🟡 Medium</SelectItem>
 <SelectItem value="LOW">🟢 Low</SelectItem>
 </SelectContent>
 </Select>
 {isManager && (
 <Select value={taskFilters.assigneeId} onValueChange={v => setTaskFilter('assigneeId', v === '_all' ? '' : v)}>
 <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Assignee" /></SelectTrigger>
 <SelectContent>
 <SelectItem value="_all">All Members</SelectItem>
 {users.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
 </SelectContent>
 </Select>
 )}
 <Select value={taskFilters.categoryId} onValueChange={v => setTaskFilter('categoryId', v === '_all' ? '' : v)}>
 <SelectTrigger className="w-32 h-9"><SelectValue placeholder="Category" /></SelectTrigger>
 <SelectContent>
 <SelectItem value="_all">All Categories</SelectItem>
 {categories.map(c => (
 <SelectItem key={c.id} value={c.id}>
 <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: c.color }} />{c.name}</span>
 </SelectItem>
 ))}
 </SelectContent>
 </Select>
 <Button variant="ghost" size="sm" onClick={resetTaskFilters} className="h-9 text-xs">Clear</Button>
 </div>
 )
}

// ===================== GANTT VIEW =====================
function GanttView({ tasks }: { tasks: Task[] }) {
 const taskWithDates = tasks.filter(t => t.deadline).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
 if (taskWithDates.length === 0) return <p className="text-sm text-muted-foreground text-center py-8">No tasks with deadlines to show timeline</p>

 const allDates = taskWithDates.flatMap(t => [new Date(t.createdAt), new Date(t.deadline!)]).sort((a, b) => a.getTime() - b.getTime())
 const minDate = startOfDay(addDays(allDates[0], -1))
 const maxDate = startOfDay(addDays(allDates[allDates.length - 1], 1))
 const totalDays = Math.max(differenceInDays(maxDate, minDate), 1)

 const getLeft = (date: string) => ((new Date(date).getTime() - minDate.getTime()) / (totalDays * 86400000)) * 100
 const getWidth = (start: string, end: string) => Math.max(((new Date(end).getTime() - new Date(start).getTime()) / (totalDays * 86400000)) * 100, 2)

 const priorityColors: Record<string, string> = {
 URGENT: 'bg-red-500', HIGH: 'bg-orange-500', MEDIUM: 'bg-amber-400', LOW: 'bg-emerald-400'
 }

 return (
 <Card>
 <CardHeader className="pb-3"><CardTitle className="text-base">Goal Timeline</CardTitle></CardHeader>
 <CardContent>
 <ScrollArea className="w-full" orientation="horizontal">
 <div className="min-w-[600px]">
 <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-2 px-40">
 <span>{format(minDate, 'MMM d')}</span>
 <span>{format(maxDate, 'MMM d')}</span>
 </div>
 <div className="space-y-2">
 {taskWithDates.map(t => {
 const isDelayed = t.status !== 'COMPLETED' && t.deadline && new Date(t.deadline) < new Date()
 return (
 <div key={t.id} className="flex items-center gap-2 h-8">
 <div className="w-36 text-xs truncate text-muted-foreground flex-shrink-0">{t.title}</div>
 <div className="flex-1 relative h-6 bg-muted/30 rounded">
 <div
 className={`absolute top-0.5 h-5 rounded ${priorityColors[t.priority]} ${t.status === 'COMPLETED' ? 'opacity-60' : ''} ${isDelayed ? 'animate-pulse' : ''} flex items-center px-2`}
 style={{ left: `${getLeft(t.createdAt)}%`, width: `${getWidth(t.createdAt, t.deadline!)}%` }}
 >
 <span className="text-[9px] text-white font-medium truncate">{t.assignee?.name?.split(' ')[0]}</span>
 </div>
 {t.completedAt && (
 <div className="absolute top-0.5 h-5 rounded bg-emerald-600/80 flex items-center px-2" style={{ left: `${getLeft(t.completedAt)}%`, width: '6px' }}>
 <Check size={10} className="text-white" />
 </div>
 )}
 </div>
 </div>
 )
 })}
 </div>
 </div>
 </ScrollArea>
 </CardContent>
 </Card>
 )
}

// ===================== REPORT DIALOG =====================
function ReportDialog() {
 const [report, setReport] = useState<ReportData | null>(null)
 const [loading, setLoading] = useState(false)

 const generateReport = async () => {
 setLoading(true)
 try {
 const data = await API.get('/api/report?period=month')
 setReport(data)
 } catch { toast.error('Failed to generate report') }
 setLoading(false)
 }

 const handlePrint = () => {
 window.print()
 }

 return (
 <Dialog>
 <DialogTrigger asChild>
 <Button variant="outline" size="sm" className="gap-2" onClick={generateReport}>
 <FileText size={14} /> Generate Report
 </Button>
 </DialogTrigger>
 <DialogContent className="max-w-2xl max-h-[80vh]">
 <DialogHeader>
 <DialogTitle>Monthly Report</DialogTitle>
 </DialogHeader>
 {loading && <div className="py-8 text-center"><Skeleton className="h-40 w-full" /></div>}
 {report && (
 <ScrollArea className="max-h-[60vh]">
 <div className="space-y-4 print:space-y-2">
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <StatCard label="Total Goals" value={report.totalGoals} />
 <StatCard label="Goal Completion" value={`${report.goalCompletionRate}%`} />
 <StatCard label="Total Tasks" value={report.totalTasks} />
 <StatCard label="Task Completion" value={`${report.taskCompletionRate}%`} />
 </div>
 <div className="text-sm font-medium">Avg Time per Task: {report.avgTimePerTask > 0 ? `${report.avgTimePerTask}h` : 'N/A'}</div>
 <div className="space-y-2">
 <h4 className="font-medium text-sm">Team Performance</h4>
 {report.members.map(m => (
 <div key={m.userId} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
 <div className="flex items-center gap-2">
 <Avatar className="w-6 h-6"><AvatarFallback className="text-[10px]">{m.userName[0]}</AvatarFallback></Avatar>
 <span className="text-sm">{m.userName}</span>
 </div>
 <div className="flex items-center gap-4 text-sm">
 <span>{m.completed}/{m.assigned} tasks</span>
 <span className={`font-semibold ${m.completionRate >= 70 ? 'text-emerald-500' : 'text-amber-500'}`}>{m.completionRate}%</span>
 </div>
 </div>
 ))}
 </div>
 <Button onClick={handlePrint} className="w-full gap-2 print:hidden"><Download size={14} /> Export as PDF (Print)</Button>
 </div>
 </ScrollArea>
 )}
 </DialogContent>
 </Dialog>
 )
}

function StatCard({ label, value }: { label: string; value: string | number }) {
 return (
 <div className="rounded-lg border p-3 text-center">
 <p className="text-2xl font-bold text-primary">{value}</p>
 <p className="text-[10px] text-muted-foreground">{label}</p>
 </div>
 )
}

// ===================== MAIN DASHBOARD VIEWS =====================
function ManagerDashboard() {
 const { goals, tasks, users, activities, currentUser, setActiveView, setSelectedGoalId } = useAppStore()
 const [showGoalForm, setShowGoalForm] = useState(false)
 const isManager = currentUser?.role === 'MANAGER'

 const stats = getDashboardStats(goals, tasks)
 const memberProgress = users.map(u => getMemberProgress(tasks, u))
 const overdueTasks = tasks.filter(t => t.deadline && new Date(t.deadline) < new Date() && t.status !== 'COMPLETED')

 return (
 <div className="space-y-6">
 <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
 <div>
 <h1 className="text-2xl font-bold">Dashboard</h1>
 <p className="text-sm text-muted-foreground">Welcome back, {currentUser?.name}! Here&apos;s your team overview.</p>
 </div>
 <div className="flex gap-2">
 <ReportDialog />
 <Dialog open={showGoalForm} onOpenChange={setShowGoalForm}>
 <DialogTrigger asChild>
 <Button className="gap-2"><Plus size={16} /> New Goal</Button>
 </DialogTrigger>
 <DialogContent>
 <DialogHeader><DialogTitle>Create New Goal</DialogTitle><DialogDescription>Set a company goal with timeframe and optional template</DialogDescription></DialogHeader>
 <GoalForm onClose={() => setShowGoalForm(false)} />
 </DialogContent>
 </Dialog>
 </div>
 </div>

 <UrgentTasksAlert tasks={tasks} />
 <OverallProgressBar goals={goals} tasks={tasks} />

 <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
 <div className="lg:col-span-2 space-y-6">
 {/* Goals Grid */}
 <div>
 <div className="flex items-center justify-between mb-3">
 <h2 className="text-lg font-semibold flex items-center gap-2"><Target size={18} /> Active Goals</h2>
 <Button variant="ghost" size="sm" onClick={() => setActiveView('goals')}>View All <ChevronRight size={14} /></Button>
 </div>
 {goals.filter(g => g.status === 'ACTIVE').length === 0 ? (
 <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground"><Target size={32} className="mx-auto mb-2 opacity-30" /><p>No active goals yet. Create your first goal!</p></CardContent></Card>
 ) : (
 <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
 {goals.filter(g => g.status === 'ACTIVE').slice(0, 4).map(g => (
 <GoalCard key={g.id} goal={g} tasks={tasks} onSelect={() => { setSelectedGoalId(g.id); setActiveView('goals') }} />
 ))}
 </div>
 )}
 </div>

 {/* Gantt View */}
 <GanttView tasks={tasks.filter(t => t.goalId === goals.find(g => g.status === 'ACTIVE')?.id)} />

 {/* Activity Feed */}
 <ActivityFeed activities={activities} />
 </div>

 <div className="space-y-6">
 <Leaderboard tasks={tasks} users={users} />

 {/* Member Progress Cards */}
 <div>
 <h3 className="text-sm font-semibold mb-3 flex items-center gap-2"><Users size={16} /> Team Progress</h3>
 <div className="space-y-3">
 {memberProgress.map(m => <MemberProgressCard key={m.userId} member={m} />)}
 </div>
 </div>

 {/* Quick Stats */}
 <Card>
 <CardContent className="p-4 space-y-3">
 <h3 className="text-sm font-semibold">Quick Actions</h3>
 <Button variant="outline" className="w-full justify-start gap-2 text-sm" onClick={() => setActiveView('tasks')}>
 <ListTodo size={14} /> View All Tasks
 </Button>
 <Button variant="outline" className="w-full justify-start gap-2 text-sm" onClick={() => setActiveView('team')}>
 <Users size={14} /> Team Details
 </Button>
 <Button variant="outline" className="w-full justify-start gap-2 text-sm" onClick={() => setActiveView('analytics')}>
 <BarChart3 size={14} /> Analytics
 </Button>
 </CardContent>
 </Card>
 </div>
 </div>
 </div>
 )
}

function TeamMemberDashboard() {
 const { currentUser, tasks, goals, activities, setActiveView, setSelectedGoalId, setSelectedTaskId } = useAppStore()
 if (!currentUser) return null

 const myTasks = tasks.filter(t => t.assigneeId === currentUser.id)
 const todoTasks = myTasks.filter(t => t.status === 'TODO').sort((a, b) => {
 const pOrder = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
 return (pOrder[a.priority] ?? 2) - (pOrder[b.priority] ?? 2)
 })
 const inProgressTasks = myTasks.filter(t => t.status === 'IN_PROGRESS')
 const completedTasks = myTasks.filter(t => t.status === 'COMPLETED')
 const totalProgress = myTasks.length ? Math.round((completedTasks.length / myTasks.length) * 100) : 0
 const myPoints = completedTasks.reduce((s, t) => s + t.weightage * 10, 0)

 const activeGoal = goals.find(g => g.status === 'ACTIVE')
 const goalTasks = activeGoal ? tasks.filter(t => t.goalId === activeGoal.id) : []
 const goalProgress = activeGoal ? calcGoalProgress(goalTasks) : 0

 return (
 <div className="space-y-6">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-2xl font-bold">My Dashboard</h1>
 <p className="text-sm text-muted-foreground">Welcome, {currentUser.name}! Here are your tasks.</p>
 </div>
 {currentUser.streak > 0 && (
 <Badge variant="outline" className="gap-1 text-sm py-1.5 px-3 border-orange-300 dark:border-orange-700">
 <Flame size={16} className="text-orange-500" /> {currentUser.streak} day streak!
 </Badge>
 )}
 </div>

 {/* Company Progress */}
 {activeGoal && (
 <Card className="border-primary/10">
 <CardContent className="p-4">
 <div className="flex items-center justify-between mb-2">
 <div>
 <h3 className="font-semibold">Company Goal: {activeGoal.title}</h3>
 <p className="text-xs text-muted-foreground">{activeGoal.timeframe} target</p>
 </div>
 <span className="text-2xl font-bold text-primary">{goalProgress}%</span>
 </div>
 <Progress value={goalProgress} className="h-3" />
 </CardContent>
 </Card>
 )}

 {/* My Stats */}
 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold">{myTasks.length}</p><p className="text-xs text-muted-foreground">Total Tasks</p></CardContent></Card>
 <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-emerald-500">{completedTasks.length}</p><p className="text-xs text-muted-foreground">Completed</p></CardContent></Card>
 <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-blue-500">{inProgressTasks.length}</p><p className="text-xs text-muted-foreground">In Progress</p></CardContent></Card>
 <Card><CardContent className="p-4 text-center"><p className="text-2xl font-bold text-amber-500">{myPoints}</p><p className="text-xs text-muted-foreground">Points</p></CardContent></Card>
 </div>

 {/* My Progress */}
 <Card>
 <CardContent className="p-4">
 <div className="flex items-center justify-between mb-2">
 <span className="text-sm font-medium">My Overall Progress</span>
 <span className="text-sm font-bold text-primary">{totalProgress}%</span>
 </div>
 <Progress value={totalProgress} className="h-3" />
 </CardContent>
 </Card>

 <UrgentTasksAlert tasks={myTasks} />

 {/* To-Do Tasks */}
 {todoTasks.length > 0 && (
 <div>
 <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><Circle size={18} className="text-slate-400" /> To-Do ({todoTasks.length})</h2>
 <div className="space-y-2">
 {todoTasks.map(t => <TaskCard key={t.id} task={t} onSelect={id => setSelectedTaskId(id)} />)}
 </div>
 </div>
 )}

 {/* In Progress */}
 {inProgressTasks.length > 0 && (
 <div>
 <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><PlayCircle size={18} className="text-blue-500" /> In Progress ({inProgressTasks.length})</h2>
 <div className="space-y-2">
 {inProgressTasks.map(t => <TaskCard key={t.id} task={t} onSelect={id => setSelectedTaskId(id)} />)}
 </div>
 </div>
 )}

 {/* Completed */}
 {completedTasks.length > 0 && (
 <div>
 <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><CheckCircle2 size={18} className="text-emerald-500" /> Completed ({completedTasks.length})</h2>
 <div className="space-y-2">
 {completedTasks.slice(0, 10).map(t => <TaskCard key={t.id} task={t} onSelect={id => setSelectedTaskId(id)} />)}
 </div>
 </div>
 )}

 {myTasks.length === 0 && (
 <Card className="border-dashed"><CardContent className="p-12 text-center text-muted-foreground"><ListTodo size={40} className="mx-auto mb-3 opacity-30" /><p>No tasks assigned yet. Your manager will assign tasks soon!</p></CardContent></Card>
 )}

 <ActivityFeed activities={activities.filter(a => a.userId === currentUser.id || a.taskId && myTasks.some(t => t.id === a.taskId))} />
 </div>
 )
}

// ===================== GOALS VIEW =====================
function GoalsView() {
 const { goals, tasks, currentUser, selectedGoalId, setSelectedGoalId, addTask, addActivity, updateGoal, removeGoal } = useAppStore()
 const [showTaskForm, setShowTaskForm] = useState(false)
 const [showGoalForm, setShowGoalForm] = useState(false)
 const isManager = currentUser?.role === 'MANAGER'

 const activeGoal = selectedGoalId ? goals.find(g => g.id === selectedGoalId) : goals.find(g => g.status === 'ACTIVE')
 const goalTasks = activeGoal ? tasks.filter(t => t.goalId === activeGoal.id) : []

 const sortedTasks = [...goalTasks].sort((a, b) => {
 const pOrder: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
 if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority]
 return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
 })

 return (
 <div className="space-y-6">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-2xl font-bold">Goals & Tasks</h1>
 <p className="text-sm text-muted-foreground">Manage goals and allocate tasks to your team</p>
 </div>
 {isManager && (
 <div className="flex gap-2">
 <Dialog open={showGoalForm} onOpenChange={setShowGoalForm}>
 <DialogTrigger asChild><Button variant="outline" className="gap-2"><Plus size={14} /> New Goal</Button></DialogTrigger>
 <DialogContent><DialogHeader><DialogTitle>Create Goal</DialogTitle></DialogHeader><GoalForm onClose={() => setShowGoalForm(false)} /></DialogContent>
 </Dialog>
 </div>
 )}
 </div>

 <div className="flex flex-col lg:flex-row gap-6">
 {/* Goals List */}
 <div className="lg:w-72 flex-shrink-0">
 <Card>
 <CardHeader className="pb-2"><CardTitle className="text-sm">Goals</CardTitle></CardHeader>
 <CardContent>
 <ScrollArea className="max-h-[60vh]">
 <div className="space-y-1">
 {goals.map(g => (
 <button key={g.id} onClick={() => setSelectedGoalId(g.id)} className={`w-full text-left p-2.5 rounded-lg text-sm transition-colors ${selectedGoalId === g.id ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}>
 <div className="font-medium truncate">{g.title}</div>
 <div className={`text-[10px] mt-0.5 ${selectedGoalId === g.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
 {g.tasks?.length || tasks.filter(t => t.goalId === g.id).length} tasks · {calcGoalProgress(tasks.filter(t => t.goalId === g.id))}%
 </div>
 </button>
 ))}
 {goals.length === 0 && <p className="text-xs text-muted-foreground text-center py-4">No goals yet</p>}
 </div>
 </ScrollArea>
 </CardContent>
 </Card>
 </div>

 {/* Task List for Selected Goal */}
 <div className="flex-1 min-w-0">
 {activeGoal ? (
 <>
 <div className="flex items-center justify-between mb-4">
 <div>
 <h2 className="text-lg font-semibold">{activeGoal.title}</h2>
 <p className="text-sm text-muted-foreground">{activeGoal.timeframe} · {calcGoalProgress(goalTasks)}% complete</p>
 </div>
 <div className="flex items-center gap-2">
 {isManager && activeGoal.status === 'ACTIVE' && (
 <Dialog open={showTaskForm} onOpenChange={setShowTaskForm}>
 <DialogTrigger asChild><Button size="sm" className="gap-2"><Plus size={14} /> Add Task</Button></DialogTrigger>
 <DialogContent><DialogHeader><DialogTitle>Create Task for {activeGoal.title}</DialogTitle></DialogHeader><TaskForm goalId={activeGoal.id} onClose={() => setShowTaskForm(false)} /></DialogContent>
 </Dialog>
 )}
 {isManager && activeGoal.status === 'ACTIVE' && goalTasks.length > 0 && calcGoalProgress(goalTasks) === 100 && (
 <Button size="sm" variant="outline" className="gap-2 bg-emerald-50 text-emerald-700 border-emerald-200" onClick={async () => {
 await API.put(`/api/goals/${activeGoal.id}`, { status: 'COMPLETED' })
 updateGoal(activeGoal.id, { ...activeGoal, status: 'COMPLETED' })
 toast.success('Goal completed! 🎉')
 }}><CheckCircle2 size={14} /> Complete Goal</Button>
 )}
 </div>
 </div>
 <Progress value={calcGoalProgress(goalTasks)} className="h-3 mb-4" />
 {sortedTasks.length > 0 ? (
 <div className="space-y-2">
 {sortedTasks.map(t => <TaskCard key={t.id} task={t} onSelect={id => useAppStore.getState().setSelectedTaskId(id)} />)}
 </div>
 ) : (
 <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground"><ListTodo size={32} className="mx-auto mb-2 opacity-30" /><p>{isManager ? 'No tasks yet. Add the first task!' : 'No tasks assigned yet.'}</p></CardContent></Card>
 )}
 </>
 ) : (
 <Card className="border-dashed"><CardContent className="p-12 text-center text-muted-foreground"><Target size={40} className="mx-auto mb-3 opacity-30" /><p>Select a goal or create a new one</p></CardContent></Card>
 )}
 </div>
 </div>
 </div>
 )
}

// ===================== ALL TASKS VIEW =====================
function AllTasksView() {
 const { tasks, currentUser, taskFilters, selectedTaskId, setSelectedTaskId } = useAppStore()
 const isManager = currentUser?.role === 'MANAGER'

 const filtered = tasks.filter(t => {
 if (!isManager && t.assigneeId !== currentUser?.id) return false
 if (taskFilters.status && t.status !== taskFilters.status) return false
 if (taskFilters.priority && t.priority !== taskFilters.priority) return false
 if (taskFilters.assigneeId && t.assigneeId !== taskFilters.assigneeId) return false
 if (taskFilters.categoryId && t.categoryId !== taskFilters.categoryId) return false
 if (taskFilters.search && !t.title.toLowerCase().includes(taskFilters.search.toLowerCase())) return false
 return true
 }).sort((a, b) => {
 const pOrder: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 }
 if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority]
 if (a.deadline && b.deadline) return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
 return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
 })

 const todo = filtered.filter(t => t.status === 'TODO')
 const inProgress = filtered.filter(t => t.status === 'IN_PROGRESS')
 const completed = filtered.filter(t => t.status === 'COMPLETED')

 return (
 <div className="space-y-6">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-2xl font-bold">All Tasks</h1>
 <p className="text-sm text-muted-foreground">{filtered.length} tasks total</p>
 </div>
 </div>

 <TaskFilterBar />

 <div className="grid grid-cols-3 gap-3 text-center">
 <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => useAppStore.getState().setTaskFilter('status', 'TODO')}>
 <CardContent className="p-3"><p className="text-xl font-bold text-slate-500">{todo.length}</p><p className="text-xs text-muted-foreground">To-Do</p></CardContent>
 </Card>
 <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => useAppStore.getState().setTaskFilter('status', 'IN_PROGRESS')}>
 <CardContent className="p-3"><p className="text-xl font-bold text-blue-500">{inProgress.length}</p><p className="text-xs text-muted-foreground">In Progress</p></CardContent>
 </Card>
 <Card className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => useAppStore.getState().setTaskFilter('status', 'COMPLETED')}>
 <CardContent className="p-3"><p className="text-xl font-bold text-emerald-500">{completed.length}</p><p className="text-xs text-muted-foreground">Completed</p></CardContent>
 </Card>
 </div>

 <div className="space-y-2">
 {filtered.length > 0 ? filtered.map(t => (
 <TaskCard key={t.id} task={t} onSelect={id => setSelectedTaskId(id)} />
 )) : (
 <Card className="border-dashed"><CardContent className="p-8 text-center text-muted-foreground"><p>No tasks match your filters</p></CardContent></Card>
 )}
 </div>
 </div>
 )
}

// ===================== TEAM VIEW =====================
function TeamView() {
 const { users, tasks, currentUser } = useAppStore()
 const isManager = currentUser?.role === 'MANAGER'
 const visibleUsers = isManager ? users : [currentUser!].filter(Boolean)
 const memberProgress = visibleUsers.map(u => getMemberProgress(tasks, u))

 return (
 <div className="space-y-6">
 <div>
 <h1 className="text-2xl font-bold">Team Overview</h1>
 <p className="text-sm text-muted-foreground">Individual performance and progress</p>
 </div>

 <Leaderboard tasks={tasks} users={visibleUsers} />

 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {memberProgress.map(m => <MemberProgressCard key={m.userId} member={m} />)}
 </div>
 </div>
 )
}

// ===================== ANALYTICS VIEW =====================
function AnalyticsView() {
 const { goals, tasks, users } = useAppStore()
 const stats = getDashboardStats(goals, tasks)

 return (
 <div className="space-y-6">
 <div className="flex items-center justify-between">
 <div>
 <h1 className="text-2xl font-bold">Analytics</h1>
 <p className="text-sm text-muted-foreground">Performance metrics and reports</p>
 </div>
 <ReportDialog />
 </div>

 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <StatCard label="Total Goals" value={stats.totalGoals} />
 <StatCard label="Active Goals" value={stats.activeGoals} />
 <StatCard label="Completed Goals" value={stats.completedGoals} />
 <StatCard label="Overall Progress" value={`${stats.overallProgress}%`} />
 </div>

 <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
 <StatCard label="Total Tasks" value={stats.totalTasks} />
 <StatCard label="Completed Tasks" value={stats.completedTasks} />
 <StatCard label="In Progress" value={stats.inProgressTasks} />
 <StatCard label="Overdue" value={stats.overdueTasks} />
 </div>

 <GanttView tasks={tasks} />

 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
 {users.map(u => <MemberProgressCard key={u.id} member={getMemberProgress(tasks, u)} />)}
 </div>
 </div>
 )
}

// ===================== ACTIVITY VIEW =====================
function ActivityView() {
 const { activities } = useAppStore()
 return (
 <div className="space-y-6">
 <div><h1 className="text-2xl font-bold">Activity Log</h1><p className="text-sm text-muted-foreground">See what everyone has been working on</p></div>
 <ActivityFeed activities={activities} />
 </div>
 )
}

// ===================== NOTICE VIEW =====================
function NoticeForm({ onClose }: { onClose: () => void }) {
 const { currentUser, setNotices, notices } = useAppStore()
 const [title, setTitle] = useState('')
 const [content, setContent] = useState('')
 const [priority, setPriority] = useState<NoticePriority>('normal')
 const [loading, setLoading] = useState(false)

 const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  if (!title.trim() || !content.trim() || !currentUser) return
  setLoading(true)
  try {
   const n = await API.post('/api/notices', { title, content, priority, createdBy: currentUser.id })
   setNotices([n, ...notices])
   toast.success('Notice published!')
   onClose()
  } catch { toast.error('Failed to create notice') }
  setLoading(false)
 }

 return (
  <form onSubmit={handleSubmit} className="space-y-4">
   <div className="space-y-2">
    <Label>Notice Title</Label>
    <Input placeholder="e.g., Holiday Schedule Update" value={title} onChange={e => setTitle(e.target.value)} required />
   </div>
   <div className="space-y-2">
    <Label>Content</Label>
    <Textarea placeholder="Write the notice details..." value={content} onChange={e => setContent(e.target.value)} rows={4} required />
   </div>
   <div className="space-y-2">
    <Label>Priority</Label>
    <Select value={priority} onValueChange={v => setPriority(v as NoticePriority)}>
     <SelectTrigger><SelectValue /></SelectTrigger>
     <SelectContent>
      {Object.entries(NOTICE_PRIORITY_CONFIG).map(([k, v]) => (
       <SelectItem key={k} value={k}>{v.emoji} {v.label}</SelectItem>
      ))}
     </SelectContent>
    </Select>
   </div>
   <div className="flex gap-2 justify-end">
    <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
    <Button type="submit" disabled={loading || !title.trim() || !content.trim()}>{loading ? 'Publishing...' : 'Publish Notice'}</Button>
   </div>
  </form>
 )
}

function NoticesView() {
 const { notices, setNotices, currentUser } = useAppStore()
 const [showForm, setShowForm] = useState(false)
 const isManager = currentUser?.role === 'MANAGER' || currentUser?.role === 'OPERATIONS_LEAD'

 const handleDelete = async (id: string) => {
  try {
   await API.del(`/api/notices/${id}`)
   setNotices(notices.filter(n => n.id !== id))
   toast.success('Notice deleted')
  } catch { toast.error('Failed to delete') }
 }

 return (
  <div className="space-y-6">
   <div className="flex items-center justify-between">
    <div>
     <h1 className="text-2xl font-bold flex items-center gap-2"><MegaphoneIcon size={24} className="text-orange-500" /> Notice Board</h1>
     <p className="text-sm text-muted-foreground">Important announcements and updates for the team</p>
    </div>
    {isManager && (
     <Dialog open={showForm} onOpenChange={setShowForm}>
      <DialogTrigger asChild><Button className="gap-2"><Plus size={16} /> New Notice</Button></DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>Publish New Notice</DialogTitle><DialogDescription>Create an announcement for the team</DialogDescription></DialogHeader><NoticeForm onClose={() => setShowForm(false)} /></DialogContent>
     </Dialog>
    )}
   </div>

   {notices.length === 0 ? (
    <Card className="border-dashed"><CardContent className="p-12 text-center text-muted-foreground"><MegaphoneIcon size={40} className="mx-auto mb-3 opacity-30" /><p>No notices yet. {isManager ? 'Create the first notice!' : 'Your manager will post notices here.'}</p></CardContent></Card>
   ) : (
    <div className="space-y-3">
     {notices.map(notice => {
      const cfg = NOTICE_PRIORITY_CONFIG[notice.priority]
      return (
       <Card key={notice.id} className={`border-l-4 ${cfg.bg.split(' ').slice(0, 1)[0]} border-l-4`} style={{ borderLeftColor: notice.priority === 'urgent' ? '#ef4444' : notice.priority === 'high' ? '#f97316' : notice.priority === 'normal' ? '#3b82f6' : '#22c55e' }}>
        <CardHeader className="pb-2">
         <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
           <CardTitle className="text-base flex items-center gap-2">{notice.title}<Badge variant="secondary" className={`text-[10px] ${cfg.color} ${cfg.bg}`}>{cfg.emoji} {cfg.label}</Badge></CardTitle>
           <CardDescription className="text-xs mt-1">By {notice.creator?.name || 'Unknown'} · {formatDistanceToNow(new Date(notice.createdAt), { addSuffix: true })}</CardDescription>
          </div>
          {isManager && (
           <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500" onClick={() => handleDelete(notice.id)}><Trash2 size={14} /></Button>
          )}
         </div>
        </CardHeader>
        <CardContent>
         <p className="text-sm whitespace-pre-wrap">{notice.content}</p>
        </CardContent>
       </Card>
      )
     })}
    </div>
   )}
  </div>
 )
}

// ===================== MEETINGS VIEW =====================
function SimpleMeetingForm({ onClose, onCreated }: { onClose: () => void; onCreated: (m: any) => void }) {
 const { currentUser, setMeetings, meetings } = useAppStore()
 const [agenda, setAgenda] = useState('')
 const [loading, setLoading] = useState(false)

 const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault()
  if (!agenda.trim() || !currentUser) return
  setLoading(true)
  try {
   const meetingNum = meetings.length + 1
   const m = await API.post('/api/meetings', {
    title: `Meeting ${meetingNum}`,
    agenda: agenda.trim(),
    date: new Date().toISOString().split('T')[0],
    time: new Date().toTimeString().slice(0, 5),
    attendeeIds: [],
    createdBy: currentUser.id,
    status: 'completed'
   })
   setMeetings([m, ...meetings])
   onCreated(m)
   toast.success(`Meeting ${meetingNum} created!`)
   onClose()
  } catch { toast.error('Failed to create meeting') }
  setLoading(false)
 }

 return (
  <form onSubmit={handleSubmit} className="space-y-4">
   <div className="space-y-2">
    <Label>Meeting Agenda</Label>
    <Textarea placeholder="Aaj ki meeting mein kya discuss karna hai..." value={agenda} onChange={e => setAgenda(e.target.value)} rows={4} required />
   </div>
   <div className="flex gap-2 justify-end">
    <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
    <Button type="submit" disabled={loading || !agenda.trim()}>{loading ? 'Creating...' : 'Add Meeting'}</Button>
   </div>
  </form>
 )
}

function MeetingsView() {
 const { meetings, setMeetings, currentUser, users } = useAppStore()
 const [showForm, setShowForm] = useState(false)
 const [editConclusion, setEditConclusion] = useState<Record<string, string>>({})
 const [savingConclusion, setSavingConclusion] = useState<Record<string, boolean>>({})

 // Sort by creation time, newest last (so Meeting 1 is oldest)
 const sortedMeetings = [...meetings].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

 const handleSaveConclusion = async (meetingId: string) => {
  const text = editConclusion[meetingId]
  if (!text?.trim()) return
  setSavingConclusion(prev => ({ ...prev, [meetingId]: true }))
  try {
   await API.post(`/api/meetings/${meetingId}/conclusion`, { individualConclusions: [], customConclusion: text.trim() })
   const newMeetings = meetings.map(m => m.id === meetingId ? { ...m, conclusion: { finalConclusion: text.trim(), isAIGenerated: false } as any } : m)
   setMeetings(newMeetings as any)
   setEditConclusion(prev => { const n = { ...prev }; delete n[meetingId]; return n })
   toast.success('Conclusion saved!')
  } catch { toast.error('Failed to save conclusion') }
  setSavingConclusion(prev => ({ ...prev, [meetingId]: false }))
 }

 return (
  <div className="space-y-6">
   <div className="flex items-center justify-between">
    <div>
     <h1 className="text-2xl font-bold flex items-center gap-2"><Video size={24} className="text-blue-500" /> Meetings</h1>
     <p className="text-sm text-muted-foreground">Track agendas and conclusions for each meeting</p>
    </div>
    {currentUser && (
     <Dialog open={showForm} onOpenChange={setShowForm}>
      <DialogTrigger asChild><Button className="gap-2"><Plus size={16} /> Add Meeting</Button></DialogTrigger>
      <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Add New Meeting</DialogTitle><DialogDescription>Enter the meeting agenda</DialogDescription></DialogHeader><SimpleMeetingForm onClose={() => setShowForm(false)} onCreated={() => {}} /></DialogContent>
     </Dialog>
    )}
   </div>

   {/* Stats */}
   <div className="grid grid-cols-3 gap-3">
    <Card><CardContent className="p-3"><p className="text-xl font-bold text-blue-500">{meetings.length}</p><p className="text-xs text-muted-foreground">Total Meetings</p></CardContent></Card>
    <Card><CardContent className="p-3"><p className="text-xl font-bold text-emerald-500">{meetings.filter(m => m.conclusion?.finalConclusion).length}</p><p className="text-xs text-muted-foreground">With Conclusion</p></CardContent></Card>
    <Card><CardContent className="p-3"><p className="text-xl font-bold text-orange-500">{meetings.filter(m => !m.conclusion?.finalConclusion).length}</p><p className="text-xs text-muted-foreground">Pending Conclusion</p></CardContent></Card>
   </div>

   {/* Meeting List */}
   {sortedMeetings.length === 0 ? (
    <Card className="p-12 text-center">
     <Video size={48} className="mx-auto text-muted-foreground/30 mb-4" />
     <h3 className="font-semibold text-lg mb-1">No Meetings Yet</h3>
     <p className="text-sm text-muted-foreground">Click "Add Meeting" to create your first meeting</p>
    </Card>
   ) : (
    <div className="space-y-4">
     {sortedMeetings.map((meeting, idx) => {
      const meetingNum = idx + 1
      const hasConclusion = !!meeting.conclusion?.finalConclusion
      return (
       <Card key={meeting.id} className="overflow-hidden">
        <CardHeader className="pb-3">
         <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
           <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shadow-md">{meetingNum}</div>
           <div>
            <CardTitle className="text-lg">Meeting {meetingNum}</CardTitle>
            <CardDescription>{meeting.date}{meeting.creator?.name ? ` · by ${meeting.creator.name}` : ''}</CardDescription>
           </div>
          </div>
          <Badge variant={hasConclusion ? 'default' : 'secondary'} className={hasConclusion ? 'bg-emerald-500' : ''}>{hasConclusion ? 'Completed' : 'Pending'}</Badge>
         </div>
        </CardHeader>
        <CardContent className="space-y-4">
         {/* Agenda */}
         <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Agenda</p>
          <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 border border-blue-100 dark:border-blue-900/50">
           <p className="text-sm whitespace-pre-wrap">{meeting.agenda || 'No agenda set'}</p>
          </div>
         </div>

         {/* Conclusion */}
         <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">Conclusion</p>
          {hasConclusion ? (
           <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-lg p-3 border border-emerald-100 dark:border-emerald-900/50">
            <p className="text-sm whitespace-pre-wrap">{meeting.conclusion!.finalConclusion}</p>
            {meeting.conclusion!.isAIGenerated && <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1"><SparkleIcon size={12} /> AI-Generated</p>}
            <div className="mt-2 pt-2 border-t border-emerald-200 dark:border-emerald-800">
             <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => setEditConclusion(prev => ({ ...prev, [meeting.id]: meeting.conclusion!.finalConclusion }))}>Edit Conclusion</Button>
            </div>
           </div>
          ) : editConclusion[meeting.id] !== undefined ? (
           <div className="space-y-2">
            <Textarea value={editConclusion[meeting.id]} onChange={e => setEditConclusion(prev => ({ ...prev, [meeting.id]: e.target.value }))} placeholder="Meeting mein kya hua, conclusion likho..." rows={3} />
            <div className="flex gap-2">
             <Button size="sm" onClick={() => handleSaveConclusion(meeting.id)} disabled={savingConclusion[meeting.id] || !editConclusion[meeting.id]?.trim()}>{savingConclusion[meeting.id] ? 'Saving...' : 'Save Conclusion'}</Button>
             <Button size="sm" variant="outline" onClick={() => setEditConclusion(prev => { const n = { ...prev }; delete n[meeting.id]; return n })}>Cancel</Button>
            </div>
           </div>
          ) : (
           <div className="bg-muted/30 rounded-lg p-3 border border-dashed text-center">
            <p className="text-sm text-muted-foreground mb-2">No conclusion yet</p>
            <Button variant="outline" size="sm" className="text-xs" onClick={() => setEditConclusion(prev => ({ ...prev, [meeting.id]: '' }))}><Pencil size={12} className="mr-1" /> Write Conclusion</Button>
           </div>
          )}
         </div>
        </CardContent>
       </Card>
      )
     })}
    </div>
   )}
 </div>
 )
}

export default function Home() {
 const { currentUser, activeView, selectedTaskId, setSelectedTaskId, goals, tasks, users, activities, notifications, categories, notices, meetings, setGoals, setTasks, setUsers, setActivities, setNotifications, setCategories, setNotices, setMeetings } = useAppStore()
 const [initialLoading, setInitialLoading] = useState(true)
 const [mounted, setMounted] = useState(false)

 // Prevent hydration mismatch - wait for client mount
 useEffect(() => {
  setMounted(true)
 }, [])

 const loadData = useCallback(async () => {
  if (!currentUser) return
  try {
   const [goalsData, tasksData, usersData, actData, notifData, catData, noticesData, meetingsData] = await Promise.all([
    API.get(`/api/goals?userId=${currentUser.id}`),
    API.get('/api/tasks'),
    API.get('/api/auth'),
    API.get('/api/activity?limit=100'),
    API.get(`/api/notifications?userId=${currentUser.id}`),
    API.get('/api/categories'),
    API.get('/api/notices').catch(() => []),
    API.get('/api/meetings').catch(() => []),
   ])
   setGoals(goalsData)
   setTasks(tasksData)
   setUsers(usersData)
   setActivities(actData)
   setNotifications(notifData)
   setCategories(catData)
   setNotices(noticesData)
   setMeetings(meetingsData)
  } catch (e) {
   console.error('Failed to load data', e)
  }
  setInitialLoading(false)
 }, [currentUser, setGoals, setTasks, setUsers, setActivities, setNotifications, setCategories, setNotices, setMeetings])

 /* eslint-disable react-hooks/set-state-in-effect */
 useEffect(() => {
  if (!currentUser) return
  void loadData()
  const interval = setInterval(() => void loadData(), 10000)
  return () => clearInterval(interval)
 }, [currentUser, loadData])
 /* eslint-enable react-hooks/set-state-in-effect */

 // If not mounted yet, render loading (prevents hydration mismatch with Zustand persist)
 if (!mounted) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="text-center space-y-4">
     <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white text-xl font-bold mx-auto animate-pulse">BG</div>
     <p className="text-muted-foreground">Loading...</p>
    </div>
   </div>
  )
 }

 if (!currentUser) return <LoginScreen />

 if (initialLoading) {
  return (
   <div className="min-h-screen flex items-center justify-center">
    <div className="text-center space-y-4">
     <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-white text-xl font-bold mx-auto animate-pulse">BG</div>
     <p className="text-muted-foreground">Loading dashboard...</p>
    </div>
   </div>
  )
 }

 const isManager = currentUser.role === 'MANAGER' || currentUser.role === 'OPERATIONS_LEAD'

 return (
  <TooltipProvider>
   <div className="min-h-screen flex flex-col">
    <AppHeader />
    <div className="flex flex-1">
     <AppSidebar />
     <main className="flex-1 p-4 md:p-6 overflow-auto">
      <div className="max-w-7xl mx-auto">
       {activeView === 'dashboard' && (isManager ? <ManagerDashboard /> : <TeamMemberDashboard />)}
       {activeView === 'goals' && <GoalsView />}
       {activeView === 'tasks' && <AllTasksView />}
       {activeView === 'team' && <TeamView />}
       {activeView === 'analytics' && <AnalyticsView />}
       {activeView === 'activity' && <ActivityView />}
       {activeView === 'notices' && <NoticesView />}
       {activeView === 'meetings' && <MeetingsView />}
      </div>
     </main>
    </div>
    {selectedTaskId && <TaskDetailPanel taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />}
    <footer className="border-t bg-background mt-auto">
     <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between text-xs text-muted-foreground">
      <span>Banaras Ghumo Dashboard &copy; {new Date().getFullYear()}</span>
      <span className="flex items-center gap-1">Built with <span className="text-red-500">❤</span> for Team Productivity</span>
     </div>
    </footer>
   </div>
  </TooltipProvider>
 )
}
