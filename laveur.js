const CLE = "eclatvitres_reservations";
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euro = (n) => n.toLocaleString("fr-FR") + " €";
function charger() { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; } }
function sauver(liste) { localStorage.setItem(CLE, JSON.stringify(liste)); }

function afficherLaveur() {
  const liste = charger().sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  const aFaire = liste.filter((r) => r.statut === "a-faire"), chiffre = liste.filter((r) => r.statut === "fait").reduce((s, r) => s + r.total, 0);
  $("#bilan").innerHTML = `<div><strong>${aFaire.length}</strong>rendez-vous à faire</div><div><strong>${euro(chiffre)}</strong>encaissé</div>`;
  if (!liste.length) { $("#listeResa").innerHTML = '<p class="vide-msg">Aucune réservation pour le moment.</p>'; return; }
  $("#listeResa").innerHTML = liste.map((r) => {
    const vitrages = (r.details || []).map((d) => `${d.nom} × ${d.nombre}`).join(" · ");
    const parrainage = r.typeParrainage === "parrain" ? `Parrain : remise de 20 % à vérifier · personne recommandée : ${esc(r.nomParrain || "nom non indiqué")}` : r.typeParrainage === "filleul" ? `Personne recommandée : ${esc(r.nom)} · parrain indiqué : ${esc(r.nomParrain || "nom non indiqué")}` : "";
    return `<article class="resa ${r.statut === "fait" ? "fait" : ""}"><h3>${new Date(r.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} à ${r.heure.replace(":", " h ")} – ${esc(r.service)} (${euro(r.total)})</h3><p><strong>${esc(r.nom)}</strong> · ${esc(r.tel)} · ${esc(r.email)}</p><p>${esc(r.adresse)}, ${esc(r.cp)} ${esc(r.ville)}</p><p>${esc(vitrages)} · ${r.nombre} fenêtre(s)</p>${parrainage ? `<p><strong>Parrainage à vérifier :</strong> ${parrainage}</p>` : ""}${r.infos ? `<p>Note : ${esc(r.infos)}</p>` : ""}<div class="actions"><button type="button" data-action="statut" data-id="${r.id}">${r.statut === "fait" ? "Remettre à faire" : "Marquer comme terminé"}</button><button type="button" class="danger" data-action="suppr" data-id="${r.id}">Supprimer</button></div></article>`;
  }).join("");
}

$("#listeResa").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]"); if (!button) return;
  let liste = charger();
  if (button.dataset.action === "suppr") { if (!confirm("Supprimer cette réservation ?")) return; liste = liste.filter((r) => r.id !== button.dataset.id); }
  else { const r = liste.find((item) => item.id === button.dataset.id); if (r) r.statut = r.statut === "fait" ? "a-faire" : "fait"; }
  sauver(liste); afficherLaveur();
});
afficherLaveur();
