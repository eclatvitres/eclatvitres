/* ===== Tarifs vitrages : accessibles et modifiables ===== */
const SERVICES = [
  { id: "interieur", nom: "Formule 1 – Intérieur", prix: { vitrage: 3.5 }, duree: "Vitrage intérieur", desc: "Nettoyage de la face intérieure de vos fenêtres." },
  { id: "exterieur", nom: "Formule 2 – Extérieur", prix: { vitrage: 3.5 }, duree: "Vitrage extérieur", desc: "Nettoyage de la face extérieure de vos fenêtres." },
  { id: "double", nom: "Formule 3 – Intérieur + extérieur", prix: { vitrage: 7 }, duree: "Le nettoyage complet", desc: "Nettoyage des deux faces de vos fenêtres.", star: true }
];
const TYPES = [{ id: "vitrage", nom: "Fenêtres" }];
const TAUX_PARRAINAGE = 0.2;
const CLE = "eclatvitres_reservations";
const $ = (s) => document.querySelector(s);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const euro = (n) => n.toLocaleString("fr-FR") + " €";

function charger() { try { return JSON.parse(localStorage.getItem(CLE)) || []; } catch { return []; } }
function sauver(liste) { try { localStorage.setItem(CLE, JSON.stringify(liste)); } catch (e) { console.error("Sauvegarde impossible", e); } }

function afficherServices() {
  $("#cartesServices").innerHTML = SERVICES.map((s) => `<article class="carte ${s.star ? "star" : ""}">${s.star ? '<span class="badge">Le plus choisi</span>' : ""}<h3>${s.nom}</h3><p class="prix">${euro(s.prix.vitrage)} / fenêtre</p><p class="duree">${s.duree}</p><p>${s.desc}</p><button class="btn btn-secondaire" type="button" data-choix="${s.id}">Choisir cette formule</button></article>`).join("");
  $("#choixService").innerHTML = SERVICES.map((s, i) => `<label><input type="radio" name="service" value="${s.id}" ${i === 2 ? "checked" : ""}><strong>${s.nom}</strong><small>${euro(s.prix.vitrage)} · fenêtre</small></label>`).join("");
}

function quantites() { return { vitrage: Number($("#nbVitrages").value) || 0 }; }
function calculer() {
  const service = SERVICES.find((s) => s.id === document.querySelector('input[name="service"]:checked')?.value); if (!service) return null;
  const q = quantites(), nombre = q.vitrage, sousTotal = nombre * service.prix.vitrage, parrainage = $("#parrainage")?.checked === true, typeParrainage = $("#typeParrainage")?.value || "", remise = parrainage && typeParrainage === "parrain" ? Math.round(sousTotal * TAUX_PARRAINAGE * 100) / 100 : 0;
  const lignes = nombre ? [{ ...TYPES[0], nombre, prixUnitaire: service.prix.vitrage, total: sousTotal }] : [];
  return { service, q, lignes, nombre, sousTotal, parrainage, typeParrainage, remise, total: sousTotal - remise };
}
function majRecap() {
  const c = calculer(); if (!c) return;
  let html = `<dt>${c.service.nom}</dt><dd></dd>`;
  html += c.lignes.length ? c.lignes.map((l) => `<dt>${l.nom} × ${l.nombre}</dt><dd>${euro(l.total)}</dd>`).join("") : '<dt class="vide">Indiquez le nombre de fenêtres.</dt><dd></dd>';
  if (c.parrainage && c.typeParrainage === "parrain" && c.sousTotal > 0) html += `<dt class="remise">Remise du parrain (-20 %)</dt><dd class="remise">−${euro(c.remise)}</dd>`;
  if (c.parrainage && c.typeParrainage === "filleul") html += '<dt class="remise">Parrainage enregistré</dt><dd class="remise">Remise au parrain</dd>';
  const jour = $("#date").value, h = document.querySelector('input[name="heure"]:checked')?.value;
  html += jour && h ? `<dt>Rendez-vous</dt><dd>${new Date(jour + "T12:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} à ${h.replace(":", " h ")}</dd>` : '<dt class="vide">Choisissez une date et une heure.</dt><dd></dd>';
  $("#recapLignes").innerHTML = html; $("#recapTotal").textContent = euro(c.total);
}

function creneauxPourDate(date) {
  const [annee, mois, jour] = date.split("-").map(Number), weekEnd = [0, 6].includes(new Date(annee, mois - 1, jour).getDay());
  return weekEnd ? ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"] : ["18:00", "19:00"];
}
function joursFeries(annee) {
  const paques = (() => { const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mois = Math.floor((h + l - 7 * m + 114) / 31) - 1, jour = ((h + l - 7 * m + 114) % 31) + 1; return new Date(Date.UTC(annee, mois, jour)); })();
  const iso = (d) => d.toISOString().slice(0, 10), ajouter = (j) => iso(new Date(paques.getTime() + j * 86400000));
  return new Set([`${annee}-01-01`, `${annee}-05-01`, `${annee}-05-08`, `${annee}-07-14`, `${annee}-08-15`, `${annee}-11-01`, `${annee}-11-11`, `${annee}-12-25`, ajouter(1), ajouter(39), ajouter(50)]);
}
function estJourFerie(date) { return joursFeries(Number(date.slice(0, 4))).has(date); }
function aujourdhui() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function dateLocaleISO(annee, mois, jour) { return `${annee}-${String(mois + 1).padStart(2, "0")}-${String(jour).padStart(2, "0")}`; }
let moisAffiche = new Date(); moisAffiche.setDate(1);

function afficherCalendrier() {
  const aujourd = aujourdhui(), annee = moisAffiche.getFullYear(), mois = moisAffiche.getMonth(), debut = new Date(annee, mois, 1), nombre = new Date(annee, mois + 1, 0).getDate(), decalage = (debut.getDay() + 6) % 7, minimum = aujourd.slice(0, 7), courant = `${annee}-${String(mois + 1).padStart(2, "0")}`, titre = moisAffiche.toLocaleDateString("fr-FR", { month: "long", year: "numeric" });
  const joursSemaine = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"]; let jours = Array(decalage).fill('<span class="jour-vide" aria-hidden="true"></span>');
  for (let j = 1; j <= nombre; j++) { const valeur = dateLocaleISO(annee, mois, j), ferie = estJourFerie(valeur), indisponible = valeur < aujourd || ferie, selectionne = valeur === $("#date").value, classe = [selectionne ? "selectionne" : "", indisponible ? "indisponible" : ""].filter(Boolean).join(" "), raison = ferie ? "Jour férié" : "Date indisponible"; jours.push(`<button type="button" class="jour ${classe}" data-date="${valeur}" ${indisponible ? "disabled" : ""} title="${indisponible ? raison : "Choisir cette date"}">${j}</button>`); }
  $("#calendrier").innerHTML = `<div class="calendrier-barre"><button type="button" class="mois-navigation" data-mois="precedent" ${courant <= minimum ? "disabled" : ""}>‹</button><strong>${titre}</strong><button type="button" class="mois-navigation" data-mois="suivant">›</button></div><div class="jours-semaine">${joursSemaine.map((j) => `<span>${j}</span>`).join("")}</div><div class="jours-grille">${jours.join("")}</div><div class="calendrier-legende"><span><i class="pastille disponible"></i> Disponible</span><span><i class="pastille ferme"></i> Férié / passé</span></div>`;
}
function afficherCreneaux() {
  const jour = $("#date").value; if (!jour) { $("#creneaux").innerHTML = '<p class="note">Choisissez d’abord une date.</p>'; return; }
  const pris = charger().filter((r) => r.date === jour).map((r) => r.heure), dateAffichee = new Date(jour + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  const creneaux = creneauxPourDate(jour).map((h) => { const complet = pris.includes(h); return `<label class="${complet ? "complet" : ""}"><input type="radio" name="heure" value="${h}" ${complet ? "disabled" : ""}><span class="heure">${h.replace(":", " h ")}</span><span class="disponibilite">${complet ? "Indisponible" : "Disponible"}</span></label>`; }).join("");
  $("#creneaux").innerHTML = `<div class="creneaux-entete"><span class="creneaux-icone" aria-hidden="true">◷</span><div><strong>Choisissez votre heure</strong><small>${dateAffichee}</small></div></div><div class="creneaux-grille">${creneaux}</div>`;
}
function erreur(id, message) { const el = $(id); el.textContent = message; el.hidden = !message; }
function choisirDate(valeur) { if (estJourFerie(valeur) || valeur < aujourdhui()) return; $("#date").value = valeur; erreur("#errCreneau", ""); afficherCalendrier(); afficherCreneaux(); majRecap(); }
function formaterTelephone(v) { const c = v.replace(/\D/g, "").slice(0, 10); return c.match(/.{1,2}/g)?.join(" ") || ""; }

function envoyer(e) {
  e.preventDefault(); erreur("#errCreneau", ""); erreur("#errForm", "");
  const heure = document.querySelector('input[name="heure"]:checked')?.value, c = calculer();
  if (!$("#date").value || !heure) return erreur("#errCreneau", "Choisissez une date et un créneau horaire.");
  if (estJourFerie($("#date").value)) return erreur("#errCreneau", "Les réservations ne sont pas disponibles les jours fériés.");
  if (!c || !c.nombre) return erreur("#errForm", "Indiquez au moins un vitrage à nettoyer.");
  if (["#adresse", "#cp", "#ville", "#nom", "#tel", "#email"].some((id) => !$(id).value.trim())) return erreur("#errForm", "Complétez vos coordonnées et l’adresse d’intervention.");
  if ($("#parrainage").checked && !$("#typeParrainage").value) return erreur("#errForm", "Choisissez votre situation dans le parrainage.");
  if ($("#parrainage").checked && !$("#nomParrain").value.trim()) return erreur("#errForm", "Indiquez le nom de l’autre personne liée au parrainage.");
  if (!/^\d{5}$/.test($("#cp").value.trim())) return erreur("#errForm", "Le code postal doit contenir 5 chiffres.");
  if (!/^\S+@\S+\.\S+$/.test($("#email").value.trim())) return erreur("#errForm", "Cette adresse e-mail n’est pas valide.");
  const resa = { id: "V" + Date.now().toString(36).toUpperCase(), statut: "a-faire", date: $("#date").value, heure, service: c.service.nom, details: c.lignes, nombre: c.nombre, sousTotal: c.sousTotal, remise: c.remise, parrainage: c.parrainage, typeParrainage: c.typeParrainage, nomParrain: $("#nomParrain").value.trim(), total: c.total, adresse: $("#adresse").value.trim(), cp: $("#cp").value.trim(), ville: $("#ville").value.trim(), infos: $("#infos").value.trim(), nom: $("#nom").value.trim(), tel: $("#tel").value.trim(), email: $("#email").value.trim() };
  const liste = charger(); liste.push(resa); sauver(liste);
  const messageParrainage = resa.typeParrainage === "parrain" ? " après la remise provisoire de 20 % à vérifier" : resa.typeParrainage === "filleul" ? " ; le parrain pourra demander sa remise lors d’une prochaine réservation" : "";
  const conf = $("#confirmation"); conf.hidden = false; conf.innerHTML = `<h3>Réservation confirmée</h3><p>Merci ${esc(resa.nom)}. Votre numéro est <strong>${resa.id}</strong>. Rendez-vous le ${new Date(resa.date + "T12:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })} à ${resa.heure.replace(":", " h ")}. ${resa.nombre} fenêtre(s) seront nettoyée(s) pour un total de <strong>${euro(resa.total)}</strong>${messageParrainage}.</p>`; conf.scrollIntoView({ behavior: "smooth", block: "center" });
  e.target.reset(); moisAffiche = new Date(); moisAffiche.setDate(1); $("#date").min = aujourdhui(); afficherCalendrier(); afficherCreneaux(); majRecap();
}

afficherServices(); $("#date").min = aujourdhui(); afficherCalendrier(); afficherCreneaux(); majRecap();
$("#cartesServices").addEventListener("click", (e) => { const b = e.target.closest("button[data-choix]"); if (!b) return; document.querySelector(`input[name="service"][value="${b.dataset.choix}"]`).checked = true; majRecap(); $("#reserver").scrollIntoView(); });
$("#calendrier").addEventListener("click", (e) => { const nav = e.target.closest("button[data-mois]"); if (nav) { moisAffiche.setMonth(moisAffiche.getMonth() + (nav.dataset.mois === "suivant" ? 1 : -1)); afficherCalendrier(); return; } const jour = e.target.closest("button[data-date]"); if (jour) choisirDate(jour.dataset.date); });
$("#tel").addEventListener("input", (e) => { e.target.value = formaterTelephone(e.target.value); });
$("#formResa").addEventListener("input", majRecap); $("#formResa").addEventListener("change", majRecap); $("#formResa").addEventListener("submit", envoyer);
$("#infoParrainage").addEventListener("click", () => { const aide = $("#aideParrainage"); aide.hidden = !aide.hidden; });
$("#parrainage").addEventListener("change", (e) => { $("#blocParrain").hidden = !e.target.checked; if (!e.target.checked) { $("#typeParrainage").value = ""; $("#nomParrain").value = ""; } majRecap(); });
