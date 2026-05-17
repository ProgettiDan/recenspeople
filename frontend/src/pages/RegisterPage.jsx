import { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { CheckCircle2, FileCheck2, ShieldAlert, Camera, IdCard } from "lucide-react";

const RULES = [
  "Vietato qualsiasi contenuto diffamatorio, offensivo o discriminatorio.",
  "Vietato il bullismo, le minacce e l'incitamento all'odio.",
  "Vietato pubblicare informazioni false o dati sensibili di terzi.",
  "Le recensioni devono essere basate su esperienze reali e verificabili.",
  "L'account può essere sospeso permanentemente per violazioni gravi.",
];

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

export default function RegisterPage() {
  const nav = useNavigate();
  const { register } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    accepted_rules: false,
    accepted_privacy: false,
    full_name: "",
    username: "",
    email: "",
    password: "",
    birth_date: "",
    document_image: "",
    selfie_image: "",
  });
  const docRef = useRef();
  const selfieRef = useRef();

  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setLoading(true);
    try {
      const user = await register(form);
      toast.success("Account creato! In attesa di verifica documento.");
      nav(`/profile/${user.id}`);
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Errore registrazione");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="max-w-xl mx-auto px-6 py-12">
        <div className="flex items-center gap-2 mb-8" data-testid="register-stepper">
          {[1,2,3].map((s) => (
            <div key={s} className="flex-1">
              <div className={`h-1.5 rounded-full ${s <= step ? 'bg-emerald-600' : 'bg-slate-200'}`} />
              <div className={`mt-2 text-xs font-mono ${s === step ? 'text-emerald-700 font-bold' : 'text-slate-400'}`}>STEP {s}/3</div>
            </div>
          ))}
        </div>

        {step === 1 && (
          <div data-testid="step-rules">
            <h1 className="font-display font-black text-3xl text-emerald-950">Regole e Privacy</h1>
            <p className="text-slate-600 mt-2 mb-6">RecensPeople ha tolleranza zero contro diffamazione e bullismo.</p>

            <div className="space-y-3 mb-6 bg-emerald-50 rounded-2xl p-5 border border-emerald-200">
              {RULES.map((r, i) => (
                <div key={i} className="flex gap-3 text-sm text-emerald-900">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <span>{r}</span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox data-testid="check-rules" checked={form.accepted_rules} onCheckedChange={(v) => update("accepted_rules", !!v)} className="mt-0.5" />
                <span className="text-sm text-slate-700">Accetto il <strong>Regolamento</strong> di RecensPeople e accetto sanzioni in caso di violazione.</span>
              </label>
              <label className="flex items-start gap-3 cursor-pointer">
                <Checkbox data-testid="check-privacy" checked={form.accepted_privacy} onCheckedChange={(v) => update("accepted_privacy", !!v)} className="mt-0.5" />
                <span className="text-sm text-slate-700">Accetto la <strong>Privacy Policy</strong> (GDPR EU 2016/679) e il trattamento del documento d'identità per la sola verifica.</span>
              </label>
            </div>

            <Button data-testid="step1-next" disabled={!form.accepted_rules || !form.accepted_privacy} onClick={() => setStep(2)} className="mt-8 w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 font-bold rp-shadow-green">
              Continua →
            </Button>
          </div>
        )}

        {step === 2 && (
          <div data-testid="step-personal">
            <h1 className="font-display font-black text-3xl text-emerald-950">I tuoi dati</h1>
            <p className="text-slate-600 mt-2 mb-6">Solo per maggiorenni. I dati saranno verificati.</p>

            <div className="space-y-4">
              <div>
                <Label className="text-emerald-900 font-semibold">Nome completo</Label>
                <Input data-testid="reg-full-name" value={form.full_name} onChange={(e) => update("full_name", e.target.value)} className="mt-1.5 rounded-xl py-6" placeholder="Mario Rossi" />
              </div>
              <div>
                <Label className="text-emerald-900 font-semibold">Username</Label>
                <Input data-testid="reg-username" value={form.username} onChange={(e) => update("username", e.target.value.toLowerCase().replace(/\s/g,''))} className="mt-1.5 rounded-xl py-6" placeholder="mario_rossi" />
              </div>
              <div>
                <Label className="text-emerald-900 font-semibold">Email</Label>
                <Input data-testid="reg-email" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} className="mt-1.5 rounded-xl py-6" placeholder="mario@example.com" />
              </div>
              <div>
                <Label className="text-emerald-900 font-semibold">Password (min 8)</Label>
                <Input data-testid="reg-password" type="password" value={form.password} onChange={(e) => update("password", e.target.value)} className="mt-1.5 rounded-xl py-6" />
              </div>
              <div>
                <Label className="text-emerald-900 font-semibold">Data di nascita</Label>
                <Input data-testid="reg-birth" type="date" value={form.birth_date} onChange={(e) => update("birth_date", e.target.value)} className="mt-1.5 rounded-xl py-6" />
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)} className="rounded-full px-6 py-6">← Indietro</Button>
              <Button data-testid="step2-next"
                disabled={!form.full_name || !form.username || !form.email || form.password.length < 8 || !form.birth_date}
                onClick={() => setStep(3)}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 font-bold">
                Continua →
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div data-testid="step-kyc">
            <h1 className="font-display font-black text-3xl text-emerald-950">Verifica identità</h1>
            <p className="text-slate-600 mt-2 mb-6">Carica una foto del documento e un selfie. L'IA + un moderatore controlleranno.</p>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <p className="text-xs text-amber-900">I documenti sono criptati e usati esclusivamente per la verifica età/identità. Cancellabili su richiesta.</p>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="text-emerald-900 font-semibold flex items-center gap-2"><IdCard className="w-4 h-4" />Documento d'identità</Label>
                <input ref={docRef} type="file" accept="image/*" hidden data-testid="reg-doc-input"
                  onChange={async (e) => { const f = e.target.files?.[0]; if (f) update("document_image", await fileToBase64(f)); }} />
                <button type="button" onClick={() => docRef.current?.click()}
                  className="mt-1.5 w-full rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-6 text-center hover:border-emerald-600 transition">
                  {form.document_image ? (
                    <img src={form.document_image} alt="doc" className="w-32 h-20 object-cover mx-auto rounded-lg" />
                  ) : (
                    <div className="text-emerald-700 text-sm">📎 Carica foto del documento</div>
                  )}
                </button>
              </div>
              <div>
                <Label className="text-emerald-900 font-semibold flex items-center gap-2"><Camera className="w-4 h-4" />Selfie</Label>
                <input ref={selfieRef} type="file" accept="image/*" hidden data-testid="reg-selfie-input"
                  onChange={async (e) => { const f = e.target.files?.[0]; if (f) update("selfie_image", await fileToBase64(f)); }} />
                <button type="button" onClick={() => selfieRef.current?.click()}
                  className="mt-1.5 w-full rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 p-6 text-center hover:border-emerald-600 transition">
                  {form.selfie_image ? (
                    <img src={form.selfie_image} alt="selfie" className="w-20 h-20 object-cover mx-auto rounded-full" />
                  ) : (
                    <div className="text-emerald-700 text-sm">📷 Carica selfie</div>
                  )}
                </button>
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <Button variant="outline" onClick={() => setStep(2)} className="rounded-full px-6 py-6">← Indietro</Button>
              <Button data-testid="step3-submit"
                disabled={!form.document_image || !form.selfie_image || loading}
                onClick={submit}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 font-bold rp-shadow-green">
                {loading ? "Creazione..." : <><FileCheck2 className="w-4 h-4 mr-2" />Completa registrazione</>}
              </Button>
            </div>
          </div>
        )}

        <div className="mt-8 text-center text-sm text-slate-600">
          Hai già un account? <Link to="/login" className="text-emerald-700 font-bold hover:underline">Accedi</Link>
        </div>
      </div>
    </div>
  );
}
