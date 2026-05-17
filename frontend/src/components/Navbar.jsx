import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { LogOut, User, Compass, ShieldCheck } from "lucide-react";

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <header data-testid="rp-navbar" className="sticky top-0 z-50 rp-glass border-b border-emerald-100">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <Link to={user ? "/feed" : "/"} className="flex items-center gap-2" data-testid="rp-logo">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-display font-black text-base rp-shadow-green">R</div>
          <span className="font-display font-extrabold text-xl text-emerald-950">RecensPeople</span>
        </Link>

        <nav className="flex items-center gap-2">
          {user ? (
            <>
              <Link to="/feed" data-testid="nav-feed">
                <Button variant="ghost" className="text-emerald-900 hover:text-emerald-700 hover:bg-emerald-50">
                  <Compass className="w-4 h-4 mr-2" />Esplora
                </Button>
              </Link>
              <Link to={`/profile/${user.id}`} data-testid="nav-profile">
                <Button variant="ghost" className="text-emerald-900 hover:text-emerald-700 hover:bg-emerald-50">
                  <User className="w-4 h-4 mr-2" />Profilo
                </Button>
              </Link>
              {user.role === "admin" && (
                <Link to="/admin" data-testid="nav-admin">
                  <Button variant="ghost" className="text-emerald-900 hover:bg-emerald-50">
                    <ShieldCheck className="w-4 h-4 mr-2" />Admin
                  </Button>
                </Link>
              )}
              <Button data-testid="logout-btn" variant="ghost" onClick={() => { logout(); nav("/"); }} className="text-rose-700 hover:bg-rose-50">
                <LogOut className="w-4 h-4" />
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" data-testid="nav-login">
                <Button variant="ghost" className="text-emerald-900">Accedi</Button>
              </Link>
              <Link to="/register" data-testid="nav-register">
                <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-6 rp-shadow-green">
                  Iscriviti
                </Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
