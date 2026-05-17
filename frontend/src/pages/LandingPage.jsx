import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import { ShieldCheck, Bot, Star, FileCheck2, Lock, Sparkles } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden rp-grain">
        <div
          className="absolute inset-0 -z-10 opacity-90"
          style={{
            background: "radial-gradient(1200px 600px at 20% 0%, #D1F5DF 0%, transparent 50%), radial-gradient(900px 500px at 100% 30%, #ECFDF5 0%, transparent 50%), linear-gradient(180deg, #F9FAF8 0%, #F9FAF8 100%)",
          }}
        />
        <div className="absolute inset-0 -z-10 rp-grid-bg opacity-40" />

        <div className="max-w-6xl mx-auto px-6 sm:px-8 pt-16 sm:pt-24 pb-24">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold tracking-wide mb-6 border border-emerald-200" data-testid="hero-badge">
                <Sparkles className="w-3.5 h-3.5" />
                GDPR Compliant · KYC obbligatorio · AI Moderazione
              </div>
              <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl leading-[0.95] tracking-tight text-emerald-950">
                Recensisci<br/>
                <span className="text-emerald-600">le persone</span>,<br/>
                non i ristoranti.
              </h1>
              <p className="mt-8 text-lg sm:text-xl text-slate-700 max-w-xl leading-relaxed">
                RecensPeople è la prima rete mondiale di recensioni umane.
                Carisma, onestà, puntualità: vota chi conosci su <span className="font-semibold text-emerald-700">60+ skill verificate</span>.
                Verifica documento, zero anonimato, IA contro diffamazione.
              </p>
              <div className="mt-10 flex flex-wrap gap-4">
                <Link to="/register" data-testid="hero-cta-register">
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-full px-8 py-6 text-base font-bold rp-shadow-green hover:-translate-y-0.5 transition">
                    Inizia con verifica ID
                  </Button>
                </Link>
                <Link to="/login" data-testid="hero-cta-login">
                  <Button variant="outline" className="rounded-full px-8 py-6 text-base font-semibold border-2 border-emerald-200 hover:border-emerald-600 text-emerald-900">
                    Ho già un account
                  </Button>
                </Link>
              </div>
              <div className="mt-10 flex items-center gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2"><Lock className="w-4 h-4 text-emerald-600" />Maggiorenni</div>
                <div className="flex items-center gap-2"><FileCheck2 className="w-4 h-4 text-emerald-600" />ID verificato</div>
                <div className="flex items-center gap-2"><Bot className="w-4 h-4 text-emerald-600" />AI 24/7</div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative">
                <div className="absolute -top-6 -left-6 w-32 h-32 bg-emerald-200 rounded-full blur-3xl opacity-60" />
                <div className="absolute -bottom-6 -right-6 w-40 h-40 bg-emerald-300 rounded-full blur-3xl opacity-50" />
                <div className="relative rp-glass rounded-3xl p-6 shadow-xl border border-white">
                  <div className="flex items-center gap-3 mb-4">
                    <img src="https://images.unsplash.com/photo-1699431391629-3c16ec42b847?w=96&h=96&fit=crop" className="w-14 h-14 rounded-full object-cover ring-2 ring-emerald-500" alt="Marco" />
                    <div>
                      <div className="font-bold text-emerald-950 flex items-center gap-1.5">Marco R. <ShieldCheck className="w-4 h-4 text-emerald-600" /></div>
                      <div className="text-xs text-slate-500">Recensito da 47 persone</div>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {[["Onestà", 5], ["Puntualità", 4], ["Carisma", 5], ["Empatia", 4]].map(([k, v]) => (
                      <div key={k} className="flex items-center justify-between text-sm">
                        <span className="text-slate-700 font-medium">{k}</span>
                        <div className="flex gap-0.5">
                          {[1,2,3,4,5].map(n => <Star key={n} size={14} className={n<=v?"fill-amber-400 text-amber-400":"text-slate-300"} />)}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 pt-4 border-t border-emerald-100 flex items-center justify-between">
                    <span className="text-xs font-mono text-emerald-700">★ 4.7 media globale</span>
                    <span className="px-2.5 py-1 bg-emerald-950 text-emerald-300 rounded-full text-[10px] font-bold uppercase tracking-widest">AI Verified</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES BENTO */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 py-20" data-testid="features-section">
        <h2 className="font-display font-black text-3xl sm:text-5xl text-emerald-950 max-w-2xl">
          Recensioni che <span className="text-emerald-600">contano davvero</span>.
        </h2>
        <p className="mt-4 text-lg text-slate-600 max-w-2xl">Niente troll, niente account falsi. Solo persone verificate che si recensiscono a vicenda.</p>

        <div className="mt-12 grid md:grid-cols-3 lg:grid-cols-4 gap-5">
          <div className="md:col-span-2 bg-emerald-950 text-white rounded-3xl p-8 relative overflow-hidden rp-grain">
            <ShieldCheck className="w-10 h-10 text-emerald-400 mb-4" />
            <h3 className="font-display font-bold text-2xl mb-2">KYC con documento</h3>
            <p className="text-emerald-100/80 text-base">Ogni utente verifica età maggiorenne e identità prima di poter scrivere o ricevere recensioni.</p>
          </div>
          <div className="bg-white rounded-3xl p-7 border border-slate-200">
            <Bot className="w-10 h-10 text-emerald-600 mb-4" />
            <h3 className="font-display font-bold text-xl mb-1.5 text-emerald-950">IA Moderazione</h3>
            <p className="text-slate-600 text-sm">Ogni commento passa controllo GPT-5.2 contro diffamazione e bullismo.</p>
          </div>
          <div className="bg-emerald-100 rounded-3xl p-7 border border-emerald-200">
            <Star className="w-10 h-10 text-emerald-700 mb-4 fill-amber-400" />
            <h3 className="font-display font-bold text-xl mb-1.5 text-emerald-950">60+ Skill</h3>
            <p className="text-emerald-900/80 text-sm">Carisma, lealtà, puntualità... scegli tu quali rendere pubbliche.</p>
          </div>
          <div className="bg-white rounded-3xl p-7 border border-slate-200">
            <FileCheck2 className="w-10 h-10 text-emerald-600 mb-4" />
            <h3 className="font-display font-bold text-xl mb-1.5 text-emerald-950">GDPR EU</h3>
            <p className="text-slate-600 text-sm">Conforme alla privacy europea e mondiale. Diritto all'oblio garantito.</p>
          </div>
          <div className="md:col-span-2 bg-gradient-to-br from-emerald-600 to-emerald-700 rounded-3xl p-8 text-white">
            <Lock className="w-10 h-10 text-emerald-200 mb-4" />
            <h3 className="font-display font-bold text-2xl mb-2">Nessun post, solo verità</h3>
            <p className="text-emerald-50/90 text-base">La tua pagina mostra solo recensioni che hai ricevuto. Niente vetrina, niente filtri.</p>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 sm:px-8 pb-24">
        <div className="rounded-3xl bg-emerald-950 text-white p-10 sm:p-16 relative overflow-hidden">
          <div className="absolute -right-20 -top-20 w-72 h-72 bg-emerald-500/20 rounded-full blur-3xl" />
          <h3 className="font-display font-black text-4xl sm:text-5xl max-w-2xl">Sei pronto a metterci la faccia?</h3>
          <p className="mt-5 text-emerald-100/80 text-lg max-w-xl">Iscriviti in 3 step: regole, dati, documento. Tutto verificato, tutto tracciato.</p>
          <Link to="/register" data-testid="footer-cta-register">
            <Button className="mt-8 bg-emerald-400 hover:bg-emerald-300 text-emerald-950 rounded-full px-8 py-6 text-base font-bold">
              Crea account verificato →
            </Button>
          </Link>
        </div>
        <p className="text-center text-xs text-slate-500 mt-8">© 2026 RecensPeople · GDPR compliant · Made in Italy</p>
      </section>
    </div>
  );
}
