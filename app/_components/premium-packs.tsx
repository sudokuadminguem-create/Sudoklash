"use client";
import { useEffect, useState } from "react";
import { Gem } from "lucide-react";
import { premiumPacks, euroPrice } from "@/lib/premium";
import { authHeaders } from "@/app/lib/auth-headers";
import type { Cosmetics } from "@/hooks/use-cosmetics";
import { useI18n } from "@/app/lib/i18n";
import { pagePath } from "@/app/lib/site-pages";
export function PremiumPacks({
  signedIn,
  openAuth,
  cosmetics,
}: Readonly<{
  signedIn: boolean;
  openAuth: () => void;
  cosmetics: Cosmetics;
}>) {
  const [available, setAvailable] = useState<boolean | null>(null),
    [busy, setBusy] = useState(""),
    [message, setMessage] = useState(""),
    // Digital content delivered at once: the buyer must waive the right of withdrawal first
    // (French Consumer Code, art. L221-28 13°).
    [waived, setWaived] = useState(false);
  const { t, locale } = useI18n();
  useEffect(() => {
    let live = true;
    void fetch("/api/premium/checkout", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ available: boolean }>)
      .then((v: { available: boolean }) => {
        if (live) setAvailable(v.available);
      })
      .catch(() => {
        if (live) setAvailable(false);
      });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    const query = new URLSearchParams(location.search),
      sessionId = query.get("premium_session");
    if (query.has("premium_cancelled")) setMessage("Paiement annulé. Aucun crédit n’a été ajouté.");
    if (!signedIn || !sessionId) return;
    let live = true;
    const verify = async () => {
      setMessage("Vérification du paiement…");
      try {
        const r = await fetch("/api/premium/checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...(await authHeaders()) },
          body: JSON.stringify({ action: "verify", sessionId }),
        });
        if (!r.ok) throw new Error("verify");
        const data = (await r.json()) as { gems: number };
        await cosmetics.refresh();
        if (live) {
          setMessage(`Paiement confirmé : ${data.gems} Sudogemmes créditées.`);
          const url = new URL(location.href);
          url.searchParams.delete("premium_session");
          history.replaceState(null, "", url);
        }
      } catch {
        if (live)
          setMessage(
            "Paiement en attente de confirmation. Tes Sudogemmes seront créditées après validation ; tu peux actualiser cette page.",
          );
      }
    };
    void verify();
    return () => {
      live = false;
    };
  }, [signedIn]);
  const buy = async (packId: string) => {
    if (!signedIn) {
      openAuth();
      return;
    }
    if (!waived) {
      setMessage(t("purchase.waiverRequired"));
      return;
    }
    setBusy(packId);
    setMessage("");
    try {
      const r = await fetch("/api/premium/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(await authHeaders()) },
        body: JSON.stringify({ packId, waiveWithdrawal: true }),
      });
      if (!r.ok) throw new Error("checkout");
      const data = (await r.json()) as { url: string };
      const url = new URL(data.url);
      if (url.protocol !== "https:" || url.hostname !== "checkout.stripe.com")
        throw new Error("url");
      location.assign(url.href);
    } catch {
      setMessage("Paiement indisponible pour le moment. Aucun crédit ajouté.");
      setBusy("");
    }
  };
  return (
    <section className="premium-section" aria-label="Packs de Sudogemmes">
      <span className="eyebrow">MONNAIE PREMIUM</span>
      <h2>Les Sudogemmes</h2>
      <p>
        Acheter des Sudogemmes, c’est avant tout une façon de soutenir le développement de
        Sudoklash. Elles servent à débloquer des cosmétiques et ne donnent aucun avantage en partie.
      </p>
      {available === false && (
        <p className="premium-unavailable">
          <output>Les packs sont prêts. Les paiements ne sont pas encore activés.</output>
        </p>
      )}
      {available === true && signedIn && (
        <label className="support-consent purchase-waiver">
          <input type="checkbox" checked={waived} onChange={(e) => setWaived(e.target.checked)} />
          <span>
            {t("purchase.waiver")}{" "}
            <a href={pagePath("sales", locale)} target="_blank" rel="noopener">
              {t("purchase.terms")}
            </a>
            .
          </span>
        </label>
      )}
      <div className="premium-packs">
        {premiumPacks.map((p) => (
          <article key={p.id}>
            <Gem aria-hidden="true" />
            <h3>{p.name}</h3>
            <strong>{p.gems.toLocaleString("fr-FR")}</strong>
            <span>Sudogemmes</span>
            <button
              className="primary"
              disabled={available !== true || !!busy || (signedIn && !waived)}
              onClick={() => void buy(p.id)}
            >
              {busy === p.id ? "Ouverture du paiement…" : `Acheter · ${euroPrice(p.cents)}`}
            </button>
          </article>
        ))}
      </div>
      <p>
        Paiement unique. Aucun abonnement. Crédit sur ton compte après confirmation du paiement.
      </p>
      {message && (
        <p>
          <output>{message}</output>
        </p>
      )}
    </section>
  );
}
