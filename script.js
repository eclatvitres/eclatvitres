/* ===== Données (modifiables) ===== */
const SERVICES = [
  { id: "interieur", nom: "Intérieur", prix: 20, duree: "1 h", desc: "Aspiration et nettoyage complet de l’intérieur, sans lavage des sièges." },
  { id: "exterieur", nom: "Extérieur", prix: 25, duree: "1 h", desc: "Lavage extérieur et nettoyage des vitres." },
  { id: "complet", nom: "Intérieur + extérieur", prix: 50, duree: "2 h", desc: "La prestation complète : intérieur et extérieur.", star: true }
];
const VEHICULES = {
  citadine:   { nom: "Citadine" },
  berline:    { nom: "Berline / SUV" },
  utilitaire: { nom: "Utilitaire" }
};
const CLE = "eclatauto_reservations";
let moisAffiche = new Date();
moisAffiche.setDate(1);

/* ===== Outils ===== */
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euro = (n) => n.toLocaleString("fr-FR") + " €";

function charger() {
  try { return JSON.parse(localStorage.getItem(CLE)) || []; }
  catch (e) { return []; }
}
function sauver(liste) {
  try { localStorage.setItem(CLE, JSON.stringify(liste)); }
  catch (e) { console.error("Sauvegarde impossible", e); }
}

/* ===== Affichage des formules ===== */
function afficherServices() {
  $("#cartesServices").innerHTML = SERVICES.map((s) => `
    <article class="carte ${s.star ? "star" : ""}">
      ${s.star ? '<span class="badge">Le plus demandé</span>' : ""}
      <h3>${s.nom}</h3>
      <p class="prix">${s.prix} €</p>
      <p class="duree">Environ ${s.duree}</p>
      <p>${s.desc}</p>
      <button class="btn" type="button" data-choix="${s.id}">Choisir</button>
    </article>`).join("");

  $("#choixService").innerHTML = SERVICES.map((s, i) => `
    <label><input type="radio" name="service" value="${s.id}" ${i === 1 ? "checked" : ""}>
      ${s.nom}<small>${s.prix} € · ${s.duree}</small></label>`).join("");

  $("#typeVehicule").innerHTML = Object.entries(VEHICULES)
    .map(([id, v]) => `<option value="${id}">${v.nom}</option>`).join("");

}

function formatMois(date) {
  return date.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
}

function estPasse(date) {
  return date < aujourdhui();
}

function creneauxPourDate(jour) {
  const date = new Date(`${jour}T12:00:00`);
  const semaine = date.getDay();
  if (semaine === 0 || semaine === 6) {
    return Array.from({ length: 10 }, (_, i) => `${String(i + 9).padStart(2, "0")}:00`);
  }
  if (semaine === 3) return ["15:00", "16:00", "17:00"];
  return ["18:00"];
}

function afficherCalendrier() {
  const calendrier = $("#calendrier");
  const annee = moisAffiche.getFullYear();
  const mois = moisAffiche.getMonth();
  const premierJour = new Date(annee, mois, 1);
  const dernierJour = new Date(annee, mois + 1, 0).getDate();
  const decalage = (premierJour.getDay() + 6) % 7;
  const selection = $("#date").value;
  const jours = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  let html = `<div class="calendrier-entete">
    <button type="button" class="mois-btn" data-mois="precedent" aria-label="Mois précédent">‹</button>
    <strong>${formatMois(moisAffiche)}</strong>
    <button type="button" class="mois-btn" data-mois="suivant" aria-label="Mois suivant">›</button>
  </div><div class="jours-semaine">${jours.map((j) => `<span>${j}</span>`).join("")}</div><div class="jours">`;
  for (let i = 0; i < decalage; i++) html += '<span class="jour-vide"></span>';
  for (let jour = 1; jour <= dernierJour; jour++) {
    const valeur = `${annee}-${String(mois + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
    const date = new Date(annee, mois, jour);
    const indisponible = estPasse(valeur);
    const aujourd = valeur === aujourdhui();
    html += `<button type="button" class="jour ${selection === valeur ? "selectionne" : ""} ${aujourd ? "aujourd-hui" : ""}" data-date="${valeur}" ${indisponible ? "disabled" : ""}>${jour}</button>`;
  }
  html += "</div><p class=\"legende-calendrier\"><span></span> Jours passés indisponibles</p>";
  calendrier.innerHTML = html;
}

function choisirDate(valeur) {
  $("#date").value = valeur;
  afficherCalendrier();
  afficherCreneaux();
  majRecap();
}

/* ===== Créneaux : on grise ceux déjà réservés ===== */
function afficherCreneaux() {
  const jour = $("#date").value;
  if (!jour) {
    $("#creneaux").innerHTML = '<p class="note">Choisissez d’abord un jour.</p>';
    return;
  }
  const pris = charger().filter((r) => r.date === jour).map((r) => r.heure);
  $("#creneaux").innerHTML = creneauxPourDate(jour).map((h) => {
    const complet = pris.includes(h);
    return `<label class="${complet ? "complet" : ""}">
      <input type="radio" name="heure" value="${h}" ${complet ? "disabled" : ""}> ${h.replace(":", " h ")}</label>`;
  }).join("");
}

/* ===== Calcul du prix et récapitulatif ===== */
function calculer() {
  const s = SERVICES.find((x) => x.id === document.querySelector('input[name="service"]:checked')?.value);
  const v = VEHICULES[$("#typeVehicule").value];
  if (!s) return null;
  const base = s.prix;
  return { s, v, opts: [], base, total: base };
}

function majRecap() {
  const c = calculer();
  if (!c) return;
  let html = `<dt>${c.s.nom} (${c.v.nom})</dt><dd>${euro(c.base)}</dd>`;
  const jour = $("#date").value, h = document.querySelector('input[name="heure"]:checked')?.value;
  html += jour && h
    ? `<dt>Rendez-vous</dt><dd>${new Date(jour + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} à ${h.replace(":", " h ")}</dd>`
    : '<dt class="vide">Choisissez un jour et une heure.</dt>';
  $("#recapLignes").innerHTML = html;
  $("#recapTotal").textContent = euro(c.total);
}

/* ===== Envoi du formulaire ===== */
function montrerErreur(id, msg) {
  const el = $(id);
  el.textContent = msg;
  el.hidden = !msg;
}

function envoyer(e) {
  e.preventDefault();
  montrerErreur("#errCreneau", "");
  montrerErreur("#errForm", "");

  const heure = document.querySelector('input[name="heure"]:checked')?.value;
  if (!$("#date").value || !heure) {
    montrerErreur("#errCreneau", "Choisissez un jour et un créneau horaire.");
    return;
  }
  const requis = ["#adresse", "#cp", "#ville", "#nom", "#tel", "#email"];
  if (requis.some((id) => !$(id).value.trim())) {
    montrerErreur("#errForm", "Complétez l’adresse et vos coordonnées avant de confirmer.");
    return;
  }
  if (!/^\d{5}$/.test($("#cp").value.trim())) {
    montrerErreur("#errForm", "Le code postal doit contenir 5 chiffres.");
    return;
  }
  if (!/^\S+@\S+\.\S+$/.test($("#email").value.trim())) {
    montrerErreur("#errForm", "Cette adresse e-mail n’est pas valide.");
    return;
  }

  const c = calculer();
  const resa = {
    id: "R" + Date.now().toString(36).toUpperCase(),
    statut: "a-faire",
    date: $("#date").value, heure,
    service: c.s.nom, vehicule: c.v.nom,
    options: [],
    total: c.total,
    modele: $("#modele").value.trim(), plaque: $("#plaque").value.trim().toUpperCase(),
    adresse: $("#adresse").value.trim(), cp: $("#cp").value.trim(), ville: $("#ville").value.trim(),
    eau: $("#eau").checked, elec: $("#elec").checked, infos: $("#infos").value.trim(),
    nom: $("#nom").value.trim(), tel: $("#tel").value.trim(), email: $("#email").value.trim()
  };

  const liste = charger();
  liste.push(resa);
  sauver(liste);

  const conf = $("#confirmation");
  conf.hidden = false;
  conf.innerHTML = `<h3>Réservation confirmée</h3>
    <p>Merci ${esc(resa.nom)}. Votre numéro : <strong>${resa.id}</strong>.
    Le laveur vient le ${new Date(resa.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
    à ${resa.heure.replace(":", " h ")} au ${esc(resa.adresse)}, ${esc(resa.ville)}. Total à régler : ${euro(resa.total)}.</p>`;
  conf.scrollIntoView({ behavior: "smooth", block: "center" });

  e.target.reset();
  $("#date").min = aujourdhui();
  afficherCalendrier();
  afficherCreneaux();
  majRecap();
}

/* ===== Démarrage ===== */
function aujourdhui() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

afficherServices();
$("#date").min = aujourdhui();
afficherCalendrier();
afficherCreneaux();
majRecap();

$("#cartesServices").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-choix]");
  if (!b) return;
  document.querySelector(`input[name="service"][value="${b.dataset.choix}"]`).checked = true;
  majRecap();
  $("#reserver").scrollIntoView();
});
$("#calendrier").addEventListener("click", (e) => {
  const bouton = e.target.closest("button");
  if (!bouton) return;
  if (bouton.dataset.date) choisirDate(bouton.dataset.date);
  if (bouton.dataset.mois === "precedent") {
    const courant = new Date();
    courant.setDate(1);
    const moisPrecedent = new Date(moisAffiche.getFullYear(), moisAffiche.getMonth() - 1, 1);
    if (moisPrecedent >= courant) { moisAffiche = moisPrecedent; afficherCalendrier(); }
  }
  if (bouton.dataset.mois === "suivant") {
    moisAffiche = new Date(moisAffiche.getFullYear(), moisAffiche.getMonth() + 1, 1);
    afficherCalendrier();
  }
});
$("#formResa").addEventListener("change", majRecap);
$("#formResa").addEventListener("submit", envoyer);
