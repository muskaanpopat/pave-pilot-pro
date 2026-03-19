import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { Menu, X, Scan } from "lucide-react";

const navItems = [
  { label: "Home",       path: "/" },
  { label: "Dashboard",  path: "/dashboard" },
  { label: "Detect",     path: "/detect" },
  { label: "Analytics",  path: "/analytics" },
  { label: "Routes",     path: "/routes" },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="relative flex items-center justify-center w-8 h-8">
            <Scan className="w-7 h-7 text-primary animate-pulse-cyan" />
          </div>
          <span className="font-mono font-bold text-lg tracking-widest text-foreground">
            INFRA<span className="text-primary">SCAN</span>
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
          {navItems.map(({ label, path }) => (
            <Link
              key={path}
              to={path}
              className={`px-4 py-2 text-sm font-medium rounded-md transition-all duration-200 ${
                pathname === path
                  ? "text-primary bg-primary/10 border border-primary/30"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface-2"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* CTA */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/dashboard"
            className="px-4 py-2 text-sm font-semibold rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity glow-cyan"
          >
            Launch Dashboard
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          className="md:hidden text-foreground"
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-border bg-surface-1 px-4 py-4 flex flex-col gap-2">
          {navItems.map(({ label, path }) => (
            <Link
              key={path}
              to={path}
              onClick={() => setOpen(false)}
              className={`px-4 py-2 text-sm font-medium rounded-md ${
                pathname === path
                  ? "text-primary bg-primary/10"
                  : "text-muted-foreground"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
