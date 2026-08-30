export type UserRole = 'MANAGER' | 'OPERATIONS_LEAD' | 'DEVELOPER' | 'MEMBER';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar: string;
  streak: number;
  lastCompletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskPriority = 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
export type GoalTimeframe = 'WEEKLY' | 'MONTHLY' | 'CUSTOM';
export type GoalStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type RecurringInterval = 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type NotificationType = 'TASK_ASSIGNED' | 'DEADLINE_WARNING' | 'TASK_COMPLETED' | 'INFO' | 'TASK_REASSIGNED';
export type ActivityAction =
  | 'GOAL_CREATED' | 'GOAL_COMPLETED'
  | 'TASK_CREATED' | 'TASK_ASSIGNED' | 'TASK_STARTED' | 'TASK_COMPLETED' | 'TASK_REASSIGNED'
  | 'COMMENT_ADDED' | 'ATTACHMENT_UPLOADED';

export interface Goal {
  id: string;
  title: string;
  description: string | null;
  timeframe: GoalTimeframe;
  startDate: string;
  endDate: string | null;
  status: GoalStatus;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  creator?: User;
  _count?: { tasks: number };
  tasks?: Task[];
}

export interface Task {
  id: string;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  weightage: number;
  deadline: string | null;
  startedAt: string | null;
  completedAt: string | null;
  isRecurring: boolean;
  recurringParentId: string | null;
  recurringInterval: RecurringInterval | null;
  goalId: string;
  assigneeId: string;
  categoryId: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  goal?: Goal;
  assignee?: User;
  creator?: User;
  category?: Category;
  comments?: Comment[];
  attachments?: Attachment[];
  checklists?: TaskChecklist[];
  _count?: { checklists: number; completedChecklists: number };
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  user?: User;
}

export interface Attachment {
  id: string;
  fileName: string;
  fileData: string;
  fileType: string;
  taskId: string;
  uploadedBy: string;
  createdAt: string;
  user?: User;
}

export interface ActivityLog {
  id: string;
  action: ActivityAction;
  description: string;
  userId: string;
  goalId: string | null;
  taskId: string | null;
  createdAt: string;
  user?: User;
}

export interface AppNotification {
  id: string;
  message: string;
  ntype: NotificationType;
  userId: string;
  taskId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface TaskChecklist {
  id: string;
  title: string;
  isCompleted: boolean;
  taskId: string;
  createdAt: string;
}

export interface GoalTemplate {
  id: string;
  name: string;
  description: string | null;
  tasksJson: string;
  createdAt: string;
}

export interface DashboardStats {
  totalGoals: number;
  activeGoals: number;
  completedGoals: number;
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
  overallProgress: number;
}

export interface MemberProgress {
  userId: string;
  userName: string;
  userRole: string;
  avatar: string;
  streak: number;
  assigned: number;
  completed: number;
  pending: number;
  inProgress: number;
  completionRate: number;
  points: number;
}

export interface LeaderboardEntry {
  userId: string;
  userName: string;
  userRole: string;
  avatar: string;
  points: number;
  streak: number;
  tasksCompleted: number;
}

export interface ReportData {
  totalGoals: number;
  completedGoals: number;
  goalCompletionRate: number;
  totalTasks: number;
  completedTasks: number;
  taskCompletionRate: number;
  avgTimePerTask: number;
  members: MemberProgress[];
  goals: Goal[];
}

// ============ NOTICE TYPES ============
export type NoticePriority = 'low' | 'normal' | 'high' | 'urgent';

export interface Notice {
  id: string;
  title: string;
  content: string;
  priority: NoticePriority;
  isActive: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  creator?: { id: string; name: string; email: string; role: string; avatar: string } | null;
}

export const NOTICE_PRIORITY_CONFIG: Record<NoticePriority, { label: string; emoji: string; color: string; bg: string }> = {
  urgent: { label: 'Urgent', emoji: '🔴', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30 border-red-200 dark:border-red-800' },
  high: { label: 'High', emoji: '🟠', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800' },
  normal: { label: 'Normal', emoji: '🔵', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800' },
  low: { label: 'Low', emoji: '🟢', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/30 border-green-200 dark:border-green-800' },
};

// ============ MEETING TYPES ============
export type MeetingStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type AttendeeStatus = 'pending' | 'in' | 'out';

export interface MeetingAttendee {
  id: string;
  meetingId: string;
  userId: string;
  status: AttendeeStatus;
  individualConclusion: string | null;
  createdAt: string;
  updatedAt: string;
  user?: { id: string; name: string; email: string; role: string; avatar: string };
}

export interface MeetingConclusion {
  id: string;
  meetingId: string;
  finalConclusion: string;
  isAIGenerated: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Meeting {
  id: string;
  title: string;
  description: string | null;
  date: string;
  time: string;
  location: string | null;
  agenda: string | null;
  status: MeetingStatus;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  creator?: { id: string; name: string; email: string; role: string; avatar: string } | null;
  attendees?: MeetingAttendee[];
  conclusion?: MeetingConclusion | null;
}

export const MEETING_STATUS_CONFIG: Record<MeetingStatus, { label: string; color: string; bg: string }> = {
  scheduled: { label: 'Scheduled', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  in_progress: { label: 'In Progress', color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-100 dark:bg-amber-900/30' },
  completed: { label: 'Completed', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  cancelled: { label: 'Cancelled', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' },
};

export const ATTENDEE_STATUS_CONFIG: Record<AttendeeStatus, { label: string; color: string; bg: string }> = {
  pending: { label: 'Pending', color: 'text-slate-500', bg: 'bg-slate-100 dark:bg-slate-800' },
  in: { label: 'In Meeting', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
  out: { label: 'Left', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/30' },
};

export const PRIORITY_CONFIG: Record<TaskPriority, { label: string; emoji: string; color: string; bg: string }> = {
  URGENT: { label: 'Urgent', emoji: '🚨', color: 'text-red-600 dark:text-red-400', bg: 'bg-red-100 dark:bg-red-900/30' },
  HIGH: { label: 'High', emoji: '🔴', color: 'text-orange-600 dark:text-orange-400', bg: 'bg-orange-100 dark:bg-orange-900/30' },
  MEDIUM: { label: 'Medium', emoji: '🟡', color: 'text-yellow-600 dark:text-yellow-400', bg: 'bg-yellow-100 dark:bg-yellow-900/30' },
  LOW: { label: 'Low', emoji: '🟢', color: 'text-green-600 dark:text-green-400', bg: 'bg-green-100 dark:bg-green-900/30' },
};

export const STATUS_CONFIG: Record<TaskStatus, { label: string; color: string; bg: string }> = {
  TODO: { label: 'To-Do', color: 'text-slate-600 dark:text-slate-300', bg: 'bg-slate-100 dark:bg-slate-800' },
  IN_PROGRESS: { label: 'In Progress', color: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-100 dark:bg-blue-900/30' },
  COMPLETED: { label: 'Completed', color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-100 dark:bg-emerald-900/30' },
};

export const DEFAULT_CATEGORIES: Omit<Category, 'id'>[] = [
  { name: 'Content', color: '#8b5cf6' },
  { name: 'Development', color: '#3b82f6' },
  { name: 'Social Media', color: '#ec4899' },
  { name: 'Design', color: '#f59e0b' },
  { name: 'Marketing', color: '#10b981' },
];

export const GOAL_TEMPLATES_DATA = [
  {
    name: 'Content Launch Plan',
    description: 'Launch V1 & Publish 30 Reels - complete content launch checklist',
    tasks: [
      { title: 'Finalize content calendar for 30 reels', priority: 'URGENT' as TaskPriority, category: 'Content', weightage: 2 },
      { title: 'Shoot first 10 reel videos', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 2 },
      { title: 'Edit & add captions to 10 reels', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 2 },
      { title: 'Design 30 reel thumbnails', priority: 'MEDIUM' as TaskPriority, category: 'Design', weightage: 1 },
      { title: 'Write engaging captions & hashtags', priority: 'MEDIUM' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Set up analytics tracking', priority: 'HIGH' as TaskPriority, category: 'Development', weightage: 2 },
      { title: 'Create social media posting schedule', priority: 'MEDIUM' as TaskPriority, category: 'Social Media', weightage: 1 },
      { title: 'Shoot remaining 20 reel videos', priority: 'URGENT' as TaskPriority, category: 'Content', weightage: 3 },
      { title: 'Edit remaining 20 reels', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 3 },
      { title: 'Publish all 30 reels on schedule', priority: 'URGENT' as TaskPriority, category: 'Social Media', weightage: 3 },
    ],
  },
  {
    name: 'Website Revamp',
    description: 'Complete website redesign and development sprint',
    tasks: [
      { title: 'Audit current website performance', priority: 'HIGH' as TaskPriority, category: 'Development', weightage: 1 },
      { title: 'Design new homepage wireframes', priority: 'URGENT' as TaskPriority, category: 'Design', weightage: 2 },
      { title: 'Develop new navigation system', priority: 'HIGH' as TaskPriority, category: 'Development', weightage: 2 },
      { title: 'Build responsive mobile layouts', priority: 'HIGH' as TaskPriority, category: 'Development', weightage: 2 },
      { title: 'Create landing page content', priority: 'MEDIUM' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Implement SEO optimizations', priority: 'MEDIUM' as TaskPriority, category: 'Development', weightage: 1 },
      { title: 'Set up analytics & tracking', priority: 'MEDIUM' as TaskPriority, category: 'Development', weightage: 1 },
      { title: 'Test on all browsers & devices', priority: 'HIGH' as TaskPriority, category: 'Development', weightage: 2 },
    ],
  },
  {
    name: 'Weekly Content Sprint',
    description: 'One week content production sprint',
    tasks: [
      { title: 'Plan 7 daily content ideas', priority: 'URGENT' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Create Monday post/reel', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Create Tuesday post/reel', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Create Wednesday post/reel', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Create Thursday post/reel', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Create Friday post/reel', priority: 'HIGH' as TaskPriority, category: 'Content', weightage: 1 },
      { title: 'Weekly analytics review & report', priority: 'MEDIUM' as TaskPriority, category: 'Social Media', weightage: 2 },
    ],
  },
];
