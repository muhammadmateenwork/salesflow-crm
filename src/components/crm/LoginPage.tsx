'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { APP_NAME, APP_SUBTITLE, SHOW_DEMO_CREDENTIALS } from '@/lib/config/app';
import { FEATURES, LOGIN_HEADLINE, LOGIN_HEADLINE_HIGHLIGHT, LOGIN_DESCRIPTION, LOGIN_FOOTER_TEXT } from '@/lib/config/marketing';
import { AUTH, ACTIONS, TERMS, MESSAGES, DIALOGS } from '@/lib/config/labels';
import { DEMO_CREDENTIALS } from '@/lib/config/demo';
import { USER_ROLES } from '@/lib/config/userRoles';

// No props needed — login page is standalone, registration is admin-only

const fadeIn = {
  hidden: { opacity: 0, y: 8 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, delay: i * 0.06, ease: [0.25, 0.1, 0.25, 1] },
  }),
};

export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      toast.success(MESSAGES.welcomeBack);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : MESSAGES.loginFailed;
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left Side - Brand Panel */}
      <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
        {/* Geometric pattern overlay */}
        <div className="absolute inset-0 overflow-hidden">
          {/* Diagonal grid lines */}
          <svg className="absolute inset-0 w-full h-full opacity-[0.03]" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
                <path d="M 60 0 L 0 0 0 60" fill="none" stroke="white" strokeWidth="0.5" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
          {/* Gradient orbs */}
          <div className="absolute top-1/4 -right-24 w-80 h-80 rounded-full bg-emerald-600/[0.05] blur-[120px]" />
          <div className="absolute bottom-1/4 -left-16 w-64 h-64 rounded-full bg-teal-500/[0.04] blur-[100px]" />
          {/* Horizontal accent line */}
          <div className="absolute top-[40%] left-0 w-full h-px bg-gradient-to-r from-transparent via-emerald-500/15 to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 flex flex-col justify-between px-14 xl:px-20 py-16 w-full">
          {/* Top - Logo & Brand */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.25, 0.1, 0.25, 1] }}
          >
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 rounded-lg bg-emerald-600/90 flex items-center justify-center">
                <Zap className="h-4 w-4 text-white" />
              </div>
              <div>
                <span className="text-base font-semibold text-white leading-none">{APP_NAME}</span>
                <span className="ml-1.5 text-[10px] font-medium text-slate-600 uppercase tracking-widest">{APP_SUBTITLE}</span>
              </div>
            </div>
          </motion.div>

          {/* Middle - Features */}
          <div className="flex-1 flex flex-col justify-center -mt-8">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.25, 0.1, 0.25, 1] }}
              className="text-2xl xl:text-3xl font-semibold text-white leading-snug mb-3 max-w-md"
            >
              {LOGIN_HEADLINE}{' '}
              <span className="text-emerald-400">{LOGIN_HEADLINE_HIGHLIGHT}</span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
              className="text-slate-400 text-sm max-w-sm leading-relaxed mb-10"
            >
              {LOGIN_DESCRIPTION}
            </motion.p>

            <div className="space-y-5 max-w-md">
              {FEATURES.map((feature, i) => (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.25 + i * 0.08, ease: [0.25, 0.1, 0.25, 1] }}
                  className="flex items-start gap-4"
                >
                  <div className="h-9 w-9 rounded-lg bg-emerald-600/8 border border-emerald-500/15 flex items-center justify-center shrink-0">
                    <feature.icon className="h-[16px] w-[16px] text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white/85">{feature.title}</p>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{feature.description}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Bottom - Branding footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="pt-8 border-t border-white/[0.04]">
              <p className="text-xs text-slate-600 leading-relaxed">
                {LOGIN_FOOTER_TEXT}
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Right Side - Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 bg-white dark:bg-background">
        <AnimatePresence mode="wait">
          <motion.div
            className="w-full max-w-[360px]"
            initial="hidden"
            animate="visible"
          >
            {/* Mobile branding */}
            <motion.div custom={0} variants={fadeIn} className="lg:hidden text-center mb-8">
              <div className="inline-flex items-center justify-center h-10 w-10 rounded-lg bg-emerald-600/90 mb-3">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <h1 className="text-base font-semibold tracking-tight">{APP_NAME} <span className="text-muted-foreground font-normal text-sm">{APP_SUBTITLE}</span></h1>
            </motion.div>

            {/* Welcome heading */}
            <motion.div custom={0} variants={fadeIn} className="mb-7">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">{AUTH.welcomeBack}</h2>
              <p className="text-sm text-muted-foreground mt-1">
                {AUTH.signInContinue}
              </p>
            </motion.div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Error alert */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30 px-3.5 py-2.5"
                >
                  <p className="text-xs font-medium text-red-700 dark:text-red-400">{error}</p>
                </motion.div>
              )}

              {/* Email */}
              <motion.div custom={1} variants={fadeIn} className="space-y-1.5">
                <Label htmlFor="email" className="text-[13px] font-medium text-foreground">
                  {DIALOGS.emailLabel}
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                  <Input
                    id="email"
                    type="email"
                    placeholder={AUTH.emailPlaceholder}
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(''); }}
                    className="pl-9 h-10 text-sm bg-transparent"
                    autoComplete="email"
                    required
                  />
                </div>
              </motion.div>

              {/* Password */}
              <motion.div custom={2} variants={fadeIn} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password" className="text-[13px] font-medium text-foreground">
                    {DIALOGS.passwordLabel}
                  </Label>
                  <button
                    type="button"
                    className="text-[12px] text-emerald-600 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 font-medium transition-colors"
                  >
                    {AUTH.forgotPassword}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/60" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={AUTH.enterPassword}
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setError(''); }}
                    className="pl-9 pr-10 h-10 text-sm bg-transparent"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </motion.div>

              {/* Remember me */}
              <motion.div custom={3} variants={fadeIn} className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                  className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 h-3.5 w-3.5"
                />
                <Label htmlFor="remember" className="text-[13px] text-muted-foreground cursor-pointer">
                  {AUTH.rememberMe(AUTH.rememberMeDays)}
                </Label>
              </motion.div>

              {/* Submit */}
              <motion.div custom={4} variants={fadeIn}>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm transition-all active:scale-[0.98]"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                      {AUTH.signingIn}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      {ACTIONS.signIn}
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  )}
                </Button>
              </motion.div>
            </form>

            {/* Demo Credentials */}
            {SHOW_DEMO_CREDENTIALS && (
            <motion.div custom={7} variants={fadeIn} className="mt-8">
              <div className="rounded-lg border border-border/30 bg-muted/20 px-4 py-4">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                  {AUTH.demoCredentials}
                </p>
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => { setEmail(DEMO_CREDENTIALS.admin.email); setPassword(DEMO_CREDENTIALS.admin.password); }}
                    className="w-full flex items-center justify-between text-left group rounded-md border border-border/30 bg-background/60 px-3 py-2.5 hover:bg-background transition-colors"
                  >
                    <div>
                      <span className="text-[12px] font-semibold text-foreground">{USER_ROLES.admin.label}</span>
                      <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                        {DEMO_CREDENTIALS.admin.email} / {DEMO_CREDENTIALS.admin.password}
                      </div>
                    </div>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity font-medium px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/30">
                      {ACTIONS.use}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEmail(DEMO_CREDENTIALS.sales.email); setPassword(DEMO_CREDENTIALS.sales.password); }}
                    className="w-full flex items-center justify-between text-left group rounded-md border border-border/30 bg-background/60 px-3 py-2.5 hover:bg-background transition-colors"
                  >
                    <div>
                      <span className="text-[12px] font-semibold text-foreground">{USER_ROLES.sales.label}</span>
                      <div className="text-[11px] text-muted-foreground mt-0.5 font-mono">
                        {DEMO_CREDENTIALS.sales.email} / {DEMO_CREDENTIALS.sales.password}
                      </div>
                    </div>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity font-medium px-2 py-1 rounded bg-emerald-50 dark:bg-emerald-950/30">
                      {ACTIONS.use}
                    </span>
                  </button>
                </div>
              </div>
            </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
