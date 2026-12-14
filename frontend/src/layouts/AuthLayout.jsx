import React from 'react';
import { Outlet } from 'react-router-dom';
import { Activity, ShieldCheck, TrendingUp } from 'lucide-react';
import logoSvg from '../assets/logo.svg';
import ThemeToggle from '../components/common/ThemeToggle';

export default function AuthLayout() {
  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F1F5F9] transition-colors duration-200 relative">
      {/* Top-right Theme Switcher */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Left Brand Showcase Panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[#0F172A] dark:bg-[#0F172A] text-white p-10 xl:p-14 border-r border-slate-800 dark:border-[#263449]">
        <div className="flex items-center gap-3">
          <img src={logoSvg} alt="MarketPulse logo" className="w-9 h-9 rounded-xl" />
          <div>
            <span className="text-lg font-semibold tracking-tight">MarketPulse</span>
            <span className="block text-[11px] uppercase tracking-widest text-indigo-300">
              AI Revenue Intelligence
            </span>
          </div>
        </div>

        <div className="max-w-md space-y-6">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight">
            Turn buyer intent signals into predictable B2B pipeline.
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Unify account intelligence, visitor activity tracking, lead prioritization, and targeted
            ABM campaigns in one clean command center.
          </p>

          <div className="space-y-3.5 pt-2">
            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="w-8 h-8 rounded-lg bg-[#5B5CE2]/25 text-indigo-300 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium">High-Intent Account Scoring</p>
                <p className="text-xs text-slate-400">
                  Prioritize accounts surging across pricing, docs, and campaign touchpoints.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                <Activity className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium">Real-Time Visitor Telemetry</p>
                <p className="text-xs text-slate-400">
                  Track decision-maker sessions and route hot leads to the right sales rep.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/5 border border-white/10">
              <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-medium">Role-Based Team Collaboration</p>
                <p className="text-xs text-slate-400">
                  Built for Admins, Sales Managers, Sales Reps, and Marketing Managers.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">MarketPulse Enterprise · AI-Powered B2B CRM</p>
      </div>

      {/* Right Auth Form Container */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <img src={logoSvg} alt="MarketPulse logo" className="w-8 h-8 rounded-lg" />
            <span className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              MarketPulse
            </span>
          </div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
