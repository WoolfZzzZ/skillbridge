import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  Layers,
  LogOut,
  User,
  Briefcase,
  PlusCircle,
  CheckCircle,
  LayoutDashboard,
  Menu,
  X,
  Search,
  Send,
  Bell
} from 'lucide-react';
import NotificationBell from './NotificationBell.jsx';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileMenuOpen(false);
    navigate('/login');
  };

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3">
            <Link to="/" onClick={closeMenu} className="flex items-center space-x-2 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform">
                <Layers className="w-6 h-6 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-slate-900 to-indigo-900 bg-clip-text text-transparent">
                  SkillBridge
                </span>
                <span className="text-[10px] uppercase tracking-wider font-semibold text-indigo-600 -mt-1">
                  Marketplace
                </span>
              </div>
            </Link>

            {/* Desktop Navigation items */}
            <div className="hidden md:flex items-center space-x-1 pl-6">
              {isAuthenticated && (
                <Link 
                  to="/dashboard" 
                  className="flex items-center space-x-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 px-3 py-2 rounded-lg hover:bg-indigo-50/60 transition"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  <span>Dashboard</span>
                </Link>
              )}

              <Link 
                to="/marketplace" 
                className="text-sm font-medium text-slate-600 hover:text-indigo-600 px-3 py-2 rounded-lg hover:bg-slate-50 transition"
              >
                Find Work
              </Link>

              {user?.role === 'CLIENT' && (
                <>
                  <Link 
                    to="/my-projects" 
                    className="flex items-center space-x-1 text-sm font-medium text-slate-600 hover:text-indigo-600 px-3 py-2 rounded-lg hover:bg-slate-50 transition"
                  >
                    <Briefcase className="w-4 h-4" />
                    <span>My Projects</span>
                  </Link>
                  <Link 
                    to="/create-project" 
                    className="flex items-center space-x-1 text-sm font-medium text-indigo-600 hover:text-indigo-700 px-3 py-2 rounded-lg hover:bg-indigo-50 transition"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Post Project</span>
                  </Link>
                </>
              )}

              {user?.role === 'FREELANCER' && (
                <Link 
                  to="/my-proposals" 
                  className="flex items-center space-x-1 text-sm font-medium text-slate-600 hover:text-indigo-600 px-3 py-2 rounded-lg hover:bg-slate-50 transition"
                >
                  <Briefcase className="w-4 h-4" />
                  <span>My Proposals</span>
                </Link>
              )}
            </div>
          </div>

          {/* Desktop User Status / Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-3">
                {/* Live Socket Real-Time Notification Bell */}
                <NotificationBell />
                
                {/* Role & Name Pill */}
                <div className="flex items-center space-x-2 bg-slate-50 border border-slate-200 rounded-full py-1.5 px-3">
                  <div className="w-7 h-7 rounded-full bg-slate-200 flex items-center justify-center text-slate-700 font-semibold text-xs">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex flex-col text-left">
                    <span className="text-xs font-bold text-slate-800 leading-none">{user.name}</span>
                    <span className={`text-[10px] font-extrabold uppercase mt-0.5 ${
                      user.role === 'CLIENT' ? 'text-indigo-600' : 'text-emerald-600'
                    }`}>
                      {user.role}
                    </span>
                  </div>
                </div>

                {/* Logout Button */}
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-xs font-semibold text-slate-500 hover:text-rose-600 px-3 py-2 rounded-lg hover:bg-rose-50 transition"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>

              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link
                  to="/login"
                  className="text-sm font-semibold text-slate-700 hover:text-indigo-600 px-3 py-2 rounded-lg hover:bg-slate-50 transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  className="text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-500 px-4 py-2 rounded-lg shadow-sm hover:shadow transition"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Right Controls: Bell + Hamburger */}
          <div className="flex md:hidden items-center space-x-2">
            {isAuthenticated && <NotificationBell />}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-600 hover:text-indigo-600 hover:bg-slate-100 transition focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 pt-3 pb-6 space-y-3 animate-in slide-in-from-top-3 duration-200">
          {isAuthenticated && (
            <div className="flex items-center space-x-3 p-3 bg-slate-50 rounded-2xl mb-3 border border-slate-100">
              <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-sm">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{user.name}</p>
                <span className={`text-[10px] font-extrabold uppercase ${
                  user.role === 'CLIENT' ? 'text-indigo-600' : 'text-emerald-600'
                }`}>
                  {user.role} &bull; {user.email}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-1">
            {isAuthenticated && (
              <Link
                to="/dashboard"
                onClick={closeMenu}
                className="flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Executive Dashboard</span>
              </Link>
            )}

            <Link
              to="/marketplace"
              onClick={closeMenu}
              className="flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Explore Marketplace</span>
            </Link>

            {user?.role === 'CLIENT' && (
              <>
                <Link
                  to="/my-projects"
                  onClick={closeMenu}
                  className="flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  <Briefcase className="w-4 h-4 text-slate-500" />
                  <span>My Posted Projects</span>
                </Link>
                <Link
                  to="/create-project"
                  onClick={closeMenu}
                  className="flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Post a New Project</span>
                </Link>
              </>
            )}

            {user?.role === 'FREELANCER' && (
              <Link
                to="/my-proposals"
                onClick={closeMenu}
                className="flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                <Send className="w-4 h-4 text-slate-500" />
                <span>My Submitted Proposals</span>
              </Link>
            )}

            {isAuthenticated && (
              <Link
                to="/notifications"
                onClick={closeMenu}
                className="flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                <Bell className="w-4 h-4 text-slate-500" />
                <span>All Notifications</span>
              </Link>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100">
            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-semibold hover:bg-rose-100 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="text-center px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
                >
                  Log In
                </Link>
                <Link
                  to="/register"
                  onClick={closeMenu}
                  className="text-center px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-500 transition shadow-sm"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
