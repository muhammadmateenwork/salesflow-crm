'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { clientsAPI, usersAPI } from '@/services/api';
import { INTERACTION_TYPES } from '@/lib/config/interactionTypes';
import { CLIENTS, TERMS, ACTIONS, PAGE_TITLES, MESSAGES, PLACEHOLDERS, DIALOGS, EMPTY_STATES } from '@/lib/config/labels';
import { getRelativeTime, getInitials, formatDate } from '@/lib/format';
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet';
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
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Building2,
  MapPin,
  User,
  Eye,
  MessageSquarePlus,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  FolderOpen,
  Clock,
  Briefcase,
  ChevronRight,
  Send,
  MessageCircle,
} from 'lucide-react';

// ─── Types ───────────────────────────────────────────────────────────────────

interface Interaction {
  _id: string;
  type: string;
  note: string;
  date: string;
}

interface Client {
  _id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  address: string;
  managedBy: { _id: string; name: string; email: string } | string;
  leadCount?: number;
  interactions?: Interaction[];
  createdAt: string;
  updatedAt: string;
}

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const emptyClient = {
  name: '',
  email: '',
  phone: '',
  company: '',
  address: '',
  managedBy: '',
};

// ─── Sort ────────────────────────────────────────────────────────────────────

type SortField = 'name' | 'company' | 'email' | 'createdAt' | 'leadCount';
type SortDir = 'asc' | 'desc';

// ─── Sort Icon (stable reference outside component) ──────────────────────────

function SortIcon({ field, sortField, sortDir }: { field: SortField; sortField: SortField; sortDir: SortDir }) {
  if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/40" />;
  return sortDir === 'asc'
    ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />
    : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />;
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function ClientsPage() {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Data
  const [clients, setClients] = useState<Client[]>([]);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter
  const [search, setSearch] = useState('');

  // Sort
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  // Dialogs
  const [showDialog, setShowDialog] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState(emptyClient);
  const [saving, setSaving] = useState(false);

  // Delete
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Detail Sheet
  const [detailClient, setDetailClient] = useState<Client | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Add Interaction
  const [interactionType, setInteractionType] = useState('note');
  const [interactionNote, setInteractionNote] = useState('');
  const [savingInteraction, setSavingInteraction] = useState(false);

  // ─── Fetch ────────────────────────────────────────────────────────────────

  const fetchData = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      // Use allSettled so a single failure (e.g. users 403) doesn't block other data
      const [clientsResult, usersResult] = await Promise.allSettled([
        clientsAPI.list(token),
        usersAPI.list(token),
      ]);
      if (clientsResult.status === 'fulfilled') {
        setClients(clientsResult.value.clients || []);
      } else {
        toast.error(MESSAGES.clientsLoadFailed);
      }
      if (usersResult.status === 'fulfilled') {
        setUsers(usersResult.value.users || []);
      }
    } catch {
      toast.error(MESSAGES.clientsLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ─── Filtered & Sorted ───────────────────────────────────────────────────

  const filteredClients = useMemo(() => {
    let result = [...clients];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (typeof c.managedBy === 'object' && c.managedBy?.name?.toLowerCase().includes(q))
      );
    }
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name': cmp = a.name.localeCompare(b.name); break;
        case 'company': cmp = a.company.localeCompare(b.company); break;
        case 'email': cmp = a.email.localeCompare(b.email); break;
        case 'createdAt': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
        case 'leadCount': cmp = (a.leadCount || 0) - (b.leadCount || 0); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [clients, search, sortField, sortDir]);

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
    setEditingClient(null);
    setFormData(emptyClient);
    setShowDialog(true);
  }

  function openEdit(client: Client) {
    setEditingClient(client);
    setFormData({
      name: client.name,
      email: client.email,
      phone: client.phone,
      company: client.company,
      address: client.address || '',
      managedBy: typeof client.managedBy === 'object' ? client.managedBy._id : '',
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
        address: formData.address,
      };
      if (formData.managedBy) data.managedBy = formData.managedBy;

      if (editingClient) {
        await clientsAPI.update(token, editingClient._id, data);
        toast.success(MESSAGES.clientUpdated);
      } else {
        await clientsAPI.create(token, data);
        toast.success(MESSAGES.clientCreated);
      }
      setShowDialog(false);
      fetchData();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.clientSaveFailed);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!token || !deleteTarget) return;
    setDeleting(true);
    try {
      await clientsAPI.delete(token, deleteTarget._id);
      toast.success(MESSAGES.clientDeleted);
      if (detailClient?._id === deleteTarget._id) setDetailClient(null);
      setDeleteTarget(null);
      fetchData();
    } catch {
      toast.error(MESSAGES.clientDeleteFailed);
    } finally {
      setDeleting(false);
    }
  }

  // ─── Detail Sheet ────────────────────────────────────────────────────────

  async function openDetail(client: Client) {
    setDetailClient(client);
    setDetailLoading(true);
    try {
      if (token) {
        const res = await clientsAPI.get(token, client._id);
        setDetailClient(res.client || res);
      }
    } catch {
      // Fallback to list data
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleAddInteraction() {
    if (!token || !detailClient || !interactionNote.trim()) return;
    setSavingInteraction(true);
    try {
      await clientsAPI.addInteraction(token, detailClient._id, interactionType, interactionNote.trim());
      toast.success(MESSAGES.interactionAdded);
      setInteractionNote('');
      // Refresh detail
      const res = await clientsAPI.get(token, detailClient._id);
      setDetailClient(res.client || res);
      fetchData();
    } catch {
      toast.error(MESSAGES.interactionAddFailed);
    } finally {
      setSavingInteraction(false);
    }
  }

  // ─── Render ──────────────────────────────────────────────────────────────

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-border/50 bg-background">
        <div className="px-4 sm:px-6 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold">{PAGE_TITLES.clients.title}</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                {PAGE_TITLES.clients.description}
              </p>
            </div>
            <Button
              onClick={openCreate}
              className="bg-emerald-600/90 hover:bg-emerald-700 text-white gap-2 h-8"
            >
              <Plus className="h-4 w-4" />
              {CLIENTS.addClient}
            </Button>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground/60" />
              <Input
                placeholder={PLACEHOLDERS.clientSearch}
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-8 bg-muted/30 border-border/50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <LoadingSkeleton />
        ) : filteredClients.length === 0 ? (
          <EmptyState hasFilters={search !== ''} onClear={() => setSearch('')} />
        ) : (
          <div className="h-full overflow-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30">
                  <TableHead className="w-[260px]">
                    <button onClick={() => handleSort('name')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                      {TERMS.nameCompany} <SortIcon field="name" sortField={sortField} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="w-[200px]">
                    <button onClick={() => handleSort('email')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                      {TERMS.email} <SortIcon field="email" sortField={sortField} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="w-[160px]">{TERMS.phone}</TableHead>
                  <TableHead className="w-[160px]">{TERMS.manager}</TableHead>
                  <TableHead className="w-[100px]">
                    <button onClick={() => handleSort('leadCount')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                      {TERMS.leads} <SortIcon field="leadCount" sortField={sortField} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="w-[100px]">
                    <button onClick={() => handleSort('createdAt')} className="flex items-center gap-1.5 hover:text-foreground transition-colors">
                      {TERMS.created} <SortIcon field="createdAt" sortField={sortField} sortDir={sortDir} />
                    </button>
                  </TableHead>
                  <TableHead className="w-[60px] text-right">{ACTIONS.actions}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.map(client => {
                  const managerName = typeof client.managedBy === 'object' ? client.managedBy.name : '';
                  return (
                    <TableRow
                      key={client._id}
                      className="group cursor-pointer"
                      onClick={() => openDetail(client)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8 border border-border/30">
                            <AvatarFallback className="bg-emerald-50 text-emerald-700 text-xs dark:bg-emerald-950/30 dark:text-emerald-400">
                              {getInitials(client.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium text-sm truncate">{client.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {client.company || TERMS.noCompany}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground truncate block max-w-[180px]">
                          {client.email || '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">
                          {client.phone || '—'}
                        </span>
                      </TableCell>
                      <TableCell>
                        {managerName ? (
                          <span className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Avatar className="h-5 w-5">
                              <AvatarFallback className="text-[8px] bg-muted text-muted-foreground">
                                {getInitials(managerName)}
                              </AvatarFallback>
                            </Avatar>
                            {managerName}
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground/50">{TERMS.unassigned}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-medium text-xs">
                          {client.leadCount || 0}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs text-muted-foreground">
                          {getRelativeTime(client.createdAt)}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={e => e.stopPropagation()}
                            >
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-44" onClick={e => e.stopPropagation()}>
                            <DropdownMenuItem onClick={() => openDetail(client)} className="gap-2">
                              <Eye className="h-3.5 w-3.5" /> {ACTIONS.viewDetails}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => openEdit(client)} className="gap-2">
                              <Pencil className="h-3.5 w-3.5" /> {ACTIONS.edit}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            {isAdmin && (
                            <DropdownMenuItem onClick={() => setDeleteTarget(client)} className="gap-2 text-red-600 focus:text-red-600">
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
        )}
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingClient ? DIALOGS.updateClient : DIALOGS.createClient}</DialogTitle>
            <DialogDescription>
              {editingClient ? CLIENTS.updateClientInfo : CLIENTS.addNewClient}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client-name">{DIALOGS.fullName}</Label>
                <Input
                  id="client-name"
                  value={formData.name}
                  onChange={e => setFormData(f => ({ ...f, name: e.target.value }))}
                  placeholder={PLACEHOLDERS.clientName}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client-company">{TERMS.company}</Label>
                <Input
                  id="client-company"
                  value={formData.company}
                  onChange={e => setFormData(f => ({ ...f, company: e.target.value }))}
                  placeholder={PLACEHOLDERS.companyName}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client-email">{TERMS.email}</Label>
                <Input
                  id="client-email"
                  type="email"
                  value={formData.email}
                  onChange={e => setFormData(f => ({ ...f, email: e.target.value }))}
                  placeholder={PLACEHOLDERS.email}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="client-phone">{TERMS.phone}</Label>
                <Input
                  id="client-phone"
                  value={formData.phone}
                  onChange={e => setFormData(f => ({ ...f, phone: e.target.value }))}
                  placeholder={CLIENTS.phonePlaceholder}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-address">{TERMS.address}</Label>
              <Input
                id="client-address"
                value={formData.address}
                onChange={e => setFormData(f => ({ ...f, address: e.target.value }))}
                placeholder={CLIENTS.addressPlaceholder}
              />
            </div>
            <div className="space-y-2">
              <Label>{TERMS.accountManager}</Label>
              <Select value={formData.managedBy} onValueChange={v => setFormData(f => ({ ...f, managedBy: v }))}>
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>{ACTIONS.cancel}</Button>
            <Button
              onClick={handleSave}
              disabled={saving || !formData.name.trim()}
              className="bg-emerald-600/90 hover:bg-emerald-700 text-white"
            >
              {saving ? ACTIONS.saving : editingClient ? DIALOGS.updateClient : DIALOGS.createClient}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => { if (!open) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{DIALOGS.deleteClient}</AlertDialogTitle>
            <AlertDialogDescription>
              {MESSAGES.deleteConfirm('client')} {MESSAGES.deleteWarning}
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

      {/* Client Detail Sheet */}
      <Sheet open={!!detailClient} onOpenChange={open => { if (!open) setDetailClient(null); }}>
        <SheetContent side="right" className="w-full sm:max-w-lg p-0">
          {detailClient && (
            <div className="h-full flex flex-col">
              {/* Header */}
              <SheetHeader className="px-6 pt-6 pb-4 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-4">
                  <Avatar className="h-12 w-12 border-2 border-emerald-200 dark:border-emerald-800">
                    <AvatarFallback className="bg-emerald-100 text-emerald-700 text-lg dark:bg-emerald-900/40 dark:text-emerald-400">
                      {getInitials(detailClient.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <SheetTitle className="text-lg">{detailClient.name}</SheetTitle>
                    <SheetDescription className="truncate">
                      {detailClient.company || TERMS.noCompany}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <ScrollArea className="flex-1">
                <div className="p-6 space-y-6">
                  {/* Contact Info */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                      {CLIENTS.contactInfo}
                    </h4>
                    <div className="space-y-3">
                      {detailClient.email && (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-900/30">
                            <Mail className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">{TERMS.email}</p>
                            <p className="text-sm text-gray-900 dark:text-gray-100 truncate">{detailClient.email}</p>
                          </div>
                        </div>
                      )}
                      {detailClient.phone && (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-900/30">
                            <Phone className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">{TERMS.phone}</p>
                            <p className="text-sm text-gray-900 dark:text-gray-100">{detailClient.phone}</p>
                          </div>
                        </div>
                      )}
                      {detailClient.address && (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/30">
                            <MapPin className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">{TERMS.address}</p>
                            <p className="text-sm text-gray-900 dark:text-gray-100">{detailClient.address}</p>
                          </div>
                        </div>
                      )}
                      {typeof detailClient.managedBy === 'object' && detailClient.managedBy?.name && (
                        <div className="flex items-center gap-3">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-900/30">
                            <User className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs text-gray-500 dark:text-gray-400">{TERMS.accountManager}</p>
                            <p className="text-sm text-gray-900 dark:text-gray-100">{detailClient.managedBy.name}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Stats */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                      {CLIENTS.overview}
                    </h4>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
                        <p className="text-xs text-gray-500 dark:text-gray-400">{TERMS.leads}</p>
                        <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">{detailClient.leadCount || 0}</p>
                      </div>
                      <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-3">
                        <p className="text-xs text-gray-500 dark:text-gray-400">{CLIENTS.clientSince}</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{formatDate(detailClient.createdAt)}</p>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Add Interaction */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                      {CLIENTS.logInteraction}
                    </h4>
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        {Object.entries(INTERACTION_TYPES).map(([key, cfg]) => {
                          const Icon = cfg.icon;
                          return (
                            <TooltipProvider key={key}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    onClick={() => setInteractionType(key)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors border ${
                                      interactionType === key
                                        ? `${cfg.badgeClass} ${cfg.iconClass} border-current/20`
                                        : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800'
                                    }`}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                    {cfg.label}
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>{ACTIONS.log} {cfg.label}</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          );
                        })}
                      </div>
                      <div className="flex gap-2">
                        <Textarea
                          value={interactionNote}
                          onChange={e => setInteractionNote(e.target.value)}
                          placeholder={`Add a ${INTERACTION_TYPES[interactionType as keyof typeof INTERACTION_TYPES]?.label.toLowerCase() || 'note'}...`}
                          rows={2}
                          className="flex-1"
                        />
                        <Button
                          onClick={handleAddInteraction}
                          disabled={savingInteraction || !interactionNote.trim()}
                          size="icon"
                          className="self-end bg-emerald-600/90 hover:bg-emerald-700 text-white h-9 w-9"
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Interaction History */}
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3">
                      {CLIENTS.interactionHistory}
                    </h4>
                    {(!detailClient.interactions || detailClient.interactions.length === 0) ? (
                      <div className="text-center py-6">
                        <MessageCircle className="h-8 w-8 text-gray-300 dark:text-gray-600 mx-auto mb-2" />
                        <p className="text-sm text-gray-500 dark:text-gray-400">{CLIENTS.noInteractions}</p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{CLIENTS.logFirstInteraction}</p>
                      </div>
                    ) : (
                      <div className="space-y-0">
                        {detailClient.interactions
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                          .map((interaction, idx) => {
                            const cfg = INTERACTION_TYPES[interaction.type as keyof typeof INTERACTION_TYPES] || INTERACTION_TYPES.note;
                            const Icon = cfg.icon;
                            return (
                              <div
                                key={interaction._id || idx}
                                className="flex gap-3 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0"
                              >
                                <div className={`flex-shrink-0 w-8 h-8 rounded-lg ${cfg.badgeClass} flex items-center justify-center`}>
                                  <Icon className={`h-4 w-4 ${cfg.iconClass}`} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className={`text-xs font-medium ${cfg.iconClass}`}>{cfg.label}</span>
                                    <span className="text-xs text-gray-400 dark:text-gray-500">
                                      {getRelativeTime(interaction.date)}
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-700 dark:text-gray-300 mt-0.5">
                                    {interaction.note}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                </div>
              </ScrollArea>

              {/* Footer Actions */}
              <div className="flex-shrink-0 border-t border-gray-200 dark:border-gray-800 px-6 py-4 bg-white dark:bg-gray-950">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 gap-2"
                    onClick={() => { openEdit(detailClient); setDetailClient(null); }}
                  >
                    <Pencil className="h-4 w-4" />
                    {`${ACTIONS.edit} ${PAGE_TITLES.clients.title}`}
                  </Button>
                  {isAdmin && (
                  <Button
                    variant="outline"
                    className="gap-2 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 border-red-200 dark:border-red-800"
                    onClick={() => { setDeleteTarget(detailClient); setDetailClient(null); }}
                  >
                    <Trash2 className="h-4 w-4" />
                    {ACTIONS.delete}
                  </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function LoadingSkeleton() {
  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-64" />
      </div>
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-4 w-20" />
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
        <div className="mx-auto w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mb-4">
          <FolderOpen className="h-6 w-6 text-gray-400" />
        </div>
        <h3 className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">
          {hasFilters ? EMPTY_STATES.noMatchingClients : EMPTY_STATES.noClients}
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          {hasFilters
            ? EMPTY_STATES.tryAdjustingSearchCriteria
            : EMPTY_STATES.addFirstClient}
        </p>
        {hasFilters && (
          <Button variant="outline" size="sm" onClick={onClear}>{ACTIONS.clearFilters}</Button>
        )}
      </div>
    </div>
  );
}
