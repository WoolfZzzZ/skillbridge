import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import {
  Layers,
  ArrowRight,
  Briefcase,
  Search,
  Sparkles,
  ShieldCheck,
  Zap,
  CheckCircle2,
  Users,
  Clock,
  DollarSign,
  Send,
  LayoutDashboard
} from 'lucide-react';

const HomePage = () => {
  const { user, isAuthenticated, isClient, isFreelancer } = useAuth();
  const { isConnected } = useSocket();

  return (
    <div className="space-y-16 pb-16">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-900 text-white py-20 px-4 sm:px-6 lg:px-8">
        {/* Background glow effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 text-xs font-semibold tracking-wide">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Real-Time Full-Stack Freelance Marketplace</span>
            <span className="text-slate-400">&bull;</span>
            <span className={isConnected ? 'text-emerald-400' : 'text-amber-400'}>
              {isConnected ? 'Socket.IO Live' : 'Connecting...'}
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight sm:leading-none">
            Where Ambition Meets{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-indigo-200 to-sky-400 bg-clip-text text-transparent">
              Exceptional Talent
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
            SkillBridge connects clients posting ambitious technical projects with skilled freelancers submitting structured proposals, live tracking, and instantaneous real-time updates.
          </p>

          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center space-x-2 px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Go to Your Dashboard</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center space-x-2 px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg shadow-indigo-600/30 transition transform hover:-translate-y-0.5 active:translate-y-0"
                >
                  <span>Join SkillBridge</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center space-x-2 px-7 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-semibold text-sm transition"
                >
                  <span>Sign In</span>
                </Link>
              </>
            )}

            <Link
              to="/marketplace"
              className="inline-flex items-center space-x-2 px-6 py-3.5 rounded-2xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm transition"
            >
              <Search className="w-4 h-4 text-indigo-400" />
              <span>Explore Marketplace</span>
            </Link>
          </div>

          {/* Quick Platform Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-12 border-t border-slate-800/80 text-left">
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <p className="text-2xl font-bold text-white tracking-tight">JWT + Role</p>
              <p className="text-xs text-slate-400 mt-0.5">Strict role authorization</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <p className="text-2xl font-bold text-white tracking-tight">&lt; 400ms</p>
              <p className="text-xs text-slate-400 mt-0.5">Debounced marketplace search</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <p className="text-2xl font-bold text-white tracking-tight">Instant</p>
              <p className="text-xs text-slate-400 mt-0.5">Socket.IO live notifications</p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/5">
              <p className="text-2xl font-bold text-white tracking-tight">Full Audit</p>
              <p className="text-xs text-slate-400 mt-0.5">End-to-end lifecycle history</p>
            </div>
          </div>

        </div>
      </section>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        
        {/* Dual Role Value Proposition */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* For Clients */}
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm hover:shadow-md transition space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Briefcase className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">For Clients</span>
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Hire Top Freelancers on Demand</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Post freelance projects with custom skill requirements, budget constraints, and delivery deadlines. Review bids with comprehensive cover letters, accept winning proposals, and track progress until final completion.
              </p>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Publish multi-category projects with customized budgets</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Review received bids & hire with one-click acceptance</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Live Socket notifications when freelancers submit proposals</span>
              </li>
            </ul>
            <div className="pt-2">
              <Link
                to="/create-project"
                className="inline-flex items-center space-x-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700"
              >
                <span>Post a project today</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* For Freelancers */}
          <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm hover:shadow-md transition space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">For Freelancers</span>
              <h3 className="text-2xl font-bold text-slate-900 tracking-tight">Discover Projects & Win Contracts</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Browse available projects with multi-parameter search, category filters, and debounced input. Submit competitive proposals, receive instant notifications when accepted, and hand over completed deliverables.
              </p>
            </div>
            <ul className="space-y-2 text-xs text-slate-600">
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Debounced search by title, skills, and categories</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Submit structured bids with turnaround estimation</span>
              </li>
              <li className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                <span>Instant celebration alerts when your proposal is accepted</span>
              </li>
            </ul>
            <div className="pt-2">
              <Link
                to="/marketplace"
                className="inline-flex items-center space-x-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-700"
              >
                <span>Browse open projects</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

        </section>

        {/* Demo Accounts Card for Easy Review */}
        <section className="bg-slate-900 text-white rounded-3xl p-8 sm:p-10 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Reviewer Quick Start</span>
              <h3 className="text-xl font-bold text-white mt-1">Pre-Seeded Demo Test Accounts</h3>
              <p className="text-xs text-slate-400 mt-0.5">Use these demo credentials to test role-based capabilities instantly</p>
            </div>
            <Link
              to="/login"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition"
            >
              Sign In to Demo
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-300 uppercase">Client Account</span>
                <span className="text-[10px] font-mono text-slate-400">CLIENT</span>
              </div>
              <p className="text-xs font-mono text-slate-200">Email: <strong className="text-white">client@example.com</strong></p>
              <p className="text-xs font-mono text-slate-200">Password: <strong className="text-white">Password123!</strong></p>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 uppercase">Freelancer Account</span>
                <span className="text-[10px] font-mono text-slate-400">FREELANCER</span>
              </div>
              <p className="text-xs font-mono text-slate-200">Email: <strong className="text-white">freelancer@example.com</strong></p>
              <p className="text-xs font-mono text-slate-200">Password: <strong className="text-white">Password123!</strong></p>
            </div>
          </div>
        </section>

      </div>

    </div>
  );
};

export default HomePage;
