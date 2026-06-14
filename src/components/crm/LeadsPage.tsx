'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { leadsAPI, usersAPI, clientsAPI } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from '@/components/ui/tooltip';
import { toast } from 'sonner';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  StickyNote,
  LayoutGrid,
  List,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Mail,
  Phone,
  Building2,
  DollarSign,
  User,
  Target,
  Users,
  Globe,
  Hash,
  GripVertical,
  FolderOpen,
} from 'lucide-react';
import { LEAD_STATUSES, LEAD_STATUS_KEYS, LEAD_SOURCES } from '@/lib/config/leadStatuses';
import type { LeadStatusKey } from '@/lib/config/leadStatuses';
import { LEADS, TERMS, PAGE_TITLES, MESSAGES, PLACEHOLDERS, DIALOGS, ACTIONS, EMPTY_STATES } from '@/lib/config/labels';
import { formatCurrency, getRelativeTime, getInitials } from '@/lib/format';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Lead {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: LeadStatusKey;
  value: number;
  source: string;
  notes: string;
  assignedTo: { _id: string; name: string; email: string } | string;
  clientId: { _id: string; name: string; company: string } | null;
  createdAt: string;
  updatedAt: string;
}

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: string;
}

interface ClientItem {
  _id: string;
  name: string;
  company: string;
}

// ─── Form defaults ───────────────────────────────────────────────────────────

const emptyLead = {
  name: '',
  email: '',
  phone: '',
  company: '',
  status: 'new' as const,
  value: 0,
  source: '',
  notes: '',
  assignedTo: '',
  clientId: '',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getSourceIcon(source: string) {
  switch (source) {
    case 'Website': return Globe;
    case 'Referral': return Users;
    case 'LinkedIn': return Building2;
    case 'Cold Call': return Phone;
    case 'Trade Show': return Target;
    default: return Hash;
  }
}

// ─── Sort ────────────────────────────────────────────────────────────────────

type SortField = 'name' | 'value' | 'status' | 'createdAt';
type SortDirection = 'asc' | 'desc';

// ─── Sort Icon (stable reference outside component) ──────────────────────────

function SortIcon({ field, sortField, sortDir }: { field: SortField; sortField: SortField; sortDir: SortDirection }) {
  if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/40" />;
  return sortDir === 'asc'
    ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />
    : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />;
}

// ─── Status Badge ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const config = LEAD_STATUSES[status as LeadStatusKey];
  if (!config) return <Badge variant="secondary">{status}</Badge>;
  const Icon = config.icon;
  return (
    <Badge variant="secondary" className={`${config.badgeClass} gap-1.5 font-medium text-xs border-0`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dotClass}`} />
      {config.label}
    </Badge>
  );
}

// ─── Sortable Card for Kanban ────────────────────────────────────────────────

function SortableLeadCard({ lead, onEdit, onDelete, isAdmin: isAdminProp }: {
  lead: Lead;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  isAdmin?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lead._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const assignedName = typeof lead.assignedTo === 'object' ? lead.assignedTo.name : '';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="bg-card rounded-lg border border-border/40 p-3 shadow-xs hover:shadow-sm transition-shadow cursor-default"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <p className="font-medium text-sm truncate">{lead.name}</p>
          {lead.company && (
            <p className="text-xs text-muted-foreground truncate mt-0.5">{lead.company}</p>
          )}
        </div>
        <button
          {...attributes}
          {...listeners}
          className="p-1 cursor-grab active:cursor-grabbing text-muted-foreground/50 hover:text-muted-foreground touch-none"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="mt-2 flex items-center gap-2">
        <StatusBadge status={lead.status} />
        {lead.value > 0 && (
          <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            {formatCurrency(lead.value)}
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          {assignedName ? (
            <>
              <Avatar className="h-4 w-4">
                <AvatarFallback className="text-[8px] bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                  {getInitials(assignedName)}
                </AvatarFallback>
              </Avatar>
              <span className="truncate max-w-[80px]">{assignedName}</span>
            </>
          ) : (
            <span>{TERMS.unassigned}</span>
          )}
        </div>
        <div className="flex items-center gap-0.5">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => onEdit(lead)}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{ACTIONS.edit}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {isAdminProp && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-red-500 hover:text-red-700"
                  onClick={() => onDelete(lead)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{ACTIONS.delete}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function LeadsPage() {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Data
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [clientList, setClientList] = useState<ClientItem[]>([]);
  const [loading, setLoading] = useState(true);

  // View & Filter
  const [viewMode, setViewMode] = useState<'table' | 'board'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Sort
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  // Dialogs
  const [showDialog, setShowDialog] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [formData, setFormData] = useState(emptyLead);
  const [saving, setSaving] = useState(false);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Note dialog
  const [noteTarget, setNoteTarget] = useState<Lead | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // DnD state
  const [activeId, setActiveId] = useState<string | null>(null);

  // ─── Fetch ────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      // Use allSettled so a single failure (e.g. users 403) doesn't block other data
      const [leadsResult, usersResult, clientsResult] = await Promise.allSettled([
        leadsAPI.list(token),
        usersAPI.list(token),
        clientsAPI.list(token),
      ]);
      if (leadsResult.status === 'fulfilled') {
        setLeads(leadsResult.value.leads || []);
      } else {
        toast.error(MESSAGES.leadsLoadFailed);
      }
      if (usersResult.status === 'fulfilled') {
        setUsers(usersResult.value.users || []);
      }
      if (clientsResult.status === 'fulfilled') {
        setClientList(clientsResult.value.clients || []);
      }
    } catch {
      toast.error(MESSAGES.leadsLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ─── Filtered & Sorted ───────────────────────────────────────────────────

  const filteredLeads = useMemo(() => {
    let result = [...leads];
    if (statusFilter !== 'all') {
      result = result.filter(l => l.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(l =>
        l.name.toLowerCase().includes(q) ||
        l.company.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        (typeof l.assignedTo === 'object' && l.assignedTo?.name?.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name': cmp = a.name.localeCompare(b.name); break;
        case 'value': cmp = a.value - b.value; break;
        case 'status': cmp = LEAD_STATUS_KEYS.indexOf(a.status) - LEAD_STATUS_KEYS.indexOf(b.status); break;
        case 'createdAt': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [leads, statusFilter, search, sortField, sortDir]);

  const leadsByStatus = useMemo(() => {
    const map: Record<string, Lead[]> = {};
    LEAD_STATUS_KEYS.forEach(s => { map[s] = []; });
    filteredLeads.forEach(l => {
      if (map[l.status]) map[l.status].push(l);
    });
    return map;
  }, [filteredLeads]);

  // ─── Sort handler ────────────────────────────────────────────────────────

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  }



  // ─── CRUD ────────────────────────────────────────────────────────────────

  function openCreate() {
    setEditingLead(null);
    setFormData(emptyLead);
    setShowDialog(true);
  }

  function openEdit(lead: Lead) {
    setEditingLead(lead);
    setFormData({
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      company: lead.company,
      status: lead.status,
      value: lead.value,
      source: lead.source,
      notes: lead.notes || '',
      assignedTo: typeof lead.assignedTo === 'object' ? lead.assignedTo._id : '',
      clientId: lead.clientId?._id || '',
    });
    setShowDialog(true);
  }

  async function handleSave() {
    if (!token || !formData.name.trim()) {
      toast.error(MESSAGES.nameRequired);
      return;
    }
    setSaving(true);
    try {
      const data: Record<string, unknown> = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        company: formData.company,
        status: formData.status,
        value: Number(formData.value) || 0,
        source: formData.source,
        notes: formData.notes,
      };
      if (formData.assignedTo) data.assignedTo = formData.assignedTo;
      if (formData.clientId) data.clientId = formData.clientId;

      if (editingLead) {
        await leadsAPI.update(token, editingLead._id, data);
        toast.success(MESSAGES.leadUpdated);
      } else {
        await leadsAPI.create(token, data);
        toast.success(MESSAGES.leadCreated);
      }
      setShowDialog(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.leadSaveFailed);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await leadsAPI.delete(token, deleteTarget._id);
      toast.success(MESSAGES.leadDeleted);
      setDeleteTarget(null);
      fetchData();
    } catch {
      toast.error(MESSAGES.leadDeleteFailed);
    } finally {
      setDeleting(false);
    }
  }

  async function handleAddNote() {
    if (!token || !noteTarget || !noteText.trim()) return;
    setSavingNote(true);
    try {
      await leadsAPI.addNote(token, noteTarget._id, noteText.trim());
      toast.success(MESSAGES.noteAdded);
      setNoteTarget(null);
      setNoteText('');
      fetchData();
    } catch {
      toast.error(MESSAGES.noteAddFailed);
    } finally {
      setSavingNote(false);
    }
  }

  // ─── DnD ─────────────────────────────────────────────────────────────────

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor),
  );

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  async function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;

    const activeLead = leads.find(l => l._id === active.id);
    if (!activeLead) return;

    // Determine target status from over container
    let targetStatus: string | null = null;
    const overId = String(over.id);

    // Check if over a column
    if (LEAD_STATUS_KEYS.includes(overId as LeadStatusKey)) {
      targetStatus = overId;
    } else {
      // Over a card - find which column it belongs to
      const overLead = leads.find(l => l._id === overId);
      if (overLead) {
        targetStatus = overLead.status;
      }
    }

    if (targetStatus && activeLead.status !== targetStatus) {
      // Optimistically update
      setLeads(prev => prev.map(l =>
        l._id === activeLead._id ? { ...l, status: targetStatus as Lead['status'] } : l
      ));
    }
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeLead = leads.find(l => l._id === active.id);
    if (!activeLead || !token) return;

    const overId = String(over.id);
    let targetStatus: string | null = null;

    if (LEAD_STATUS_KEYS.includes(overId as LeadStatusKey)) {
      targetStatus = overId;
    } else {
      const overLead = leads.find(l => l._id === overId);
      if (overLead) targetStatus = overLead.status;
    }

    if (targetStatus && activeLead.status !== targetStatus) {
      try {
        await leadsAPI.update(token, activeLead._id, { status: targetStatus });
        toast.success(MESSAGES.movedTo(LEAD_STATUSES[targetStatus as LeadStatusKey]?.label || targetStatus));
        fetchData();
      } catch {
        toast.error(MESSAGES.statusUpdateFailed);
        fetchData();
      }
    }
  }

  const activeLead = activeId ? leads.find(l => l._id === activeId) : null;

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border/50 bg-background">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold">{PAGE_TITLES.leads.title}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {PAGE_TITLES.leads.description}
              </p>
            </div>
            <Button
              onClick={openCreate}
              className="bg-emerald-600/90 hover:bg-emerald-700 text-white gap-2 h-8"
            >
              <Plus className="h-4 w-4" />
              {LEADS.addLead}
            </Button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60" />
              <Input
                placeholder={LEADS.searchLeads}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-8 bg-muted/30 border-border/50"
              />
            </div>

            {/* Status filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[160px] h-8 bg-muted/30 border-border/50">
                <SelectValue placeholder={LEADS.allStatuses} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{LEADS.allStatuses}</SelectItem>
                {LEAD_STATUS_KEYS.map(s => (
                  <SelectItem key={s} value={s}>
                    <span className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${LEAD_STATUSES[s].dotClass}`} />
                      {LEAD_STATUSES[s].label}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* View toggle */}
            <div className="flex items-center border border-border/50 rounded-md">
              <Button
                variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                size="sm"
                className={`h-8 px-3 rounded-r-none ${viewMode === 'table' ? 'bg-muted/70' : ''}`}
                onClick={() => setViewMode('table')}
              >
                <List className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'board' ? 'secondary' : 'ghost'}
                size="sm"
                className={`h-8 px-3 rounded-l-none ${viewMode === 'board' ? 'bg-muted/70' : ''}`}
                onClick={() => setViewMode('board')}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <LoadingSkeleton />
        ) : filteredLeads.length === 0 ? (
          <EmptyState hasFilters={search !== '' || statusFilter !== 'all'} onClear={() => { setSearch(''); setStatusFilter('all'); }} />
        ) : viewMode === 'table' ? (
          <TableView
            leads={filteredLeads}
            sortField={sortField}
            onSort={handleSort}
            SortIcon={({ field }) => <SortIcon field={field} sortField={sortField} sortDir={sortDir} />}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onNote={setNoteTarget}
            isAdmin={isAdmin}
          />
        ) : (
          <BoardView
            leadsByStatus={leadsByStatus}
            onEdit={openEdit}
            onDelete={setDeleteTarget}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            sensors={sensors}
            activeId={activeId}
            activeLead={activeLead}
            isAdmin={isAdmin}
          />
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingLead ? DIALOGS.updateLead : DIALOGS.createLead}</DialogTitle>
            <DialogDescription>
              {editingLead ? DIALOGS.updateLeadDesc : DIALOGS.addLeadDesc}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lead-name">{DIALOGS.fullName}</Label>
                <Input
                  id="lead-name"
                  value={formData.name}
                  onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                  placeholder={PLACEHOLDERS.contactName}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-company">{TERMS.company}</Label>
                <Input
                  id="lead-company"
                  value={formData.company}
                  onChange={e => setFormData(f => ({ ...f, company: e.target.value }))}
                  placeholder={PLACEHOLDERS.companyName}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="lead-email">{TERMS.email}</Label>
                <Input
                  id="lead-email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData(f => ({ ...f, email: e.target.value }))}
                  placeholder={PLACEHOLDERS.email}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-phone">{TERMS.phone}</Label>
                <Input
                  id="lead-phone"
                  value={formData.phone}
                  onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))}
                  placeholder={PLACEHOLDERS.phone}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{TERMS.status}</Label>
                <Select value={formData.status} onValueChange={v => setFormData(f => ({ ...f, status: v as Lead['status'] }))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_STATUS_KEYS.map(s => (
                      <SelectItem key={s} value={s}>
                        <span className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${LEAD_STATUSES[s].dotClass}`} />
                          {LEAD_STATUSES[s].label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="lead-value">{LEADS.valueLabel}</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="lead-value"
                    type="number"
                    value={formData.value || ''}
                    onChange={e => setFormData(f => ({ ...f, value: Number(e.target.value) || 0 }))}
                    className="pl-9"
                    placeholder={PLACEHOLDERS.leadValue}
                  />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{TERMS.source}</Label>
                <Select value={formData.source} onValueChange={v => setFormData(f => ({ ...f, source: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder={PLACEHOLDERS.selectSource} />
                  </SelectTrigger>
                  <SelectContent>
                    {LEAD_SOURCES.map(s => (
                      <SelectItem key={s} value={s}>{s}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{TERMS.assignedTo}</Label>
                <Select value={formData.assignedTo} onValueChange={v => setFormData(f => ({ ...f, assignedTo: v }))}>
                  <SelectTrigger>
                    <SelectValue placeholder={TERMS.unassigned} />
                  </SelectTrigger>
                  <SelectContent>
                    {users.map(u => (
                      <SelectItem key={u._id} value={u._id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{TERMS.client}</Label>
              <Select value={formData.clientId} onValueChange={v => setFormData(f => ({ ...f, clientId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder={PLACEHOLDERS.noClient} />
                </SelectTrigger>
                <SelectContent>
                  {clientList.map(c => (
                    <SelectItem key={c._id} value={c._id}>{c.name} — {c.company}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="lead-notes">{TERMS.notes}</Label>
              <Textarea
                id="lead-notes"
                value={formData.notes}
                onChange={e => setFormData(f => ({ ...f, notes: e.target.value }))}
                placeholder={PLACEHOLDERS.leadNotes}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>{ACTIONS.cancel}</Button>
            <Button
              onClick={handleSave}
              disabled={saving || !formData.name.trim()}
              className="bg-emerald-600/90 hover:bg-emerald-700 text-white"
            >
              {saving ? ACTIONS.saving : editingLead ? DIALOGS.updateLead : DIALOGS.createLead}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{DIALOGS.deleteLead}</AlertDialogTitle>
            <AlertDialogDescription>
              {MESSAGES.deleteConfirm('lead')} {MESSAGES.deleteWarning}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{ACTIONS.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? ACTIONS.deleting : ACTIONS.delete}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Note Dialog */}
      <Dialog open={!!noteTarget} onOpenChange={open => { if (!open) { setNoteTarget(null); setNoteText(''); } }}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <StickyNote className="h-4 w-4" />
              {LEADS.addNote} — {noteTarget?.name}
            </DialogTitle>
            <DialogDescription>{LEADS.addNoteDesc}</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder={PLACEHOLDERS.enterNote}
              rows={4}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setNoteTarget(null); setNoteText(''); }}>{ACTIONS.cancel}</Button>
            <Button
              onClick={handleAddNote}
              disabled={savingNote || !noteText.trim()}
              className="bg-emerald-600/90 hover:bg-emerald-700 text-white"
            >
              {savingNote ? ACTIONS.saving : LEADS.addNote}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Table View ──────────────────────────────────────────────────────────────

function TableView({
  leads,
  sortField,
  onSort,
  SortIcon,
  onEdit,
  onDelete,
  onNote,
  isAdmin: isAdminProp,
}: {
  leads: Lead[];
  sortField: SortField;
  onSort: (f: SortField) => void;
  SortIcon: ({ field }: { field: SortField }) => React.JSX.Element;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  onNote: (lead: Lead) => void;
  isAdmin?: boolean;
}) {
  return (
    <div className="h-full overflow-auto">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30 hover:bg-muted/30">
            <TableHead className="w-[260px]">
              <button onClick={() => onSort('name')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                {TERMS.nameCompany} <SortIcon field="name" />
              </button>
            </TableHead>
            <TableHead className="w-[140px]">
              <button onClick={() => onSort('status')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                {TERMS.status} <SortIcon field="status" />
              </button>
            </TableHead>
            <TableHead className="w-[120px]">
              <button onClick={() => onSort('value')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                {LEADS.valueLabel} <SortIcon field="value" />
              </button>
            </TableHead>
            <TableHead className="w-[120px]">{TERMS.source}</TableHead>
            <TableHead className="w-[160px]">{TERMS.assignedTo}</TableHead>
            <TableHead className="w-[100px]">
              <button onClick={() => onSort('createdAt')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                {TERMS.created} <SortIcon field="createdAt" />
              </button>
            </TableHead>
            <TableHead className="w-[60px] text-right">{ACTIONS.actions}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map(lead => {
            const assignedName = typeof lead.assignedTo === 'object' ? lead.assignedTo.name : '';
            const SourceIcon = getSourceIcon(lead.source);
            return (
              <TableRow key={lead._id} className="group">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8 border border-border/30">
                      <AvatarFallback className="bg-emerald-50 text-emerald-700 text-xs dark:bg-emerald-950/30 dark:text-emerald-400">
                        {getInitials(lead.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{lead.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.company || lead.email}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <StatusBadge status={lead.status} />
                </TableCell>
                <TableCell>
                  <span className="font-medium text-sm">
                    {lead.value > 0 ? formatCurrency(lead.value) : '—'}
                  </span>
                </TableCell>
                <TableCell>
                  {lead.source ? (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <SourceIcon className="h-3.5 w-3.5" />
                      {lead.source}
                    </span>
                  ) : '—'}
                </TableCell>
                <TableCell>
                  {assignedName ? (
                    <span className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Avatar className="h-5 w-5">
                        <AvatarFallback className="text-[8px] bg-muted text-muted-foreground">
                          {getInitials(assignedName)}
                        </AvatarFallback>
                      </Avatar>
                      {assignedName}
                    </span>
                  ) : (
                    <span className="text-sm text-muted-foreground/50">{TERMS.unassigned}</span>
                  )}
                </TableCell>
                <TableCell>
                  <span className="text-xs text-muted-foreground">
                    {getRelativeTime(lead.createdAt)}
                  </span>
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem onClick={() => onEdit(lead)} className="gap-2">
                        <Pencil className="h-3.5 w-3.5" /> {ACTIONS.edit}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onNote(lead)} className="gap-2">
                        <StickyNote className="h-3.5 w-3.5" /> {LEADS.addNote}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {isAdminProp && (
                      <DropdownMenuItem onClick={() => onDelete(lead)} className="gap-2 text-red-600 focus:text-red-600">
                        <Trash2 className="h-3.5 w-3.5" /> {ACTIONS.delete}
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
    </div>
  );
}

// ─── Board View ──────────────────────────────────────────────────────────────

function BoardView({
  leadsByStatus,
  onEdit,
  onDelete,
  onDragStart,
  onDragOver,
  onDragEnd,
  sensors,
  activeId,
  activeLead,
  isAdmin: isAdminProp,
}: {
  leadsByStatus: Record<string, Lead[]>;
  onEdit: (lead: Lead) => void;
  onDelete: (lead: Lead) => void;
  onDragStart: (e: DragStartEvent) => void;
  onDragOver: (e: DragOverEvent) => void;
  onDragEnd: (e: DragEndEvent) => void;
  sensors: ReturnType<typeof useSensors>;
  activeId: string | null;
  activeLead: Lead | undefined;
}) {
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
    >
      <div className="h-full overflow-x-auto overflow-y-hidden p-4 sm:p-6">
        <div className="flex gap-4 h-full min-w-max">
          {LEAD_STATUS_KEYS.map(status => {
            const config = LEAD_STATUSES[status];
            const columnLeads = leadsByStatus[status] || [];
            const totalValue = columnLeads.reduce((sum, l) => sum + l.value, 0);
            const Icon = config.icon;

            return (
              <div
                key={status}
                className={`w-[280px] flex-shrink-0 flex flex-col rounded-lg border border-border/40 ${config.columnBg}`}
              >
                {/* Column Header */}
                <div className="flex-shrink-0 px-3 py-3 border-b border-inherit">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium text-sm">{config.label}</span>
                      <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full bg-card text-xs font-medium text-muted-foreground border border-border/30">
                        {columnLeads.length}
                      </span>
                    </div>
                    {totalValue > 0 && (
                      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(totalValue)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Cards */}
                <SortableContext items={columnLeads.map(l => l._id)} strategy={verticalListSortingStrategy}>
                  <ScrollArea className="flex-1 px-2 py-2">
                    <div className="space-y-2 min-h-[60px]">
                      {columnLeads.length === 0 && (
                        <div className="flex items-center justify-center h-16 text-xs text-muted-foreground/50 border-2 border-dashed border-border/30 rounded-lg">
                          {LEADS.dropHere}
                        </div>
                      )}
                      {columnLeads.map(lead => (
                        <SortableLeadCard
                          key={lead._id}
                          lead={lead}
                          onEdit={onEdit}
                          onDelete={onDelete}
                          isAdmin={isAdminProp}
                        />
                      ))}
                    </div>
                  </ScrollArea>
                </SortableContext>
              </div>
            );
          })}
        </div>
      </div>
      <DragOverlay>
        {activeLead ? (
          <div className="bg-card rounded-lg border border-border/40 p-3 shadow-lg w-[260px]">
            <p className="font-medium text-sm">{activeLead.name}</p>
            {activeLead.company && <p className="text-xs text-muted-foreground mt-0.5">{activeLead.company}</p>}
            <div className="mt-2 flex items-center gap-2">
              <StatusBadge status={activeLead.status} />
              {activeLead.value > 0 && (
                <span className="text-xs font-medium text-emerald-600">{formatCurrency(activeLead.value)}</span>
              )}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-9 w-40" />
      </div>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

// ─── Empty State ─────────────────────────────────────────────────────────────

function EmptyState({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="text-center max-w-sm">
        <div className="mx-auto w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-4">
          <FolderOpen className="h-6 w-6 text-muted-foreground/40" />
        </div>
        <h3 className="text-sm font-medium mb-1">
          {hasFilters ? LEADS.noMatching : LEADS.noneYet}
        </h3>
        <p className="text-sm text-muted-foreground mb-4">
          {hasFilters
            ? EMPTY_STATES.tryAdjustingSearch
            : EMPTY_STATES.addFirstLead}
        </p>
        {hasFilters && (
          <Button variant="outline" size="sm" onClick={onClear}>{ACTIONS.clearFilters}</Button>
        )}
      </div>
    </div>
  );
}
