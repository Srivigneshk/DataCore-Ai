import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Cpu, Menu, X, ShieldCheck, User as UserIcon, LogOut, Bot } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navLinks = [
    { to: '/consultant', label: 'AI Architect Chat' },
    { to: '/compare', label: 'Hardware Compare' },
    { to: '/calculator', label: 'Cost Calculator' },
    { to: '/dashboard', label: 'Dashboard' },
  ];

  const isActive = (path: string) =>
    location.pathname === path || (path === '/consultant' && location.pathname === '/analyze');

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#040711]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-cyan-400 shadow-lg shadow-cyan-500/20">
            <Cpu className="h-5 w-5 text-white" />
          </div>
          <div>
            <span className="text-lg font-extrabold tracking-tight text-white">
              DATACORE <span className="text-cyan-400">AI</span>
            </span>
            <p className="hidden text-[10px] uppercase tracking-widest text-slate-400 sm:block">
              Infrastructure Intelligence
            </p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive(link.to)
                  ? 'bg-blue-600/20 text-cyan-300 border border-cyan-500/30'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              {link.label}
            </Link>
          ))}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive('/admin')
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/30'
                  : 'text-cyan-400 hover:bg-slate-800/60'
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs">
                <UserIcon className="h-3.5 w-3.5 text-cyan-400" />
                <span className="font-medium text-slate-200">{user.fullName}</span>
                <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[10px] uppercase text-blue-300">
                  {user.role}
                </span>
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-lg border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white transition"
              >
                Sign In
              </Link>
              <Link
                to="/consultant"
                className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 hover:brightness-110 transition"
              >
                <Bot className="h-4 w-4" />
                Start AI Chat
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg border border-slate-800 p-2 text-slate-300 hover:text-white lg:hidden"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-800 bg-[#050914] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className={`rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive(link.to) ? 'bg-blue-600/20 text-cyan-300' : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                {link.label}
              </Link>
            ))}
            {user?.role === 'admin' && (
              <Link
                to="/admin"
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-cyan-400 hover:bg-slate-800/60"
              >
                Admin Console
              </Link>
            )}
            <div className="mt-2 border-t border-slate-800 pt-3">
              {user ? (
                <button
                  onClick={() => {
                    logout();
                    setOpen(false);
                    navigate('/');
                  }}
                  className="w-full rounded-lg border border-slate-700 px-3 py-2 text-left text-sm text-slate-200"
                >
                  Sign Out ({user.fullName})
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="block rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Sign In / Demo Access
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
