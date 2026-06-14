'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { tasksAPI, usersAPI } from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import {
  DndContext,
  DragOverlay,
  useDraggable,
  useDroppable,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  LayoutGrid,
  List,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Loader2,
  Calendar,
  ClipboardList,
  Kanban,
  Flag,
  AlertTriangle,
  GripVertical,
} from 'lucide-react';
import {
  TASK_STATUSES,
  TASK_STATUS_KEYS,
  TASK_PRIORITIES,
  TASK_PRIORITY_KEYS,
  type TaskStatusKey,
  type TaskPriorityKey,
} from '@/lib/config/taskStatuses';
import { TASKS, TERMS, ACTIONS, PAGE_TITLES, MESSAGES, PLACEHOLDERS, DIALOGS, EMPTY_STATES } from '@/lib/config/labels';
import { MS_PER_DAY } from '@/lib/config/app';
import { formatDate, getInitials } from '@/lib/format';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatusKey;
  priority: TaskPriorityKey;
  dueDate: string | null;
  assignedTo: { _id: string; name: string; email: string } | string;
  leadId?: { _id: string; name: string } | null;
  clientId?: { _id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: string;
}

// ─── Configuration (derived from shared config) ──────────────────────────────

/** Extended status config with columnAccent for the Kanban board */
const statusConfig: Record<string, {
  label: string;
  badgeClass: string;
  dotClass: string;
  icon: React.ElementType;
  columnAccent: string;
}> = {
  pending: { ...TASK_STATUSES.pending, columnAccent: 'border-t-amber-500' },
  in_progress: { ...TASK_STATUSES.in_progress, columnAccent: 'border-t-sky-500' },
  completed: { ...TASK_STATUSES.completed, columnAccent: 'border-t-emerald-500' },
};

const statusKeys = TASK_STATUS_KEYS;

/** Priority order derived from TASK_PRIORITIES.order */
const priorityOrder: Record<string, number> = Object.fromEntries(
  TASK_PRIORITY_KEYS.map(key => [key, TASK_PRIORITIES[key].order])
);

const statusOrder: Record<string, number> = Object.fromEntries(
  TASK_STATUS_KEYS.map((key, idx) => [key, idx + 1])
);

const emptyTask: {
  title: string;
  description: string;
  status: TaskStatusKey;
  priority: TaskPriorityKey;
  dueDate: string;
  assignedTo: string;
} = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  dueDate: '',
  assignedTo: '',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getAssignedName(assignedTo: Task['assignedTo']): string {
  if (!assignedTo) return TERMS.unassigned;
  if (typeof assignedTo === 'string') return TERMS.unassigned;
  return assignedTo.name || TERMS.unassigned;
}

function getDueDateDisplay(dueDate: string | null, status: string): {
  text: string;
  className: string;
} {
  if (!dueDate) return { text: TERMS.noDueDate, className: 'text-muted-foreground' };
  if (status === 'completed') {
    return { text: formatDate(dueDate, { month: 'short', day: 'numeric' }), className: 'text-muted-foreground' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((due.getTime() - today.getTime()) / MS_PER_DAY);

  if (diffDays < 0) return { text: TASKS.overdueBy(Math.abs(diffDays)), className: 'text-red-600 dark:text-red-400 font-medium' };
  if (diffDays === 0) return { text: TASKS.dueToday, className: 'text-amber-600 dark:text-amber-400 font-medium' };
  if (diffDays === 1) return { text: TASKS.dueTomorrow, className: 'text-amber-600 dark:text-amber-400' };
  if (diffDays <= 7) return { text: TASKS.dueInDays(diffDays), className: 'text-muted-foreground' };
  return { text: formatDate(dueDate, { month: 'short', day: 'numeric' }), className: 'text-muted-foreground' };
}

// ─── Sort ────────────────────────────────────────────────────────────────────

type SortField = 'title' | 'priority' | 'status' | 'dueDate';
type SortDirection = 'asc' | 'desc';

// ─── Kanban Draggable Card ───────────────────────────────────────────────────

function KanbanTaskCard({ task, onEdit, onDelete, isAdmin: isAdminProp }: {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  isAdmin?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: task._id,
    data: { task },
  });
  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 50,
  } : undefined;
  const priConfig = TASK_PRIORITIES[task.priority] || TASK_PRIORITIES.medium;
  const dueDisplay = getDueDateDisplay(task.dueDate, task.status);
  const assigneeName = getAssignedName(task.assignedTo);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-card border border-border/40 rounded-lg p-3 shadow-xs hover:shadow-sm transition-shadow cursor-grab active:cursor-grabbing ${
        isDragging ? 'opacity-50 rotate-2 shadow-lg' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <div {...attributes} {...listeners} className="flex-shrink-0 cursor-grab text-muted-foreground/50 hover:text-muted-foreground">
            <GripVertical className="h-3.5 w-3.5" />
          </div>
          <span className="text-sm font-medium truncate">{task.title}</span>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0 flex-shrink-0">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-36">
            <DropdownMenuItem onClick={() => onEdit(task)}>
              <Pencil className="h-3.5 w-3.5 mr-2" /> {ACTIONS.edit}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {isAdminProp && (
            <DropdownMenuItem onClick={() => onDelete(task._id)} className="text-red-600 focus:text-red-600">
              <Trash2 className="h-3.5 w-3.5 mr-2" /> {ACTIONS.delete}
            </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {task.description && (
        <p className="text-xs text-muted-foreground line-clamp-2 mb-2 pl-5">{task.description}</p>
      )}

      <div className="flex items-center justify-between gap-2 pl-5">
        <div className="flex items-center gap-1.5">
          <Badge variant="secondary" className={`text-[10px] px-1.5 py-0 h-5 font-medium ${priConfig.badgeClass}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${priConfig.dotClass} mr-1`} />
            {priConfig.label}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5">
          {task.dueDate && (
            <span className={`text-[10px] flex items-center gap-0.5 ${dueDisplay.className}`}>
              <Calendar className="h-3 w-3" />
              {dueDisplay.text}
            </span>
          )}
        </div>
      </div>

      {assigneeName !== TERMS.unassigned && (
        <div className="flex items-center gap-1.5 mt-2 pl-5">
          <Avatar className="h-5 w-5">
            <AvatarFallback className="text-[8px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
              {getInitials(assigneeName)}
            </AvatarFallback>
          </Avatar>
          <span className="text-[10px] text-muted-foreground truncate">{assigneeName}</span>
        </div>
      )}
    </div>
  );
}

// ─── Kanban Column ───────────────────────────────────────────────────────────

function KanbanColumn({ status, tasks, onEdit, onDelete, isAdmin: isAdminProp }: {
  status: string;
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  isAdmin?: boolean;
}) {
  const config = statusConfig[status] || statusConfig.pending;
  const Icon = config.icon;
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-lg border border-border/40 border-t-4 ${config.columnAccent} bg-muted/20 min-h-[300px] transition-colors ${
        isOver ? 'bg-emerald-50/50 dark:bg-emerald-950/20' : ''
      }`}
    >
      <div className="p-3 border-b border-border/30 bg-card/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="text-sm font-semibold">{config.label}</span>
            <Badge variant="secondary" className="h-5 px-1.5 text-[10px] font-normal">
              {tasks.length}
            </Badge>
          </div>
        </div>
      </div>
      <div className="flex-1 p-2 space-y-2">
        {tasks.map(task => (
          <KanbanTaskCard
            key={task._id}
            task={task}
            onEdit={onEdit}
            onDelete={onDelete}
            isAdmin={isAdminProp}
          />
        ))}
        {tasks.length === 0 && (
          <div className="flex items-center justify-center h-24 text-muted-foreground text-xs">
            {TASKS.dropTasksHere}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function TasksPage() {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [formData, setFormData] = useState(emptyTask);
  const [submitting, setSubmitting] = useState(false);

  // Users for assignment
  const [users, setUsers] = useState<UserItem[]>([]);

  // Sort
  const [sortField, setSortField] = useState<SortField>('priority');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Drag
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  // ─── Data Fetching ────────────────────────────────────────────────────────

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      const res = await tasksAPI.list(token, params.toString());
      setTasks(res.tasks || []);
    } catch {
      toast.error(MESSAGES.tasksLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, priorityFilter]);

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    try {
      const res = await usersAPI.list(token);
      setUsers(res.users || []);
    } catch {
      // silent
    }
  }, [token]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);
  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ─── Filtered & Sorted Tasks ──────────────────────────────────────────────

  const filteredTasks = useMemo(() => {
    let result = [...tasks];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(t =>
        t.title.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        getAssignedName(t.assignedTo).toLowerCase().includes(q)
      );
    }
    return result;
  }, [tasks, searchQuery]);

  const sortedTasks = useMemo(() => {
    const result = [...filteredTasks];
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'title': cmp = a.title.localeCompare(b.title); break;
        case 'priority': cmp = (priorityOrder[a.priority] ?? 0) - (priorityOrder[b.priority] ?? 0); break;
        case 'status': cmp = (statusOrder[a.status] ?? 0) - (statusOrder[b.status] ?? 0); break;
        case 'dueDate': cmp = (a.dueDate || '9999') < (b.dueDate || '9999') ? -1 : 1; break;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [filteredTasks, sortField, sortDirection]);

  // ─── Stats ────────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const total = tasks.length || 1;
    const pending = tasks.filter(t => t.status === 'pending').length;
    const inProgress = tasks.filter(t => t.status === 'in_progress').length;
    const completed = tasks.filter(t => t.status === 'completed').length;
    const overdueCount = tasks.filter(t => {
      if (!t.dueDate || t.status === 'completed') return false;
      return new Date(t.dueDate) < new Date(new Date().toDateString());
    }).length;
    return { total: tasks.length, pending, inProgress, completed, overdue: overdueCount, completedPct: Math.round((completed / total) * 100) };
  }, [tasks]);

  // ─── CRUD Handlers ───────────────────────────────────────────────────────

  const handleCreate = async () => {
    if (!token) return;
    if (!formData.title.trim()) { toast.error(MESSAGES.titleRequired); return; }
    setSubmitting(true);
    try {
      const data = { ...formData, dueDate: formData.dueDate || null };
      await tasksAPI.create(token, data);
      toast.success(MESSAGES.taskCreated);
      setShowCreateModal(false);
      setFormData(emptyTask);
      fetchTasks();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.taskCreateFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!token || !editingTask) return;
    setSubmitting(true);
    try {
      const data = { ...formData, dueDate: formData.dueDate || null };
      await tasksAPI.update(token, editingTask._id, data);
      toast.success(MESSAGES.taskUpdated);
      setEditingTask(null);
      setFormData(emptyTask);
      fetchTasks();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.taskUpdateFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    try {
      await tasksAPI.delete(token, id);
      toast.success(MESSAGES.taskDeleted);
      fetchTasks();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.taskDeleteFailed);
    }
  };

  const openEdit = (task: Task) => {
    setFormData({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '',
      assignedTo: typeof task.assignedTo === 'string' ? task.assignedTo : task.assignedTo?._id || '',
    });
    setEditingTask(task);
  };

  const openCreate = () => {
    setFormData({
      ...emptyTask,
      assignedTo: user?.role === 'sales' ? ((user as unknown as Record<string, unknown>)._id as string) || '' : '',
    });
    setShowCreateModal(true);
  };

  // ─── Sort Handler ─────────────────────────────────────────────────────────

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/50" />;
    return sortDirection === 'asc'
      ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />
      : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />;
  };

  // ─── Drag Handlers ────────────────────────────────────────────────────────

  const handleDragStart = (event: DragStartEvent) => {
    setActiveTaskId(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveTaskId(null);
    const { active, over } = event;
    if (!over || !token) return;

    const taskId = active.id as string;
    const newStatus = over.id as string;

    // Only proceed if dropped on a column
    if (!statusKeys.includes(newStatus as TaskStatusKey)) return;

    const task = tasks.find(t => t._id === taskId);
    if (!task || task.status === newStatus) return;

    try {
      await tasksAPI.update(token, taskId, { status: newStatus });
      toast.success(MESSAGES.taskMovedTo(statusConfig[newStatus]?.label || newStatus));
      fetchTasks();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.taskMoveFailed);
    }
  };

  // ─── Task Form Dialog ─────────────────────────────────────────────────────

  const TaskFormDialog = ({ open, onOpenChange, onSubmit, title }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSubmit: () => void;
    title: string;
  }) => (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {editingTask ? DIALOGS.updateTaskDesc : DIALOGS.createTaskDesc}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="task-title">{DIALOGS.titleLabel}</Label>
            <Input
              id="task-title"
              value={formData.title}
              onChange={e => setFormData(d => ({ ...d, title: e.target.value }))}
              placeholder={PLACEHOLDERS.taskTitle}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="task-desc">{TERMS.description}</Label>
            <Textarea
              id="task-desc"
              value={formData.description}
              onChange={e => setFormData(d => ({ ...d, description: e.target.value }))}
              placeholder={PLACEHOLDERS.taskDescription}
              rows={3}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>{TERMS.status}</Label>
              <Select value={formData.status} onValueChange={v => setFormData(d => ({ ...d, status: v as TaskStatusKey }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_STATUS_KEYS.map(key => (
                    <SelectItem key={key} value={key}>{TASK_STATUSES[key].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>{TERMS.priority}</Label>
              <Select value={formData.priority} onValueChange={v => setFormData(d => ({ ...d, priority: v as TaskPriorityKey }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TASK_PRIORITY_KEYS.map(key => (
                    <SelectItem key={key} value={key}>{TASK_PRIORITIES[key].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="task-due">{TERMS.dueDate}</Label>
              <Input
                id="task-due"
                type="date"
                value={formData.dueDate}
                onChange={e => setFormData(d => ({ ...d, dueDate: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>{TERMS.assignedTo}</Label>
              <Select value={formData.assignedTo} onValueChange={v => setFormData(d => ({ ...d, assignedTo: v }))}>
                <SelectTrigger><SelectValue placeholder={PLACEHOLDERS.selectUser} /></SelectTrigger>
                <SelectContent>
                  {users.map(u => (
                    <SelectItem key={u._id} value={u._id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{ACTIONS.cancel}</Button>
          <Button
            onClick={onSubmit}
            disabled={submitting || !formData.title.trim()}
            className="bg-emerald-600/90 hover:bg-emerald-700 text-white"
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {submitting ? ACTIONS.saving : editingTask ? DIALOGS.updateTask : DIALOGS.createTask}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  // ─── Loading Skeleton ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-36" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
        {viewMode === 'table' ? (
          <Card><CardContent className="p-0"><div className="space-y-2 p-4">{[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12" />)}</div></CardContent></Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{[1, 2, 3].map(i => <Skeleton key={i} className="h-64" />)}</div>
        )}
      </div>
    );
  }

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight flex items-center gap-2">
            <ClipboardList className="h-5 w-5 text-emerald-600" />
            {PAGE_TITLES.tasks.title}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {stats.pending} pending · {stats.inProgress} in progress · {stats.completed} completed
            {stats.overdue > 0 && <span className="text-red-600 ml-1">· {stats.overdue} {TASKS.overdue}</span>}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          {/* View Toggle */}
          <div className="flex items-center border rounded-lg p-0.5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('table')}
              className={`h-8 px-3 gap-1.5 rounded-md text-xs font-medium ${
                viewMode === 'table'
                  ? 'bg-emerald-600/90 text-white hover:bg-emerald-700'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="h-3.5 w-3.5" /> {ACTIONS.table}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setViewMode('board')}
              className={`h-8 px-3 gap-1.5 rounded-md text-xs font-medium ${
                viewMode === 'board'
                  ? 'bg-emerald-600/90 text-white hover:bg-emerald-700'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" /> {ACTIONS.board}
            </Button>
          </div>
          <Button onClick={openCreate} className="gap-2 bg-emerald-600/90 hover:bg-emerald-700 text-white h-8">
            <Plus className="h-4 w-4" /> {DIALOGS.createTask}
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="border-l-4 border-l-amber-400 bg-amber-50/[0.02]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-amber-50 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
              {React.createElement(TASK_STATUSES.pending.icon, { className: 'h-5 w-5 text-amber-600 dark:text-amber-400' })}
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.pending}</p>
              <p className="text-xs text-muted-foreground">{TASK_STATUSES.pending.label}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-sky-400 bg-sky-50/[0.02]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center flex-shrink-0">
              {React.createElement(TASK_STATUSES.in_progress.icon, { className: 'h-5 w-5 text-sky-600 dark:text-sky-400' })}
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.inProgress}</p>
              <p className="text-xs text-muted-foreground">{TASK_STATUSES.in_progress.label}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-400 bg-emerald-50/[0.02]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
              {React.createElement(TASK_STATUSES.completed.icon, { className: 'h-5 w-5 text-emerald-600 dark:text-emerald-400' })}
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.completed}</p>
              <p className="text-xs text-muted-foreground">{TASK_STATUSES.completed.label} ({stats.completedPct}%)</p>
            </div>
          </CardContent>
        </Card>
        <Card className={`border-l-4 ${stats.overdue > 0 ? 'border-l-red-400 bg-red-50/[0.02]' : 'border-l-slate-300 dark:border-l-slate-600'} bg-slate-50/[0.02]`}>
          <CardContent className="p-4 flex items-center gap-3">
            <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
              stats.overdue > 0 ? 'bg-red-50 dark:bg-red-900/30' : 'bg-muted/50'
            }`}>
              <AlertTriangle className={`h-5 w-5 ${stats.overdue > 0 ? 'text-red-600 dark:text-red-400' : 'text-slate-400'}`} />
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.overdue}</p>
              <p className="text-xs text-muted-foreground">{TASKS.overdue}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <div className="relative flex-1 min-w-0 w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={PLACEHOLDERS.taskSearch}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <Select value={statusFilter || 'all'} onValueChange={v => setStatusFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40 h-9">
                <SelectValue placeholder={PLACEHOLDERS.allStatuses} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{PLACEHOLDERS.allStatuses}</SelectItem>
                {TASK_STATUS_KEYS.map(key => (
                  <SelectItem key={key} value={key}>{TASK_STATUSES[key].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={priorityFilter || 'all'} onValueChange={v => setPriorityFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40 h-9">
                <SelectValue placeholder={PLACEHOLDERS.allPriorities} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{PLACEHOLDERS.allPriorities}</SelectItem>
                {TASK_PRIORITY_KEYS.map(key => (
                  <SelectItem key={key} value={key}>{TASK_PRIORITIES[key].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(statusFilter || priorityFilter || searchQuery) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 text-muted-foreground"
                onClick={() => { setStatusFilter(''); setPriorityFilter(''); setSearchQuery(''); }}
              >
                {ACTIONS.clearFilters}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Content */}
      {viewMode === 'table' ? (
        /* Table View */
        <Card>
          <CardContent className="p-0">
            {sortedTasks.length === 0 ? (
              <div className="text-center py-16">
                <ClipboardList className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
                <p className="text-muted-foreground font-medium">{TASKS.noTasksFound}</p>
                <p className="text-sm text-muted-foreground/70 mt-1">{EMPTY_STATES.createTaskToStart}</p>
                <Button onClick={openCreate} className="mt-4 gap-2 bg-emerald-600/90 hover:bg-emerald-700 text-white" size="sm">
                  <Plus className="h-4 w-4" /> {DIALOGS.createTask}
                </Button>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="cursor-pointer select-none w-[300px]" onClick={() => handleSort('title')}>
                      <div className="flex items-center gap-1">{TERMS.title} <SortIcon field="title" /></div>
                    </TableHead>
                    <TableHead className="cursor-pointer select-none w-[120px]" onClick={() => handleSort('status')}>
                      <div className="flex items-center gap-1">{TERMS.status} <SortIcon field="status" /></div>
                    </TableHead>
                    <TableHead className="cursor-pointer select-none w-[110px]" onClick={() => handleSort('priority')}>
                      <div className="flex items-center gap-1">{TERMS.priority} <SortIcon field="priority" /></div>
                    </TableHead>
                    <TableHead className="cursor-pointer select-none w-[140px]" onClick={() => handleSort('dueDate')}>
                      <div className="flex items-center gap-1">{TERMS.dueDate} <SortIcon field="dueDate" /></div>
                    </TableHead>
                    <TableHead className="w-[150px]">{TERMS.assignedTo}</TableHead>
                    <TableHead className="w-[60px] text-right">{ACTIONS.actions}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedTasks.map(task => {
                    const sConfig = statusConfig[task.status] || statusConfig.pending;
                    const pConfig = TASK_PRIORITIES[task.priority] || TASK_PRIORITIES.medium;
                    const dueDisplay = getDueDateDisplay(task.dueDate, task.status);
                    const assigneeName = getAssignedName(task.assignedTo);
                    const SIcon = sConfig.icon;

                    return (
                      <TableRow key={task._id} className="group">
                        <TableCell>
                          <div className="flex items-center gap-2 min-w-0">
                            <Flag className={`h-4 w-4 flex-shrink-0 ${
                              task.priority === 'high' ? 'text-red-500' :
                              task.priority === 'medium' ? 'text-amber-500' : 'text-slate-400'
                            }`} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium truncate">{task.title}</p>
                              {task.description && (
                                <p className="text-xs text-muted-foreground line-clamp-1">{task.description}</p>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-xs font-medium gap-1 ${sConfig.badgeClass}`}>
                            <SIcon className="h-3 w-3" />
                            {sConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-xs font-medium ${pConfig.badgeClass}`}>
                            {pConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground/50" />
                            <span className={`text-xs ${dueDisplay.className}`}>{dueDisplay.text}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="text-[9px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                                {getInitials(assigneeName)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs truncate max-w-[90px]">{assigneeName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onClick={() => openEdit(task)}>
                                <Pencil className="h-3.5 w-3.5 mr-2" /> {ACTIONS.edit}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {isAdmin && (
                              <DropdownMenuItem onClick={() => handleDelete(task._id)} className="text-red-600 focus:text-red-600">
                                <Trash2 className="h-3.5 w-3.5 mr-2" /> {ACTIONS.delete}
                              </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      ) : (
        /* Board View */
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {statusKeys.map(status => (
              <KanbanColumn
                key={status}
                status={status}
                tasks={filteredTasks.filter(t => t.status === status)}
                onEdit={openEdit}
                onDelete={handleDelete}
                isAdmin={isAdmin}
              />
            ))}
          </div>
          <DragOverlay>
            {activeTaskId ? (
              <div className="bg-card border rounded-lg p-3 shadow-xl rotate-2">
                <p className="text-sm font-medium">{tasks.find(t => t._id === activeTaskId)?.title}</p>
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {/* Create Dialog */}
      <TaskFormDialog
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onSubmit={handleCreate}
        title={DIALOGS.createTask}
      />

      {/* Edit Dialog */}
      <TaskFormDialog
        open={!!editingTask}
        onOpenChange={open => { if (!open) setEditingTask(null); }}
        onSubmit={handleUpdate}
        title={DIALOGS.updateTask}
      />
    </div>
  );
}
