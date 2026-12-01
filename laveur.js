const CLE = "eclatauto_reservations";

const $ = (selector) => document.querySelector(selector);
const esc = (text) => String(text).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const euro = (amount) => amount.toLocaleString("fr-FR") + " €";

function charger() {
  try { return JSON.parse(localStorage.getItem(CLE)) || []; }
  catch { return []; }
}

function sauver(liste) {
  localStorage.setItem(CLE, JSON.stringify(liste));
}

function afficherLaveur() {
  const liste = charger().sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  const aFaire = liste.filter((resa) => resa.statut === "a-faire");
  const chiffre = liste.filter((resa) => resa.statut === "fait")
    .reduce((total, resa) => total + resa.total, 0);

  $("#bilan").innerHTML = `
    <div><strong>${aFaire.length}</strong>lavage(s) à faire</div>
    <div><strong>${euro(chiffre)}</strong>encaissé</div>`;

  if (!liste.length) {
    $("#listeResa").innerHTML = '<p class="vide-msg">Aucune réservation pour le moment.</p>';
    return;
  }

  $("#listeResa").innerHTML = liste.map((resa) => `
    <article class="resa ${resa.statut === "fait" ? "fait" : ""}">
      <h3>${new Date(resa.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} à ${resa.heure.replace(":", " h ")} – ${esc(resa.service)} (${euro(resa.total)})</h3>
      <p><strong>${esc(resa.nom)}</strong> · ${esc(resa.tel)} · ${esc(resa.email)}</p>
      <p>${esc(resa.adresse)}, ${esc(resa.cp)} ${esc(resa.ville)}</p>
      <p>${esc(resa.vehicule)}${resa.modele ? " : " + esc(resa.modele) : ""}</p>
      <p>Eau : ${resa.eau ? "oui" : "non"} · Électricité : ${resa.elec ? "oui" : "non"}${resa.options.length ? " · Options : " + esc(resa.options.join(", ")) : ""}</p>
      ${resa.infos ? `<p>Note du client : ${esc(resa.infos)}</p>` : ""}
      <div class="actions">
        <button type="button" data-action="statut" data-id="${resa.id}">${resa.statut === "fait" ? "Remettre à faire" : "Marquer comme terminé"}</button>
        <button type="button" class="danger" data-action="suppr" data-id="${resa.id}">Supprimer</button>
      </div>
    </article>`).join("");
}

$("#listeResa").addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  let liste = charger();
  if (button.dataset.action === "suppr") {
    if (!confirm("Supprimer cette réservation ?")) return;
    liste = liste.filter((resa) => resa.id !== button.dataset.id);
  } else {
    const resa = liste.find((item) => item.id === button.dataset.id);
    if (resa) resa.statut = resa.statut === "fait" ? "a-faire" : "fait";
  }
  sauver(liste);
  afficherLaveur();
});

afficherLaveur();
