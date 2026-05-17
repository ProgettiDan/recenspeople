import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import Navbar from "@/components/Navbar";
import WriteReviewModal from "@/components/WriteReviewModal";
import StarRating from "@/components/StarRating";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ShieldCheck, ShieldAlert, Star, Edit3, Camera, MessageSquarePlus, Check } from "lucide-react";
import { toast } from "sonner";

function fileToBase64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const { id } = useParams();
  const { user: me, refresh } = useAuth();
  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [allSkills, setAllSkills] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [bio, setBio] = useState("");
  const [photo, setPhoto] = useState("");
  const [pubSkills, setPubSkills] = useState([]);
  const photoRef = useRef();

  const isOwn = me && profile && me.id === profile.id;

  const load = async () => {
    const { data: u } = await api.get(`/users/${id}`);
    setProfile(u);
    setBio(u.bio || "");
    setPhoto(u.photo_url || "");
    setPubSkills(u.public_skills || []);
    const { data: revs } = await api.get(`/reviews/user/${id}`);
    setReviews(revs);
  };

  useEffect(() => {
    load();
    api.get("/skills").then((r) => setAllSkills(r.data.skills));
  }, [id]);

  const saveProfile = async () => {
    try {
      const { data } = await api.put("/users/me", { bio, photo_url: photo });
      setProfile(data);
      await refresh();
      toast.success("Profilo aggiornato");
      setEditOpen(false);
    } catch (e) {
      toast.error("Errore salvataggio");
    }
  };

  const saveSkills = async () => {
    try {
      const { data } = await api.put("/users/me", { public_skills: pubSkills });
      setProfile(data);
      toast.success("Skill aggiornate");
      setSkillsOpen(false);
    } catch (e) {
      toast.error("Errore");
    }
  };

  if (!profile) return <div className="min-h-screen"><Navbar /><div className="p-8 text-center text-slate-500">Caricamento...</div></div>;

  // Compute skill aggregates
  const skillAggregates = {};
  reviews.forEach((r) => {
    Object.entries(r.skill_ratings || {}).forEach(([s, v]) => {
      if (!skillAggregates[s]) skillAggregates[s] = { sum: 0, count: 0 };
      skillAggregates[s].sum += v;
      skillAggregates[s].count += 1;
    });
  });

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-2xl mx-auto px-5 py-10 pb-32" data-testid="profile-page">
        {/* Profile header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative">
            {profile.photo_url ? (
              <img src={profile.photo_url} alt={profile.username} className="w-32 h-32 rounded-full object-cover ring-4 ring-emerald-500 ring-offset-4 ring-offset-white" />
            ) : (
              <div className="w-32 h-32 rounded-full bg-emerald-100 text-emerald-700 font-display font-black text-5xl flex items-center justify-center ring-4 ring-emerald-500 ring-offset-4 ring-offset-white">
                {profile.full_name?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            {profile.verified ? (
              <div className="absolute -bottom-2 -right-2 bg-emerald-600 text-white rounded-full p-2 shadow-lg" title="KYC verificato">
                <ShieldCheck className="w-5 h-5" />
              </div>
            ) : (
              <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white rounded-full p-2 shadow-lg" title="In attesa di verifica">
                <ShieldAlert className="w-5 h-5" />
              </div>
            )}
          </div>

          <h1 className="font-display font-black text-3xl text-emerald-950 mt-5 flex items-center gap-2" data-testid="profile-name">
            {profile.full_name}
          </h1>
          <div className="text-slate-500 text-sm">@{profile.username}</div>

          <div className="mt-3 flex items-center gap-2 bg-emerald-50 px-4 py-2 rounded-full border border-emerald-100">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="font-mono text-sm text-emerald-900 font-bold">{profile.average_rating.toFixed(1)}</span>
            <span className="text-xs text-slate-500">· {profile.reviews_count} recensioni</span>
          </div>

          <p className="mt-5 text-slate-700 max-w-md leading-relaxed" data-testid="profile-bio">
            {profile.bio || (isOwn ? <em className="text-slate-400">Aggiungi una bio dal pulsante "Modifica"</em> : "")}
          </p>

          {isOwn ? (
            <div className="mt-6 flex gap-2">
              <Button data-testid="edit-profile-btn" onClick={() => setEditOpen(true)} variant="outline" className="rounded-full border-emerald-200 hover:border-emerald-600 text-emerald-900">
                <Edit3 className="w-4 h-4 mr-2" />Modifica profilo
              </Button>
              <Button data-testid="edit-skills-btn" onClick={() => setSkillsOpen(true)} variant="outline" className="rounded-full border-emerald-200 hover:border-emerald-600 text-emerald-900">
                Gestisci skill
              </Button>
            </div>
          ) : (
            me && (
              <Button data-testid="open-review-btn" onClick={() => setReviewOpen(true)} className="mt-6 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-8 py-6 font-bold rp-shadow-green">
                <MessageSquarePlus className="w-4 h-4 mr-2" />Lascia una recensione
              </Button>
            )
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="reviews" className="mt-10">
          <TabsList className="bg-emerald-50 rounded-full p-1 h-12">
            <TabsTrigger value="reviews" className="rounded-full px-6 data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow" data-testid="tab-reviews">Recensioni</TabsTrigger>
            <TabsTrigger value="skills" className="rounded-full px-6 data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow" data-testid="tab-skills">Skill ({profile.public_skills.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="reviews" className="mt-6 space-y-3" data-testid="reviews-list">
            {reviews.length === 0 && <p className="text-slate-500 text-sm text-center py-8">Nessuna recensione ancora.</p>}
            {reviews.map((r) => (
              <div key={r.id} className="bg-white rounded-2xl p-5 border border-slate-200">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold text-sm flex items-center justify-center">
                    {r.author_username?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div className="font-bold text-sm text-emerald-950">@{r.author_username}</div>
                    <div className="text-xs text-slate-500">{new Date(r.created_at).toLocaleDateString("it-IT")}</div>
                  </div>
                  <Badge className="ml-auto bg-emerald-950 text-emerald-300 text-[10px] uppercase">AI Approved</Badge>
                </div>
                <p className="text-slate-700 text-sm">{r.comment}</p>
                <div className="flex flex-wrap gap-2 mt-3">
                  {Object.entries(r.skill_ratings).map(([k, v]) => (
                    <span key={k} className="text-xs px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                      {k} · {v}★
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="skills" className="mt-6">
            <div className="grid grid-cols-2 gap-3" data-testid="skills-grid">
              {profile.public_skills.map((s) => {
                const agg = skillAggregates[s];
                const avg = agg ? agg.sum / agg.count : 0;
                return (
                  <div key={s} className="bg-white rounded-2xl p-4 border border-slate-200 flex items-center justify-between">
                    <span className="text-sm font-medium text-emerald-950">{s}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-xs text-emerald-700 font-bold">{avg.toFixed(1)}</span>
                      <StarRating value={Math.round(avg)} readOnly size={12} />
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Edit modal */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="bg-white rounded-3xl" data-testid="edit-profile-modal">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-2xl text-emerald-950">Modifica profilo</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-semibold text-emerald-900">Foto profilo</label>
              <input ref={photoRef} type="file" accept="image/*" hidden
                onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await fileToBase64(f)); }} />
              <button type="button" onClick={() => photoRef.current?.click()}
                className="mt-1.5 w-full rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-5 text-center hover:border-emerald-600">
                {photo ? (
                  <img src={photo} className="w-20 h-20 object-cover mx-auto rounded-full" alt="preview" />
                ) : (
                  <div className="flex items-center justify-center gap-2 text-emerald-700 text-sm"><Camera className="w-4 h-4" />Carica foto</div>
                )}
              </button>
            </div>
            <div>
              <label className="text-sm font-semibold text-emerald-900">Biografia</label>
              <Textarea data-testid="edit-bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} className="mt-1.5 rounded-xl" />
            </div>
            <Button data-testid="save-profile-btn" onClick={saveProfile} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 font-bold">Salva</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Skills modal */}
      <Dialog open={skillsOpen} onOpenChange={setSkillsOpen}>
        <DialogContent className="bg-white rounded-3xl max-h-[85vh] overflow-y-auto" data-testid="skills-modal">
          <DialogHeader>
            <DialogTitle className="font-display font-black text-2xl text-emerald-950">Skill pubbliche</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600">Scegli quali skill rendere votabili sul tuo profilo.</p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            {allSkills.map((s) => {
              const on = pubSkills.includes(s);
              return (
                <button key={s} onClick={() => setPubSkills((cur) => on ? cur.filter(x => x !== s) : [...cur, s])}
                  className={`px-3 py-2 rounded-full text-xs font-medium border transition flex items-center justify-between ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-emerald-900 border-slate-200 hover:border-emerald-400'}`}>
                  <span>{s}</span>
                  {on && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
          <Button data-testid="save-skills-btn" onClick={saveSkills} className="mt-4 w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 font-bold">Salva skill ({pubSkills.length})</Button>
        </DialogContent>
      </Dialog>

      <WriteReviewModal open={reviewOpen} onClose={() => setReviewOpen(false)} targetUser={profile} onSuccess={load} />
    </div>
  );
}
