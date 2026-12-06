/* ===== Données (modifiables) ===== */
const SERVICES = [
  { id: "express", nom: "Express", prix: 25, duree: "45 min", desc: "Extérieur, jantes et vitres." },
  { id: "complet", nom: "Complet", prix: 49, duree: "1 h 30", desc: "Extérieur + aspiration et nettoyage de l’intérieur.", star: true },
  { id: "premium", nom: "Premium", prix: 89, duree: "3 h", desc: "Complet + cire protectrice et shampoing des sièges." }
];
const VEHICULES = {
  citadine:   { nom: "Citadine", coef: 1 },
  berline:    { nom: "Berline / SUV", coef: 1.2 },
  utilitaire: { nom: "Utilitaire", coef: 1.4 }
};
const OPTIONS = [
  { id: "jantes", nom: "Jantes détaillées", prix: 10 },
  { id: "poils",  nom: "Poils d’animaux",   prix: 15 },
  { id: "odeur",  nom: "Désodorisant",      prix: 8 }
];
const CRENEAUX = ["09:00", "11:00", "14:00", "16:00"];
const CLE = "eclatauto_reservations";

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

  $("#listeOptions").innerHTML = OPTIONS.map((o) => `
    <label><input type="checkbox" name="option" value="${o.id}"> ${o.nom} (+${o.prix} €)</label>`).join("");
}

/* ===== Créneaux : on grise ceux déjà réservés ===== */
function afficherCreneaux() {
  const jour = $("#date").value;
  if (!jour) {
    $("#creneaux").innerHTML = '<p class="note">Choisissez d’abord un jour.</p>';
    return;
  }
  const pris = charger().filter((r) => r.date === jour).map((r) => r.heure);
  $("#creneaux").innerHTML = CRENEAUX.map((h) => {
    const complet = pris.includes(h);
    return `<label class="${complet ? "complet" : ""}">
      <input type="radio" name="heure" value="${h}" ${complet ? "disabled" : ""}> ${h.replace(":", " h ")}</label>`;
  }).join("");
}

/* ===== Calcul du prix et récapitulatif ===== */
function calculer() {
  const s = SERVICES.find((x) => x.id === document.querySelector('input[name="service"]:checked')?.value);
  const v = VEHICULES[$("#typeVehicule").value];
  const opts = [...document.querySelectorAll('input[name="option"]:checked')]
    .map((c) => OPTIONS.find((o) => o.id === c.value));
  if (!s) return null;
  const base = Math.round(s.prix * v.coef);
  const total = base + opts.reduce((somme, o) => somme + o.prix, 0);
  return { s, v, opts, base, total };
}

function majRecap() {
  const c = calculer();
  if (!c) return;
  let html = `<dt>${c.s.nom} (${c.v.nom})</dt><dd>${euro(c.base)}</dd>`;
  html += c.opts.map((o) => `<dt>${o.nom}</dt><dd>${euro(o.prix)}</dd>`).join("");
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
    options: c.opts.map((o) => o.nom),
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
  afficherCreneaux();
  majRecap();
  afficherLaveur();
}

/* ===== Espace laveur ===== */
function afficherLaveur() {
  const liste = charger().sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  const aFaire = liste.filter((r) => r.statut === "a-faire");
  const chiffre = liste.filter((r) => r.statut === "fait").reduce((s, r) => s + r.total, 0);

  $("#bilan").innerHTML = `
    <div><strong>${aFaire.length}</strong>lavage(s) à faire</div>
    <div><strong>${euro(chiffre)}</strong>encaissé</div>`;

  if (!liste.length) {
    $("#listeResa").innerHTML = '<p class="vide-msg">Aucune réservation pour le moment. Faites-en une ci-dessus pour la voir apparaître ici.</p>';
    return;
  }
  $("#listeResa").innerHTML = liste.map((r) => `
    <article class="resa ${r.statut === "fait" ? "fait" : ""}">
      <h3>${new Date(r.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" })} à ${r.heure.replace(":", " h ")} – ${esc(r.service)} (${euro(r.total)})</h3>
      <p><strong>${esc(r.nom)}</strong> · ${esc(r.tel)} · ${esc(r.email)}</p>
      <p>${esc(r.adresse)}, ${esc(r.cp)} ${esc(r.ville)}</p>
      <p>${esc(r.vehicule)}${r.modele ? " : " + esc(r.modele) : ""}${r.plaque ? " (" + esc(r.plaque) + ")" : ""}</p>
      <p>Eau : ${r.eau ? "oui" : "non"} · Électricité : ${r.elec ? "oui" : "non"}${r.options.length ? " · Options : " + esc(r.options.join(", ")) : ""}</p>
      ${r.infos ? `<p>Note du client : ${esc(r.infos)}</p>` : ""}
      <div class="actions">
        <button type="button" data-action="statut" data-id="${r.id}">${r.statut === "fait" ? "Remettre à faire" : "Marquer comme terminé"}</button>
        <button type="button" class="danger" data-action="suppr" data-id="${r.id}">Supprimer</button>
      </div>
    </article>`).join("");
}

function actionLaveur(e) {
  const b = e.target.closest("button[data-action]");
  if (!b) return;
  let liste = charger();
  if (b.dataset.action === "suppr") {
    if (!confirm("Supprimer cette réservation ?")) return;
    liste = liste.filter((r) => r.id !== b.dataset.id);
  } else {
    const r = liste.find((x) => x.id === b.dataset.id);
    if (r) r.statut = r.statut === "fait" ? "a-faire" : "fait";
  }
  sauver(liste);
  afficherLaveur();
  afficherCreneaux();
}

/* ===== Démarrage ===== */
function aujourdhui() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

afficherServices();
$("#date").min = aujourdhui();
afficherCreneaux();
majRecap();
afficherLaveur();

$("#cartesServices").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-choix]");
  if (!b) return;
  document.querySelector(`input[name="service"][value="${b.dataset.choix}"]`).checked = true;
  majRecap();
  $("#reserver").scrollIntoView();
});
$("#date").addEventListener("change", () => { afficherCreneaux(); majRecap(); });
$("#formResa").addEventListener("change", majRecap);
$("#formResa").addEventListener("submit", envoyer);
$("#listeResa").addEventListener("click", actionLaveur);
