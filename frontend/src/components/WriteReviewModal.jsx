import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { toast } from "sonner";
import StarRating from "./StarRating";
import { Bot } from "lucide-react";

export default function WriteReviewModal({ open, onClose, targetUser, onSuccess }) {
  const [skills, setSkills] = useState([]);
  const [ratings, setRatings] = useState({});
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setRatings({});
    setComment("");
    api.get("/skills").then((r) => setSkills(r.data.skills));
  }, [open]);

  const submit = async () => {
    if (Object.keys(ratings).length === 0) {
      toast.error("Valuta almeno una skill");
      return;
    }
    if (comment.length < 10) {
      toast.error("Commento minimo 10 caratteri");
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post("/reviews", {
        target_user_id: targetUser.id,
        skill_ratings: ratings,
        comment,
      });
      if (data.moderation_status === "approved") {
        toast.success("Recensione pubblicata!");
      } else if (data.moderation_status === "pending") {
        toast.message("Recensione in revisione AI", { description: data.moderation_reason });
      } else {
        toast.error("Recensione rifiutata", { description: data.moderation_reason });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Errore");
    } finally {
      setLoading(false);
    }
  };

  // Show top skills user has marked public, else first 15
  const visibleSkills = (targetUser?.public_skills?.length ? targetUser.public_skills : skills).slice(0, 20);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl" data-testid="write-review-modal">
        <DialogHeader>
          <DialogTitle className="font-display font-black text-2xl text-emerald-950">
            Recensisci {targetUser?.full_name}
          </DialogTitle>
          <DialogDescription className="text-slate-600">
            Valuta le skill e lascia un commento costruttivo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-3">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-2 text-xs text-amber-900">
            <Bot className="w-4 h-4 mt-0.5 flex-shrink-0" />
            L'IA controllerà questo commento per evitare diffamazione e bullismo.
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {visibleSkills.map((s) => (
              <div key={s} className="flex items-center justify-between py-1.5">
                <span className="text-sm text-emerald-950 font-medium">{s}</span>
                <StarRating
                  testId={`rate-${s}`}
                  value={ratings[s] || 0}
                  onChange={(v) => setRatings((r) => ({ ...r, [s]: v }))}
                />
              </div>
            ))}
          </div>

          <div>
            <label className="text-emerald-900 font-semibold text-sm">Commento</label>
            <Textarea data-testid="review-comment"
              value={comment} onChange={(e) => setComment(e.target.value)}
              maxLength={500}
              placeholder="Racconta un'esperienza reale, in modo costruttivo..."
              className="mt-1.5 rounded-xl min-h-[100px]"
            />
            <div className="text-xs text-slate-400 mt-1 text-right">{comment.length}/500</div>
          </div>

          <Button data-testid="review-submit" onClick={submit} disabled={loading}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-full py-6 font-bold">
            {loading ? "Invio..." : "Pubblica recensione"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
