import { blankProduct, deleteFile, getDb, getFile, putFile, save } from "../data/store";
import { FREQUENCIES, PPE, type Frequency, type Nature, type Product } from "../data/types";
import { HAZARDS, isCmr, isCorrosive, PICTOGRAMS, pictogramsOf, signalWord } from "../domain/clp";
import { maxYearly, PRIORITY_LABEL, risk, storageIssues } from "../domain/risk";
import { confirmBox, field, h, icon, toast } from "../ui/dom";
import { picto } from "../ui/picto";
import { priorityPill, sdsState } from "../ui/parts";

const GROUPS: [string, string][] = [
  ["physique", "Dangers physiques"],
  ["sante", "Dangers pour la santé"],
  ["environnement", "Dangers pour l'environnement"],
];

export function renderProduct(id: string): HTMLElement {
  const db = getDb();
  const isNew = id === "nouveau";
  const found = db.products.find((p) => p.id === id);
  if (!isNew && !found) return h("div", { class: "page" }, h("h1", null, "Produit introuvable"), h("a", { href: "#/produits", class: "btn btn-ghost" }, "Retour aux produits"));
  const p: Product = structuredClone(found ?? blankProduct(db.places[0]?.id ?? ""));
  document.title = isNew ? "Nouveau produit" : p.name;
  let dirty = false;
  const markDirty = () => {
    dirty = true;
    saveBtn.disabled = false;
    paintLive();
  };

  /* ----- Champs ----- */
  const inp = (key: "name" | "supplier" | "ref" | "use" | "users" | "notes", attrs: Record<string, unknown> = {}) => {
    const el = h("input", { value: p[key], ...attrs });
    el.addEventListener("input", () => ((p[key] = el.value), markDirty()));
    return el;
  };
  const num = (key: "size" | "count" | "yearly", step = "0.1") => {
    const el = h("input", { type: "number", min: 0, step, value: String(p[key]) });
    el.addEventListener("input", () => ((p[key] = Math.max(0, Number(el.value) || 0)), markDirty()));
    return el;
  };
  const date = (key: "sdsDate" | "expiry" | "opened") => {
    const el = h("input", { type: "date", value: p[key] ?? "" });
    el.addEventListener("change", () => ((p[key] = el.value || null), markDirty()));
    return el;
  };
  const unit = h("select", null, h("option", { value: "L", selected: p.unit === "L" }, "litres"), h("option", { value: "kg", selected: p.unit === "kg" }, "kilos"));
  unit.addEventListener("change", () => ((p.unit = unit.value as "L" | "kg"), markDirty()));
  const place = h("select", null, db.places.map((x) => h("option", { value: x.id, selected: x.id === p.placeId }, `${x.room} · ${x.name}`)));
  place.addEventListener("change", () => ((p.placeId = place.value), markDirty()));
  const freq = h("select", null, (Object.keys(FREQUENCIES) as Frequency[]).map((k) => h("option", { value: k, selected: k === p.frequency }, FREQUENCIES[k])));
  freq.addEventListener("change", () => ((p.frequency = freq.value as Frequency), markDirty()));
  const nature = h("select", null, h("option", { value: "acide", selected: p.nature === "acide" }, "Acide"), h("option", { value: "base", selected: p.nature === "base" }, "Base"), h("option", { value: "autre", selected: p.nature === "autre" }, "Je ne sais pas"));
  nature.addEventListener("change", () => ((p.nature = nature.value as Nature), markDirty()));
  const natureField = field("Ce corrosif est-il un acide ou une base ?", nature, "Rubrique 9 de la FDS (pH). Sert à vérifier qu'acides et bases ne sont pas rangés ensemble.");

  /* ----- Mentions de danger ----- */
  const hazardBox = h(
    "div",
    { class: "hz-groups" },
    GROUPS.map(([g, label]) =>
      h(
        "fieldset",
        { class: "hz-group" },
        h("legend", null, label),
        HAZARDS.filter((x) => x.group === g).map((x) => {
          const cb = h("input", { type: "checkbox", checked: p.hazards.includes(x.code) });
          cb.addEventListener("change", () => {
            p.hazards = cb.checked ? [...p.hazards, x.code] : p.hazards.filter((c) => c !== x.code);
            p.hazards.sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
            markDirty();
          });
          return h("label", { class: "hz" }, cb, h("strong", null, x.code), h("span", null, x.text));
        }),
      ),
    ),
  );
  const hzFilter = h("input", { type: "search", placeholder: "Filtrer : H225, inflammable, peau…", "aria-label": "Filtrer les mentions de danger" });
  hzFilter.addEventListener("input", () => {
    const q = hzFilter.value.toLowerCase();
    hazardBox.querySelectorAll<HTMLElement>(".hz").forEach((el) => (el.hidden = !!q && !el.textContent!.toLowerCase().includes(q)));
  });

  /* ----- Équipements ----- */
  const ppeBox = h(
    "div",
    { class: "chips" },
    PPE.map((x) => {
      const cb = h("input", { type: "checkbox", checked: p.ppe.includes(x) });
      cb.addEventListener("change", () => ((p.ppe = cb.checked ? [...p.ppe, x] : p.ppe.filter((y) => y !== x)), markDirty()));
      return h("label", { class: "chip" }, cb, x);
    }),
  );

  /* ----- FDS ----- */
  const sdsFileBox = h("div", { class: "sds-file" });
  function paintFile() {
    const file = h("input", { type: "file", accept: "application/pdf,.pdf", hidden: true });
    file.addEventListener("change", async () => {
      const f = file.files?.[0];
      if (!f) return;
      if (f.size > 15 * 1024 * 1024) return toast("Fichier trop lourd (15 Mo maximum).", "err");
      try {
        await putFile(p.id, f);
        p.sdsFile = f.name;
        if (!p.sdsDate) p.sdsDate = new Date().toISOString().slice(0, 10);
        markDirty();
        paintFile();
        toast("FDS jointe. Pensez à enregistrer la fiche.");
      } catch {
        toast("Impossible d'enregistrer le fichier dans ce navigateur.", "err");
      }
    });
    sdsFileBox.replaceChildren(
      p.sdsFile
        ? h(
            "div",
            { class: "file-line" },
            icon("doc", 18),
            h("span", null, p.sdsFile),
            h(
              "button",
              {
                class: "btn btn-ghost btn-sm",
                type: "button",
                onclick: async () => {
                  const blob = await getFile(p.id).catch(() => null);
                  if (!blob) return toast("Fichier introuvable dans ce navigateur.", "err");
                  window.open(URL.createObjectURL(blob), "_blank", "noopener");
                },
              },
              "Ouvrir",
            ),
            h(
              "button",
              {
                class: "icon-btn",
                type: "button",
                "aria-label": "Retirer le fichier",
                onclick: async () => {
                  await deleteFile(p.id).catch(() => null);
                  p.sdsFile = null;
                  markDirty();
                  paintFile();
                },
              },
              icon("close", 16),
            ),
          )
        : h("p", { class: "muted small" }, "Aucun fichier joint."),
      h("button", { class: "btn btn-ghost btn-sm", type: "button", onclick: () => file.click() }, icon("upload", 15), p.sdsFile ? "Remplacer le PDF" : "Joindre le PDF"),
      file,
    );
  }
  paintFile();

  /* ----- Plan d'action ----- */
  const actionsBox = h("div", { class: "actions-box" });
  function paintActions() {
    actionsBox.replaceChildren(
      ...p.actions.map((a, i) => {
        const done = h("input", { type: "checkbox", checked: a.done, "aria-label": "Fait" });
        done.addEventListener("change", () => ((a.done = done.checked), markDirty()));
        const text = h("input", { value: a.text, placeholder: "Mesure de prévention", "aria-label": "Mesure" });
        text.addEventListener("input", () => ((a.text = text.value), markDirty()));
        const owner = h("input", { value: a.owner, placeholder: "Responsable", "aria-label": "Responsable" });
        owner.addEventListener("input", () => ((a.owner = owner.value), markDirty()));
        const due = h("input", { type: "date", value: a.due, "aria-label": "Échéance" });
        due.addEventListener("change", () => ((a.due = due.value), markDirty()));
        return h("div", { class: `act-row${a.done ? " is-done" : ""}` }, done, text, owner, due, h("button", { class: "icon-btn", type: "button", "aria-label": "Supprimer l'action", onclick: () => (p.actions.splice(i, 1), markDirty(), paintActions()) }, icon("trash", 16)));
      }),
      h(
        "button",
        {
          class: "linklike small",
          type: "button",
          onclick: () => {
            p.actions.push({ text: "", owner: db.company.manager, due: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10), done: false });
            markDirty();
            paintActions();
            actionsBox.querySelectorAll<HTMLInputElement>(".act-row input:not([type])")[p.actions.length - 1]?.focus();
          },
        },
        icon("plus", 14),
        "Ajouter une mesure",
      ),
    );
  }
  paintActions();

  /* ----- Résumé en direct ----- */
  const live = h("div", { class: "live" });
  function paintLive() {
    const max = Math.max(maxYearly(db), p.yearly);
    const r = risk(p, max);
    const sw = signalWord(p.hazards);
    const ps = pictogramsOf(p.hazards);
    const s = sdsState(p);
    natureField.hidden = !isCorrosive(p.hazards);
    const issues = storageIssues({ ...db, products: [...db.products.filter((x) => x.id !== p.id), p] }).filter((i) => i.products.includes(p.id));
    live.replaceChildren(
      h(
        "div",
        { class: "label-preview" },
        h("div", { class: "lp-pictos", html: ps.map((x) => picto(x, 56)).join("") || '<p class="muted small">Aucun pictogramme</p>' }),
        sw ? h("p", { class: `lp-signal signal-${sw === "Danger" ? "danger" : "attention"}` }, sw) : null,
        h("p", { class: "lp-name" }, p.name || "Nom du produit"),
        ps.length ? h("p", { class: "small muted" }, ps.map((x) => PICTOGRAMS[x]).join(", ")) : null,
      ),
      h(
        "dl",
        { class: "dl" },
        h("div", null, h("dt", null, "Priorité"), h("dd", null, priorityPill(r.priority))),
        h("div", null, h("dt", null, "Classe de danger santé"), h("dd", null, `${r.danger} sur 5`)),
        h("div", null, h("dt", null, "Classe d'exposition"), h("dd", null, `${r.exposure} sur 5 (quantité ${r.quantity}, fréquence ${r.frequency})`)),
        h("div", null, h("dt", null, "FDS"), h("dd", null, h("span", { class: `sds sds-${s.cls}` }, s.label))),
      ),
      isCmr(p.hazards) ? h("p", { class: "note note-red" }, icon("warn", 16), "Produit CMR : étudiez sa substitution et tenez la liste des salariés exposés.") : "",
      ...issues.map((i) => h("p", { class: `note ${i.level === "incompatible" ? "note-red" : "note-orange"}` }, icon("warn", 16), `${i.title}. ${i.detail}`)),
      h("p", { class: "muted small" }, PRIORITY_LABEL[r.priority], " : méthode simplifiée de hiérarchisation inspirée de l'INRS (danger × exposition)."),
    );
  }
  paintLive();

  /* ----- Enregistrement ----- */
  const saveBtn = h("button", { class: "btn btn-primary", disabled: !isNew }, isNew ? "Ajouter au registre" : "Enregistrer");
  saveBtn.addEventListener("click", () => {
    if (!p.name.trim()) {
      toast("Donnez un nom au produit.", "err");
      return form.querySelector<HTMLInputElement>("input")?.focus();
    }
    p.actions = p.actions.filter((a) => a.text.trim());
    const i = db.products.findIndex((x) => x.id === p.id);
    if (i >= 0) db.products[i] = p;
    else db.products.push(p);
    save();
    dirty = false;
    toast(isNew ? `${p.name} ajouté au registre.` : `${p.name} enregistré.`);
    if (isNew) location.hash = `#/produits/${p.id}`;
    else saveBtn.disabled = true;
  });
  window.addEventListener(
    "hashchange",
    () => {
      if (dirty) toast("Modifications non enregistrées abandonnées.", "err");
    },
    { once: true },
  );

  const section = (title: string, hint: string | null, ...children: (Node | null)[]) => h("section", { class: "card form-sec" }, h("h2", null, title), hint ? h("p", { class: "muted small sec-hint" }, hint) : null, ...children);

  const form = h(
    "div",
    { class: "form-col" },
    section(
      "Identification",
      null,
      h("div", { class: "form-2" }, field("Nom commercial", inp("name", { maxlength: 120, placeholder: "Comme sur l'étiquette" })), field("Fournisseur", inp("supplier"))),
      h("div", { class: "form-2" }, field("Référence", inp("ref")), field("Usage", inp("use", { placeholder: "À quoi sert-il ?" }))),
      field("Utilisé par", inp("users", { placeholder: "Postes ou personnes" })),
    ),
    section(
      "Dangers",
      "Cochez les mentions H de la rubrique 2 de la FDS ou de l'étiquette. Les pictogrammes et la mention d'avertissement en découlent.",
      hzFilter,
      hazardBox,
      natureField,
    ),
    section(
      "Stock et utilisation",
      null,
      field("Emplacement", place),
      h("div", { class: "form-4" }, field("Contenant", num("size")), field("Unité", unit), field("Nombre en stock", num("count", "1")), field("Consommation / an", num("yearly"))),
      h("div", { class: "form-2" }, field("Fréquence d'utilisation", freq), field("Date limite d'utilisation", date("expiry"))),
    ),
    section("Fiche de données de sécurité", "Le fournisseur doit vous la remettre gratuitement, en français.", field("Date de révision (en tête de la FDS)", date("sdsDate")), sdsFileBox),
    section("Protection", "Équipements prévus à la rubrique 8 de la FDS.", ppeBox),
    section("Plan d'action", "Mesures de prévention à mettre en place : substitution, aspiration, rangement, formation…", actionsBox),
  );

  return h(
    "div",
    { class: "page" },
    h("a", { href: "#/produits", class: "back" }, icon("chevL", 16), "Produits"),
    h(
      "div",
      { class: "page-head" },
      h("div", null, h("h1", null, isNew ? "Nouveau produit" : p.name), !isNew ? h("p", { class: "muted" }, `${p.supplier} · ${p.use}`) : null),
      !isNew
        ? h(
            "div",
            { class: "head-actions" },
            h("button", { class: "btn btn-ghost", onclick: () => import("../pdf/label").then((m) => m.labelPdf(p, db.company.name)) }, icon("download", 16), "Étiquette"),
            h(
              "button",
              {
                class: "btn btn-ghost",
                onclick: async () => {
                  const f = db.products.find((x) => x.id === p.id)!;
                  if (!f.archived && !(await confirmBox("Archiver ce produit ?", "Il sort de l'inventaire et des alertes, mais reste consultable dans les produits archivés.", "Archiver"))) return;
                  f.archived = !f.archived;
                  save();
                  toast(f.archived ? "Produit archivé." : "Produit remis en stock.");
                  location.hash = "#/produits";
                },
              },
              p.archived ? "Remettre en stock" : "Archiver",
            ),
          )
        : null,
    ),
    h("div", { class: "detail-grid" }, form, h("aside", { class: "detail-side" }, h("div", { class: "card sticky" }, live, h("div", { class: "save-bar" }, saveBtn)))),
  );
}
