'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { usersAPI } from '@/services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Users,
  Shield,
  User,
  MoreHorizontal,
  Mail,
  Loader2,
  Eye,
  EyeOff,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  UserPlus,
  CalendarDays,
} from 'lucide-react';
import { USER_ROLES, USER_ROLE_KEYS, type UserRoleKey } from '@/lib/config/userRoles';
import { USERS, TERMS, ACTIONS, PAGE_TITLES, MESSAGES, PLACEHOLDERS, DIALOGS, EMPTY_STATES } from '@/lib/config/labels';
import { getInitials, formatDate } from '@/lib/format';

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserItem {
  _id: string;
  name: string;
  email: string;
  role: 'admin' | 'sales';
  createdAt: string;
  updatedAt: string;
}

// ─── Sort ────────────────────────────────────────────────────────────────────

type SortField = 'name' | 'email' | 'role' | 'createdAt';
type SortDirection = 'asc' | 'desc';

// ─── Sort Icon (stable reference outside component) ──────────────────────────

function SortIcon({ field, sortField, sortDir }: { field: SortField; sortField: SortField; sortDir: SortDirection }) {
  if (sortField !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-muted-foreground/50" />;
  return sortDir === 'asc'
    ? <ArrowUp className="h-3.5 w-3.5 text-emerald-600" />
    : <ArrowDown className="h-3.5 w-3.5 text-emerald-600" />;
}

// ─── Empty Form ──────────────────────────────────────────────────────────────

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'sales' as 'admin' | 'sales',
};

// ─── User Form Dialog (stable reference outside component) ──────────────────

function UserFormDialog({
  open,
  onOpenChange,
  onSubmit,
  title,
  editingUser,
  formData,
  setFormData,
  submitting,
  showPassword,
  setShowPassword,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  title: string;
  editingUser: UserItem | null;
  formData: typeof emptyForm;
  setFormData: React.Dispatch<React.SetStateAction<typeof emptyForm>>;
  submitting: boolean;
  showPassword: boolean;
  setShowPassword: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[450px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {editingUser ? DIALOGS.updateUserDesc : DIALOGS.addUserDesc}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="user-name">{DIALOGS.fullName}</Label>
            <Input
              id="user-name"
              value={formData.name}
              onChange={e => setFormData(d => ({ ...d, name: e.target.value }))}
              placeholder={PLACEHOLDERS.userName}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="user-email">{DIALOGS.emailLabel}</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="user-email"
                type="email"
                value={formData.email}
                onChange={e => setFormData(d => ({ ...d, email: e.target.value }))}
                placeholder={PLACEHOLDERS.userEmail}
                className="pl-9"
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="user-password">
              {DIALOGS.passwordLabel} {!editingUser && '*'}
              {editingUser && <span className="text-muted-foreground font-normal ml-1">({PLACEHOLDERS.keepCurrentPasswordHint})</span>}
            </Label>
            <div className="relative">
              <Input
                id="user-password"
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={e => setFormData(d => ({ ...d, password: e.target.value }))}
                placeholder={editingUser ? PLACEHOLDERS.keepCurrentPassword : PLACEHOLDERS.minPassword}
                className="pr-10"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
          <div className="grid gap-2">
            <Label>{DIALOGS.roleLabel}</Label>
            <Select value={formData.role} onValueChange={v => setFormData(d => ({ ...d, role: v as 'admin' | 'sales' }))}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {USER_ROLE_KEYS.map(key => {
                  const RIcon = USER_ROLES[key].icon;
                  return (
                    <SelectItem key={key} value={key}>
                      <div className="flex items-center gap-2">
                        <RIcon className={`h-3.5 w-3.5 ${USER_ROLES[key].iconClass}`} />
                        {USER_ROLES[key].label}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{ACTIONS.cancel}</Button>
          <Button
            onClick={onSubmit}
            disabled={submitting || !formData.name.trim() || !formData.email.trim() || (!editingUser && !formData.password.trim())}
            className="bg-emerald-600/90 hover:bg-emerald-700 text-white"
          >
            {submitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {editingUser ? DIALOGS.updateUser : DIALOGS.addUser}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function UsersPage() {
  const { token, user: currentUser } = useAuth();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [deleteUser, setDeleteUser] = useState<UserItem | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  // ─── Fetch Users ─────────────────────────────────────────────────────────

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await usersAPI.list(token);
      setUsers(res.users || []);
    } catch {
      toast.error(MESSAGES.usersLoadFailed);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ─── Filtered & Sorted ───────────────────────────────────────────────────

  const filteredUsers = useMemo(() => {
    let result = [...users];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(u =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q)
      );
    }
    if (roleFilter) {
      result = result.filter(u => u.role === roleFilter);
    }
    return result;
  }, [users, searchQuery, roleFilter]);

  const sortedUsers = useMemo(() => {
    const result = [...filteredUsers];
    result.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'name': cmp = a.name.localeCompare(b.name); break;
        case 'email': cmp = a.email.localeCompare(b.email); break;
        case 'role': cmp = a.role.localeCompare(b.role); break;
        case 'createdAt': cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(); break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return result;
  }, [filteredUsers, sortField, sortDir]);

  // ─── Stats ────────────────────────────────────────────────────────────────

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter(u => u.role === 'admin').length;
    const sales = users.filter(u => u.role === 'sales').length;
    return { total, admins, sales };
  }, [users]);

  // ─── CRUD Handlers ───────────────────────────────────────────────────────

  const handleCreate = async () => {
    if (!token) return;
    if (!formData.name.trim()) { toast.error(MESSAGES.nameRequired); return; }
    if (!formData.email.trim()) { toast.error(MESSAGES.emailRequired); return; }
    if (!formData.password.trim()) { toast.error(MESSAGES.passwordRequired); return; }
    setSubmitting(true);
    try {
      await usersAPI.create(token, { ...formData });
      toast.success(MESSAGES.userCreated);
      setShowCreateModal(false);
      setFormData(emptyForm);
      fetchUsers();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.userCreateFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async () => {
    if (!token || !editingUser) return;
    if (!formData.name.trim()) { toast.error(MESSAGES.nameRequired); return; }
    if (!formData.email.trim()) { toast.error(MESSAGES.emailRequired); return; }
    setSubmitting(true);
    try {
      const data: Record<string, unknown> = {
        name: formData.name,
        email: formData.email,
        role: formData.role,
      };
      if (formData.password.trim()) {
        data.password = formData.password;
      }
      await usersAPI.update(token, editingUser._id, data);
      toast.success(MESSAGES.userUpdated);
      setEditingUser(null);
      setFormData(emptyForm);
      fetchUsers();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.userUpdateFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!token || !deleteUser) return;
    try {
      await usersAPI.delete(token, deleteUser._id);
      toast.success(MESSAGES.userDeleted);
      setDeleteUser(null);
      fetchUsers();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : MESSAGES.userDeleteFailed);
    }
  };

  const openEdit = (u: UserItem) => {
    setFormData({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
    });
    setEditingUser(u);
  };

  const openCreate = () => {
    setFormData(emptyForm);
    setShowCreateModal(true);
  };

  // ─── Sort Handler ─────────────────────────────────────────────────────────

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };



  // ─── Loading Skeleton ─────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-20" />)}
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="space-y-2 p-4">
              {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-14" />)}
            </div>
          </CardContent>
        </Card>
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
            <Users className="h-5 w-5 text-emerald-600" />
            {PAGE_TITLES.users.title}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {PAGE_TITLES.users.description}
          </p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate} className="gap-2 bg-emerald-600/90 hover:bg-emerald-700 text-white h-8">
            <UserPlus className="h-4 w-4" /> {USERS.addUsers}
          </Button>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-emerald-400 bg-emerald-50/[0.02]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
              <Users className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.total}</p>
              <p className="text-xs text-muted-foreground">{USERS.totalUsers}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-emerald-300 bg-emerald-50/[0.02]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
              <Shield className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.admins}</p>
              <p className="text-xs text-muted-foreground">{USERS.admins}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-sky-400 bg-sky-50/[0.02]">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-sky-50 dark:bg-sky-900/30 flex items-center justify-center flex-shrink-0">
              <User className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            </div>
            <div>
              <p className="text-2xl font-semibold">{stats.sales}</p>
              <p className="text-xs text-muted-foreground">{USERS.salesReps}</p>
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
                placeholder={USERS.searchUsers}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
            <Select value={roleFilter || 'all'} onValueChange={v => setRoleFilter(v === 'all' ? '' : v)}>
              <SelectTrigger className="w-full sm:w-40 h-9">
                <SelectValue placeholder={USERS.allRoles} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{USERS.allRoles}</SelectItem>
                {USER_ROLE_KEYS.map(key => (
                  <SelectItem key={key} value={key}>{USER_ROLES[key].label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(searchQuery || roleFilter) && (
              <Button
                variant="ghost"
                size="sm"
                className="h-9 text-muted-foreground"
                onClick={() => { setSearchQuery(''); setRoleFilter(''); }}
              >
                {ACTIONS.clearFilters}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {sortedUsers.length === 0 ? (
            <div className="text-center py-16">
              <Users className="h-12 w-12 text-muted-foreground/50 mx-auto mb-3" />
              <p className="text-muted-foreground font-medium">{EMPTY_STATES.noUsers}</p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                {searchQuery || roleFilter ? EMPTY_STATES.noUsersHint : EMPTY_STATES.noUsersStart}
              </p>
              {isAdmin && !searchQuery && !roleFilter && (
                <Button onClick={openCreate} className="mt-4 gap-2 bg-emerald-600/90 hover:bg-emerald-700 text-white" size="sm">
                  <UserPlus className="h-4 w-4" /> {USERS.addUsers}
                </Button>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer select-none w-[250px]" onClick={() => handleSort('name')}>
                    <div className="flex items-center gap-1">{TERMS.name} <SortIcon field="name" sortField={sortField} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none w-[220px]" onClick={() => handleSort('email')}>
                    <div className="flex items-center gap-1">{TERMS.email} <SortIcon field="email" sortField={sortField} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none w-[120px]" onClick={() => handleSort('role')}>
                    <div className="flex items-center gap-1">{TERMS.role} <SortIcon field="role" sortField={sortField} sortDir={sortDir} /></div>
                  </TableHead>
                  <TableHead className="cursor-pointer select-none w-[140px]" onClick={() => handleSort('createdAt')}>
                    <div className="flex items-center gap-1">{TERMS.created} <SortIcon field="createdAt" sortField={sortField} sortDir={sortDir} /></div>
                  </TableHead>
                  {isAdmin && (
                    <TableHead className="w-[60px] text-right">{ACTIONS.actions}</TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedUsers.map(u => {
                  const rConfig = USER_ROLES[u.role as UserRoleKey] || USER_ROLES.sales;
                  const RIcon = rConfig.icon;
                  const isSelf = currentUser?._id === u._id;

                  return (
                    <TableRow key={u._id} className="group">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className={`text-xs font-medium ${rConfig.badgeClass}`}>
                              {getInitials(u.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="text-sm font-medium truncate">{u.name}</p>
                            {isSelf && (
                              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">{TERMS.you}</span>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-muted-foreground">{u.email}</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className={`text-xs font-medium gap-1 ${rConfig.badgeClass}`}>
                          <RIcon className="h-3 w-3" />
                          {rConfig.label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="h-3.5 w-3.5 text-muted-foreground/50" />
                          <span className="text-xs text-muted-foreground">{formatDate(u.createdAt)}</span>
                        </div>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-40">
                              <DropdownMenuItem onClick={() => openEdit(u)}>
                                <Pencil className="h-3.5 w-3.5 mr-2" /> {ACTIONS.edit}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setDeleteUser(u)}
                                className="text-red-600 focus:text-red-600"
                                disabled={isSelf}
                              >
                                <Trash2 className="h-3.5 w-3.5 mr-2" /> {ACTIONS.delete}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <UserFormDialog
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onSubmit={handleCreate}
        title={DIALOGS.addUser}
        editingUser={null}
        formData={formData}
        setFormData={setFormData}
        submitting={submitting}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
      />

      {/* Edit Dialog */}
      <UserFormDialog
        open={!!editingUser}
        onOpenChange={open => { if (!open) { setEditingUser(null); setShowPassword(false); } }}
        onSubmit={handleUpdate}
        title={DIALOGS.updateUser}
        editingUser={editingUser}
        formData={formData}
        setFormData={setFormData}
        submitting={submitting}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteUser} onOpenChange={open => { if (!open) setDeleteUser(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{DIALOGS.deleteUser}</AlertDialogTitle>
            <AlertDialogDescription>
              {MESSAGES.deleteConfirm('user')} {MESSAGES.deleteWarning} {MESSAGES.deleteDataWarning}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{ACTIONS.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {DIALOGS.deleteUser}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
