import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function LoginPage() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success("Accesso riuscito");
      nav(user.role === "admin" ? "/admin" : "/feed");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Errore accesso");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-md mx-auto px-6 py-16">
        <h1 className="font-display font-black text-4xl text-emerald-950 mb-2">Bentornato</h1>
        <p className="text-slate-600 mb-8">Accedi al tuo account RecensPeople</p>

        <form onSubmit={submit} className="space-y-5" data-testid="login-form">
          <div>
            <Label className="text-emerald-900 font-semibold">Email o Username</Label>
            <Input data-testid="login-email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1.5 rounded-xl py-6" placeholder="mario@example.com" />
          </div>
          <div>
            <Label className="text-emerald-900 font-semibold">Password</Label>
            <Input data-testid="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required className="mt-1.5 rounded-xl py-6" placeholder="••••••••" />
          </div>
          <Button data-testid="login-submit" type="submit" disabled={loading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 text-base font-bold rp-shadow-green">
            {loading ? "Accesso..." : "Accedi"}
          </Button>
        </form>

        <div className="mt-8 text-center text-sm text-slate-600">
          Non hai un account? <Link to="/register" className="text-emerald-700 font-bold hover:underline">Registrati</Link>
        </div>
      </div>
    </div>
  );
}
