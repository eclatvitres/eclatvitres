/* ===== Données (modifiables) ===== */
const SERVICES = [
  { id: "express", nom: "Formule 1 – Intérieur", prix: 20, duree: "45 min", desc: "Nettoyage intérieur complet : aspiration, tapis et surfaces. Sans lavage des sièges." },
  { id: "complet", nom: "Formule 2 – Extérieur", prix: 30, duree: "1 h 30", desc: "Lavage extérieur, vitres et nettoyage simple des jantes." },
  { id: "premium", nom: "Formule 3 – Tout complet", prix: 50, duree: "3 h", desc: "Intérieur et extérieur avec finitions et détails approfondis.", star: true }
];
const VEHICULES = {
  citadine:   { nom: "Citadine", coef: 1 },
  berline:    { nom: "Berline / SUV", coef: 1 },
  utilitaire: { nom: "Utilitaire", coef: 1 }
};
const OPTIONS = [
  { id: "jantes", nom: "Jantes détaillées", prix: 10 },
  { id: "poils",  nom: "Poils d’animaux",   prix: 15 },
  { id: "odeur",  nom: "Désodorisant",      prix: 8 }
];
const CLE = "eclatauto_reservations";
const EMAIL_CONFIG = window.EMAIL_CONFIG || {};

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

function creneauxPourDate(date) {
  const [annee, mois, jour] = date.split("-").map(Number);
  const weekEnd = [0, 6].includes(new Date(annee, mois - 1, jour).getDay());
  return weekEnd
    ? ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"]
    : ["18:00", "19:00"];
}

function emailEstConfigure() {
  return Boolean(
    window.emailjs &&
    EMAIL_CONFIG.publicKey &&
    EMAIL_CONFIG.serviceId &&
    EMAIL_CONFIG.templateId &&
    EMAIL_CONFIG.recipient
  );
}

function envoyerNotificationEmail(resa) {
  if (!emailEstConfigure()) return Promise.resolve({ configure: false, envoye: false });

  emailjs.init({ publicKey: EMAIL_CONFIG.publicKey });
  const date = new Date(resa.date + "T12:00").toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });
  const options = resa.options.length ? resa.options.join(", ") : "Aucune";
  const message = [
    `Nouvelle réservation ${resa.id}`,
    `Client : ${resa.nom}`,
    `Téléphone : ${resa.tel}`,
    `E-mail : ${resa.email}`,
    `Date : ${date}`,
    `Heure : ${resa.heure}`,
    `Formule : ${resa.service}`,
    `Véhicule : ${resa.vehicule}${resa.modele ? " – " + resa.modele : ""}`,
    `Adresse : ${resa.adresse}, ${resa.cp} ${resa.ville}`,
    `Options : ${options}`,
    `Total : ${euro(resa.total)}`
  ].join("\n");

  return emailjs.send(EMAIL_CONFIG.serviceId, EMAIL_CONFIG.templateId, {
    to_email: EMAIL_CONFIG.recipient,
    subject: `ÉclatAuto – nouvelle réservation ${resa.id}`,
    message,
    reservation_id: resa.id,
    client_name: resa.nom,
    client_phone: resa.tel,
    client_email: resa.email,
    reservation_date: date,
    reservation_time: resa.heure,
    service: resa.service,
    vehicle: resa.vehicule,
    options,
    total: euro(resa.total),
    address: `${resa.adresse}, ${resa.cp} ${resa.ville}`
  }).then(
    () => ({ configure: true, envoye: true }),
    (error) => {
      console.error("Notification e-mail impossible", error);
      return { configure: true, envoye: false };
    }
  );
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
  const dateAffichee = new Date(jour + "T12:00").toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long"
  });
  const creneaux = creneauxPourDate(jour).map((h) => {
    const complet = pris.includes(h);
    return `<label class="${complet ? "complet" : ""}">
      <input type="radio" name="heure" value="${h}" ${complet ? "disabled" : ""}>
      <span class="heure">${h.replace(":", " h ")}</span>
      <span class="disponibilite">${complet ? "Indisponible" : "Disponible"}</span>
    </label>`;
  }).join("");
  $("#creneaux").innerHTML = `
    <div class="creneaux-entete">
      <span class="creneaux-icone" aria-hidden="true">◷</span>
      <div><strong>Choisissez votre heure</strong><small>${dateAffichee}</small></div>
    </div>
    <div class="creneaux-grille">${creneaux}</div>`;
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

function estDimanche(date) {
  const [annee, mois, jour] = date.split("-").map(Number);
  return new Date(annee, mois - 1, jour).getDay() === 0;
}

function dateISO(date) {
  return date.toISOString().slice(0, 10);
}

function joursFeries(annee) {
  const paques = (() => {
    const a = annee % 19;
    const b = Math.floor(annee / 100);
    const c = annee % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mois = Math.floor((h + l - 7 * m + 114) / 31) - 1;
    const jour = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(Date.UTC(annee, mois, jour));
  })();
  const ajouter = (jours) => dateISO(new Date(paques.getTime() + jours * 86400000));

  return new Set([
    `${annee}-01-01`, `${annee}-05-01`, `${annee}-05-08`,
    `${annee}-07-14`, `${annee}-08-15`, `${annee}-11-01`,
    `${annee}-11-11`, `${annee}-12-25`,
    ajouter(1), ajouter(39), ajouter(50)
  ]);
}

function estJourFerie(date) {
  return joursFeries(Number(date.slice(0, 4))).has(date);
}

let moisAffiche = new Date();
moisAffiche.setDate(1);

function dateLocaleISO(annee, mois, jour) {
  return `${annee}-${String(mois + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`;
}

function afficherCalendrier() {
  const aujourd = aujourdhui();
  const annee = moisAffiche.getFullYear();
  const mois = moisAffiche.getMonth();
  const debutMois = new Date(annee, mois, 1);
  const joursDansLeMois = new Date(annee, mois + 1, 0).getDate();
  const decalage = (debutMois.getDay() + 6) % 7;
  const moisMinimum = aujourd.slice(0, 7);
  const moisCourant = `${annee}-${String(mois + 1).padStart(2, "0")}`;
  const titre = moisAffiche.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const joursSemaine = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  let jours = Array(decalage).fill('<span class="jour-vide" aria-hidden="true"></span>');

  for (let jour = 1; jour <= joursDansLeMois; jour++) {
    const valeur = dateLocaleISO(annee, mois, jour);
    const indisponible = valeur < aujourd || estJourFerie(valeur);
    const selectionne = valeur === $("#date").value;
    const classe = [selectionne ? "selectionne" : "", indisponible ? "indisponible" : ""].filter(Boolean).join(" ");
    const raison = estJourFerie(valeur) ? "Jour férié" : "Date indisponible";
    jours.push(`<button type="button" class="jour ${classe}" data-date="${valeur}" ${indisponible ? "disabled" : ""} aria-label="${jour} ${titre}" title="${indisponible ? raison : "Choisir cette date"}">${jour}</button>`);
  }

  $("#calendrier").innerHTML = `
    <div class="calendrier-barre">
      <button type="button" class="mois-navigation" data-mois="precedent" aria-label="Mois précédent" ${moisCourant <= moisMinimum ? "disabled" : ""}>‹</button>
      <strong>${titre}</strong>
      <button type="button" class="mois-navigation" data-mois="suivant" aria-label="Mois suivant">›</button>
    </div>
    <div class="jours-semaine">${joursSemaine.map((jour) => `<span>${jour}</span>`).join("")}</div>
    <div class="jours-grille">${jours.join("")}</div>
    <div class="calendrier-legende"><span><i class="pastille disponible"></i> Disponible</span><span><i class="pastille ferme"></i> Fermé</span></div>`;
}

function choisirDate(valeur) {
  if (estJourFerie(valeur) || valeur < aujourdhui()) return;
  $("#date").value = valeur;
  montrerErreur("#errCreneau", "");
  afficherCalendrier();
  afficherCreneaux();
  majRecap();
}

function formaterTelephone(valeur) {
  const chiffres = valeur.replace(/\D/g, "").slice(0, 10);
  return chiffres.match(/.{1,2}/g)?.join(" ") || "";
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
  if (estJourFerie($("#date").value)) {
    montrerErreur("#errCreneau", "Les réservations ne sont pas disponibles les jours fériés.");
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
    modele: $("#modele").value.trim(),
    adresse: $("#adresse").value.trim(), cp: $("#cp").value.trim(), ville: $("#ville").value.trim(),
    eau: $("#eau").checked, elec: $("#elec").checked, infos: $("#infos").value.trim(),
    nom: $("#nom").value.trim(), tel: $("#tel").value.trim(), email: $("#email").value.trim()
  };

  const liste = charger();
  liste.push(resa);
  sauver(liste);
  envoyerNotificationEmail(resa);

  const conf = $("#confirmation");
  conf.hidden = false;
  conf.innerHTML = `<h3>Réservation confirmée</h3>
    <p>Merci ${esc(resa.nom)}. Votre numéro : <strong>${resa.id}</strong>.
    Le laveur vient le ${new Date(resa.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}
    à ${resa.heure.replace(":", " h ")} au ${esc(resa.adresse)}, ${esc(resa.ville)}. Total à régler : ${euro(resa.total)}.</p>`;
  conf.scrollIntoView({ behavior: "smooth", block: "center" });

  e.target.reset();
  moisAffiche = new Date();
  moisAffiche.setDate(1);
  $("#date").min = aujourdhui();
  afficherCalendrier();
  afficherCreneaux();
  majRecap();
  afficherLaveur();
}

/* ===== Espace laveur ===== */
function afficherLaveur() {
  if (!$("#bilan") || !$("#listeResa")) return;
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
      <p>${esc(r.vehicule)}${r.modele ? " : " + esc(r.modele) : ""}</p>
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
afficherCalendrier();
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
$("#calendrier").addEventListener("click", (e) => {
  const navigation = e.target.closest("button[data-mois]");
  if (navigation) {
    moisAffiche.setMonth(moisAffiche.getMonth() + (navigation.dataset.mois === "suivant" ? 1 : -1));
    afficherCalendrier();
    return;
  }
  const jour = e.target.closest("button[data-date]");
  if (jour) choisirDate(jour.dataset.date);
});
$("#tel").addEventListener("input", (e) => {
  e.target.value = formaterTelephone(e.target.value);
});
$("#formResa").addEventListener("change", majRecap);
$("#formResa").addEventListener("submit", envoyer);
if ($("#listeResa")) $("#listeResa").addEventListener("click", actionLaveur);
