import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { ShieldCheck, Search, Star } from "lucide-react";

export default function FeedPage() {
  const [users, setUsers] = useState([]);
  const [feed, setFeed] = useState([]);
  const [q, setQ] = useState("");

  useEffect(() => {
    api.get("/feed").then((r) => setFeed(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      api.get("/users", { params: { q, limit: 12 } }).then((r) => setUsers(r.data)).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-10">
        <h1 className="font-display font-black text-4xl text-emerald-950">Esplora persone</h1>
        <p className="text-slate-600 mt-2">Cerca qualcuno che conosci e leggi le sue recensioni.</p>

        <div className="mt-6 relative max-w-xl">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input data-testid="search-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca per nome o username..." className="pl-11 rounded-full py-6 bg-white border-slate-200" />
        </div>

        <section className="mt-10">
          <h2 className="font-display font-bold text-2xl text-emerald-950 mb-4">Persone</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4" data-testid="users-grid">
            {users.length === 0 && <p className="text-slate-500 text-sm">Nessun utente trovato.</p>}
            {users.map((u) => (
              <Link key={u.id} to={`/profile/${u.id}`} className="bg-white rounded-2xl p-5 border border-slate-200 hover:border-emerald-500 hover:shadow-md transition group" data-testid={`user-card-${u.username}`}>
                {u.photo_url ? (
                  <img src={u.photo_url} alt={u.username} className="w-16 h-16 rounded-full object-cover mx-auto ring-2 ring-emerald-100" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 font-display font-black text-xl flex items-center justify-center mx-auto">
                    {u.full_name?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
                <div className="mt-3 text-center">
                  <div className="font-bold text-emerald-950 flex items-center justify-center gap-1.5 text-sm">
                    {u.full_name} {u.verified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">@{u.username}</div>
                  <div className="mt-2 inline-flex items-center gap-1 text-xs font-mono text-emerald-700 bg-emerald-50 px-2 py-1 rounded-full">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    {u.average_rating.toFixed(1)} · {u.reviews_count}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-12">
          <h2 className="font-display font-bold text-2xl text-emerald-950 mb-4">Ultime recensioni</h2>
          <div className="space-y-3" data-testid="feed-list">
            {feed.length === 0 && <p className="text-slate-500 text-sm">Nessuna recensione ancora.</p>}
            {feed.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl p-5 border border-slate-200">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm flex items-center justify-center">
                    {r.author_username?.[0]?.toUpperCase()}
                  </div>
                  <div className="text-sm">
                    <span className="font-bold text-emerald-950">@{r.author_username}</span>
                    <span className="text-slate-500"> ha recensito </span>
                    <Link to={`/profile/${r.target_user_id}`} className="font-bold text-emerald-700 hover:underline">@{r.target_username}</Link>
                  </div>
                </div>
                <p className="text-slate-700 text-sm">{r.comment}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {Object.entries(r.skill_ratings).slice(0,4).map(([k, v]) => (
                    <span key={k} className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {k} · {v}★
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
