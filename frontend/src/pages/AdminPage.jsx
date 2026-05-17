import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Rocket, Users, ShieldCheck, FileWarning, Bot, Send, Ban, Check, X, Eye } from "lucide-react";

export default function AdminPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [stats, setStats] = useState(null);
  const [kycQueue, setKycQueue] = useState([]);
  const [modQueue, setModQueue] = useState([]);
  const [users, setUsers] = useState([]);
  const [q, setQ] = useState("");
  const [chatLog, setChatLog] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [docModal, setDocModal] = useState(null);

  useEffect(() => {
    if (user && user.role !== "admin") nav("/feed");
  }, [user, nav]);

  const loadAll = async () => {
    try {
      const [s, k, m, u] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/admin/kyc-queue"),
        api.get("/admin/moderation-queue"),
        api.get("/admin/users", { params: { q } }),
      ]);
      setStats(s.data);
      setKycQueue(k.data);
      setModQueue(m.data);
      setUsers(u.data);
    } catch (e) {
      toast.error("Errore caricamento");
    }
  };

  useEffect(() => { if (user?.role === "admin") loadAll(); }, [user]);
  useEffect(() => {
    if (user?.role !== "admin") return;
    const t = setTimeout(() => {
      api.get("/admin/users", { params: { q } }).then((r) => setUsers(r.data));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const kycAction = async (uid, ok) => {
    await api.post(`/admin/kyc/${uid}/${ok ? "approve" : "reject"}`);
    toast.success(ok ? "KYC approvato" : "KYC rifiutato");
    loadAll();
  };
  const modAction = async (rid, ok) => {
    await api.post(`/admin/moderation/${rid}/${ok ? "approve" : "reject"}`);
    toast.success(ok ? "Recensione approvata" : "Recensione rifiutata");
    loadAll();
  };
  const banAction = async (uid, ban) => {
    await api.post(`/admin/users/${uid}/${ban ? "ban" : "unban"}`);
    toast.success(ban ? "Utente bannato" : "Utente sbannato");
    loadAll();
  };
  const toggleLaunch = async () => {
    if (stats.launched) {
      if (!window.confirm("Disattivare il lancio? Le registrazioni torneranno limitate.")) return;
      await api.post("/admin/unlaunch");
      toast.success("Lancio disattivato");
    } else {
      if (!window.confirm("Attivare LANCIO APP? Registrazioni diventeranno ILLIMITATE.")) return;
      await api.post("/admin/launch");
      toast.success("APP LANCIATA");
    }
    loadAll();
  };

  const sendChat = async () => {
    if (!chatInput.trim()) return;
    const msg = chatInput;
    setChatLog((l) => [...l, { role: "admin", text: msg }]);
    setChatInput("");
    setChatLoading(true);
    try {
      const { data } = await api.post("/admin/ai-chat", { message: msg });
      setChatLog((l) => [...l, { role: "ai", text: data.response }]);
    } catch (e) {
      setChatLog((l) => [...l, { role: "ai", text: "Errore AI" }]);
    } finally {
      setChatLoading(false);
    }
  };

  if (!stats) return <div><Navbar /><div className="p-8 text-center text-slate-500">Caricamento...</div></div>;

  return (
    <div className="min-h-screen bg-emerald-50/30">
      <Navbar />
      <div className="max-w-7xl mx-auto px-6 py-8" data-testid="admin-dashboard">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="font-display font-black text-3xl text-emerald-950">Pannello Admin</h1>
            <p className="text-slate-600 text-sm">Controllo completo di RecensPeople.</p>
          </div>

          <Button onClick={toggleLaunch} data-testid="launch-app-btn"
            className={`rounded-full px-8 py-7 text-base font-black uppercase tracking-wider rp-shadow-green ${stats.launched ? 'bg-amber-500 hover:bg-amber-600' : 'bg-rose-600 hover:bg-rose-700'} text-white`}>
            <Rocket className="w-5 h-5 mr-2" />
            {stats.launched ? "App Lanciata · Disattiva" : "LANCIA APP"}
          </Button>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6" data-testid="admin-stats">
          {[
            { label: "Utenti", val: stats.total_users, sub: `/ ${stats.user_limit}`, icon: Users, color: "emerald" },
            { label: "Verificati", val: stats.verified_users, sub: `${stats.pending_kyc} attesa`, icon: ShieldCheck, color: "emerald" },
            { label: "Recensioni", val: stats.approved_reviews, sub: `${stats.pending_reviews} mod`, icon: FileWarning, color: "amber" },
            { label: "Bannati", val: stats.banned_users, sub: `${stats.rejected_reviews} rec. rifiutate`, icon: Ban, color: "rose" },
          ].map((s) => (
            <div key={s.label} className="bg-white rounded-2xl p-5 border border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-slate-500 font-bold">{s.label}</span>
                <s.icon className={`w-4 h-4 text-${s.color}-600`} />
              </div>
              <div className="font-display font-black text-3xl text-emerald-950 mt-1">{s.val}</div>
              <div className="text-xs text-slate-500 mt-0.5">{s.sub}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="ai" className="mt-8">
          <TabsList className="bg-white rounded-full p-1 h-12 border border-slate-200">
            <TabsTrigger value="ai" data-testid="tab-admin-ai" className="rounded-full px-5 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">AI Comandi</TabsTrigger>
            <TabsTrigger value="kyc" data-testid="tab-admin-kyc" className="rounded-full px-5 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">KYC ({kycQueue.length})</TabsTrigger>
            <TabsTrigger value="mod" data-testid="tab-admin-mod" className="rounded-full px-5 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">Moderazione ({modQueue.length})</TabsTrigger>
            <TabsTrigger value="users" data-testid="tab-admin-users" className="rounded-full px-5 data-[state=active]:bg-emerald-600 data-[state=active]:text-white">Utenti</TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="mt-6">
            <div className="bg-emerald-950 text-white rounded-3xl p-6 max-w-3xl" data-testid="admin-ai-chat">
              <div className="flex items-center gap-2 mb-4">
                <Bot className="w-5 h-5 text-emerald-400" />
                <span className="font-mono text-xs uppercase tracking-widest text-emerald-300">Comandi in linguaggio naturale</span>
              </div>
              <div className="bg-emerald-900/50 rounded-2xl p-4 h-72 overflow-y-auto space-y-3 font-mono text-sm" data-testid="admin-chat-log">
                {chatLog.length === 0 && <p className="text-emerald-300/60 italic">Esempi: "Quante recensioni in attesa?", "Mostra stats", "Cosa è successo oggi?"</p>}
                {chatLog.map((m, i) => (
                  <div key={i} className={m.role === "admin" ? "text-emerald-200" : "text-white bg-emerald-800/40 rounded-xl p-3"}>
                    <span className="text-emerald-400 font-bold">{m.role === "admin" ? "$ " : "AI > "}</span>{m.text}
                  </div>
                ))}
                {chatLoading && <div className="text-emerald-400 animate-pulse">AI sta scrivendo...</div>}
              </div>
              <div className="flex gap-2 mt-4">
                <Input data-testid="admin-chat-input" value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendChat()}
                  placeholder="Scrivi un comando..." className="bg-emerald-900/50 border-emerald-700 text-white rounded-full px-5 py-6 placeholder:text-emerald-300/50" />
                <Button data-testid="admin-chat-send" onClick={sendChat} disabled={chatLoading} className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 rounded-full px-6 font-bold">
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="kyc" className="mt-6 space-y-3" data-testid="kyc-queue-list">
            {kycQueue.length === 0 && <p className="text-slate-500 text-sm">Nessun KYC in coda.</p>}
            {kycQueue.map((u) => (
              <div key={u.id} className="bg-white rounded-2xl p-5 border border-slate-200 flex items-center gap-4">
                <div className="flex-1">
                  <div className="font-bold text-emerald-950">{u.full_name}</div>
                  <div className="text-xs text-slate-500">@{u.username} · {u.email}</div>
                  <div className="text-xs text-slate-500">Nato: {u.birth_date}</div>
                </div>
                <Button variant="outline" size="sm" onClick={() => setDocModal(u)} className="rounded-full"><Eye className="w-3.5 h-3.5 mr-1.5" />Documenti</Button>
                <Button data-testid={`kyc-approve-${u.username}`} onClick={() => kycAction(u.id, true)} className="bg-emerald-600 hover:bg-emerald-700 rounded-full"><Check className="w-4 h-4" /></Button>
                <Button data-testid={`kyc-reject-${u.username}`} onClick={() => kycAction(u.id, false)} variant="destructive" className="rounded-full"><X className="w-4 h-4" /></Button>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="mod" className="mt-6 space-y-3" data-testid="mod-queue-list">
            {modQueue.length === 0 && <p className="text-slate-500 text-sm">Nessuna recensione in moderazione.</p>}
            {modQueue.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl p-5 border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-slate-500">@{r.author_username} → @{r.target_user_id?.slice(0,8)}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${r.moderation_status === 'pending' ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'}`}>{r.moderation_status}</span>
                </div>
                <p className="text-slate-800 text-sm">{r.comment}</p>
                {r.moderation_reason && <p className="text-xs italic text-slate-500 mt-1">AI: {r.moderation_reason}</p>}
                <div className="flex gap-2 mt-3">
                  <Button data-testid={`mod-approve-${r.id}`} size="sm" onClick={() => modAction(r.id, true)} className="bg-emerald-600 hover:bg-emerald-700 rounded-full"><Check className="w-3.5 h-3.5 mr-1" />Approva</Button>
                  <Button data-testid={`mod-reject-${r.id}`} size="sm" onClick={() => modAction(r.id, false)} variant="destructive" className="rounded-full"><X className="w-3.5 h-3.5 mr-1" />Rifiuta</Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="users" className="mt-6" data-testid="users-admin-list">
            <Input data-testid="admin-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca utenti..." className="rounded-full py-6 bg-white max-w-md mb-4" />
            <div className="space-y-2">
              {users.map((u) => (
                <div key={u.id} className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center gap-3">
                  <div className="flex-1">
                    <div className="font-bold text-sm text-emerald-950">{u.full_name} <span className="text-slate-400">@{u.username}</span></div>
                    <div className="text-xs text-slate-500">{u.email} · KYC: {u.kyc_status} · ★ {u.average_rating} · {u.banned ? 'BANNATO' : 'attivo'}</div>
                  </div>
                  {u.banned ? (
                    <Button size="sm" onClick={() => banAction(u.id, false)} className="bg-emerald-600 rounded-full">Sbanna</Button>
                  ) : (
                    <Button size="sm" onClick={() => banAction(u.id, true)} variant="destructive" className="rounded-full"><Ban className="w-3.5 h-3.5 mr-1" />Banna</Button>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Document modal */}
      <Dialog open={!!docModal} onOpenChange={() => setDocModal(null)}>
        <DialogContent className="bg-white rounded-3xl max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-xl">Verifica documenti</DialogTitle>
          </DialogHeader>
          {docModal && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-bold text-slate-600 mb-2">Documento</p>
                {docModal.document_image ? <img src={docModal.document_image} alt="doc" className="rounded-xl border" /> : <p className="text-sm text-slate-400">Nessuno</p>}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-600 mb-2">Selfie</p>
                {docModal.selfie_image ? <img src={docModal.selfie_image} alt="selfie" className="rounded-xl border" /> : <p className="text-sm text-slate-400">Nessuno</p>}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
