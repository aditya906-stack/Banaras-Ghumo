import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Task, Goal, ActivityLog, AppNotification, Category, MemberProgress, DashboardStats, LeaderboardEntry, Notice, Meeting } from './types';

interface AppState {
  currentUser: User | null;
  setCurrentUser: (user: User) => void;
  logout: () => void;

  goals: Goal[];
  setGoals: (goals: Goal[]) => void;
  addGoal: (goal: Goal) => void;
  updateGoal: (id: string, data: Partial<Goal>) => void;
  removeGoal: (id: string) => void;

  tasks: Task[];
  setTasks: (tasks: Task[]) => void;
  addTask: (task: Task) => void;
  updateTask: (id: string, data: Partial<Task>) => void;
  removeTask: (id: string) => void;

  categories: Category[];
  setCategories: (categories: Category[]) => void;

  activities: ActivityLog[];
  setActivities: (activities: ActivityLog[]) => void;
  addActivity: (activity: ActivityLog) => void;

  notifications: AppNotification[];
  setNotifications: (notifications: AppNotification[]) => void;
  addNotification: (notification: AppNotification) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  unreadCount: () => number;

  users: User[];
  setUsers: (users: User[]) => void;

  notices: Notice[];
  setNotices: (notices: Notice[]) => void;

  meetings: Meeting[];
  setMeetings: (meetings: Meeting[]) => void;

  selectedMeetingId: string | null;
  setSelectedMeetingId: (id: string | null) => void;

  activeView: 'dashboard' | 'goals' | 'tasks' | 'team' | 'analytics' | 'activity' | 'notices' | 'meetings';
  setActiveView: (view: AppState['activeView']) => void;

  selectedGoalId: string | null;
  setSelectedGoalId: (id: string | null) => void;

  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;

  taskFilters: {
    status: string;
    priority: string;
    assigneeId: string;
    categoryId: string;
    search: string;
  };
  setTaskFilter: (key: string, value: string) => void;
  resetTaskFilters: () => void;

  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

const defaultFilters = {
  status: '',
  priority: '',
  assigneeId: '',
  categoryId: '',
  search: '',
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      setCurrentUser: (user) => set({ currentUser: user }),
      logout: () => set({ currentUser: null, activeView: 'dashboard' }),

      goals: [],
      setGoals: (goals) => set({ goals }),
      addGoal: (goal) => set((s) => ({ goals: [goal, ...s.goals] })),
      updateGoal: (id, data) => set((s) => ({
        goals: s.goals.map((g) => (g.id === id ? { ...g, ...data } : g)),
      })),
      removeGoal: (id) => set((s) => ({ goals: s.goals.filter((g) => g.id !== id) })),

      tasks: [],
      setTasks: (tasks) => set({ tasks }),
      addTask: (task) => set((s) => ({ tasks: [task, ...s.tasks] })),
      updateTask: (id, data) => set((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...data } : t)),
      })),
      removeTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      categories: [],
      setCategories: (categories) => set({ categories }),

      activities: [],
      setActivities: (activities) => set({ activities }),
      addActivity: (activity) => set((s) => ({ activities: [activity, ...s.activities] })),

      notifications: [],
      setNotifications: (notifications) => set({ notifications }),
      addNotification: (notification) => set((s) => ({ notifications: [notification, ...s.notifications] })),
      markNotificationRead: (id) => set((s) => ({
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      })),
      markAllNotificationsRead: () => set((s) => ({
        notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
      })),
      unreadCount: () => get().notifications.filter((n) => !n.isRead).length,

      users: [],
      setUsers: (users) => set({ users }),

      activeView: 'dashboard',
      setActiveView: (view) => set({ activeView: view }),

      selectedGoalId: null,
      setSelectedGoalId: (id) => set({ selectedGoalId: id }),

      selectedTaskId: null,
      setSelectedTaskId: (id) => set({ selectedTaskId: id }),

      taskFilters: { ...defaultFilters },
      setTaskFilter: (key, value) => set((s) => ({
        taskFilters: { ...s.taskFilters, [key]: value },
      })),
      resetTaskFilters: () => set({ taskFilters: { ...defaultFilters } }),

      notices: [],
      setNotices: (notices) => set({ notices }),

      meetings: [],
      setMeetings: (meetings) => set({ meetings }),

      selectedMeetingId: null,
      setSelectedMeetingId: (id) => set({ selectedMeetingId: id }),

      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
    }),
    {
      name: 'banaras-ghumo-store',
      partialize: (state) => ({
        currentUser: state.currentUser,
      }),
    }
  )
);

export function calcGoalProgress(tasks: Task[]): number {
  if (!tasks.length) return 0;
  const completed = tasks.filter((t) => t.status === 'COMPLETED').length;
  return Math.round((completed / tasks.length) * 100);
}

export function getDeadlineStatus(deadline: string | null): 'overdue' | 'urgent' | 'soon' | 'safe' | null {
  if (!deadline) return null;
  const now = new Date();
  const dl = new Date(deadline);
  const diffMs = dl.getTime() - now.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return 'overdue';
  if (diffDays < 1) return 'urgent';
  if (diffDays <= 2) return 'soon';
  return 'safe';
}

export function getMemberProgress(tasks: Task[], user: User): MemberProgress {
  const assigned = tasks.filter((t) => t.assigneeId === user.id);
  const completed = assigned.filter((t) => t.status === 'COMPLETED');
  const inProgress = assigned.filter((t) => t.status === 'IN_PROGRESS');
  const pending = assigned.filter((t) => t.status === 'TODO');
  const points = completed.reduce((sum, t) => sum + t.weightage * 10, 0);
  return {
    userId: user.id,
    userName: user.name,
    userRole: user.role,
    avatar: user.avatar,
    streak: user.streak,
    assigned: assigned.length,
    completed: completed.length,
    pending: pending.length,
    inProgress: inProgress.length,
    completionRate: assigned.length ? Math.round((completed.length / assigned.length) * 100) : 0,
    points,
  };
}

export function getLeaderboard(tasks: Task[], users: User[]): LeaderboardEntry[] {
  return users
    .map((u) => {
      const completed = tasks.filter((t) => t.assigneeId === u.id && t.status === 'COMPLETED');
      return {
        userId: u.id,
        userName: u.name,
        userRole: u.role,
        avatar: u.avatar,
        points: completed.reduce((sum, t) => sum + t.weightage * 10, 0),
        streak: u.streak,
        tasksCompleted: completed.length,
      };
    })
    .sort((a, b) => b.points - a.points || b.tasksCompleted - a.tasksCompleted);
}

export function getDashboardStats(goals: Goal[], tasks: Task[]): DashboardStats {
  const completedTasks = tasks.filter((t) => t.status === 'COMPLETED');
  const inProgressTasks = tasks.filter((t) => t.status === 'IN_PROGRESS');
  const now = new Date();
  const overdueTasks = tasks.filter(
    (t) => t.deadline && new Date(t.deadline) < now && t.status !== 'COMPLETED'
  );
  const overallProgress = tasks.length
    ? Math.round((completedTasks.length / tasks.length) * 100)
    : 0;

  return {
    totalGoals: goals.length,
    activeGoals: goals.filter((g) => g.status === 'ACTIVE').length,
    completedGoals: goals.filter((g) => g.status === 'COMPLETED').length,
    totalTasks: tasks.length,
    completedTasks: completedTasks.length,
    inProgressTasks: inProgressTasks.length,
    overdueTasks: overdueTasks.length,
    overallProgress,
  };
}
