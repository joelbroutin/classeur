import { getDb, newId, resetDemo, save, setDb } from "../data/store";
import { STORAGE_KINDS, type Db, type Place, type StorageKind } from "../data/types";
import { confirmBox, download, field, h, icon, toast } from "../ui/dom";
import { route } from "../main";

export function renderSettings(): HTMLElement {
  document.title = "Réglages";
  const db = getDb();
  const c = { ...db.company };

  const inp = (k: keyof typeof c, attrs: Record<string, unknown> = {}) => {
    const el = h("input", { value: String(c[k]), ...attrs });
    el.addEventListener("input", () => ((c as Record<string, unknown>)[k] = attrs.type === "number" ? Number(el.value) : el.value));
    return el;
  };

  const placesBox = h("div", { class: "places-edit" });
  function paintPlaces() {
    placesBox.replaceChildren(
      ...db.places.map((pl) => {
        const used = db.products.filter((p) => p.placeId === pl.id && !p.archived).length;
        const room = h("input", { value: pl.room, "aria-label": "Local" });
        const name = h("input", { value: pl.name, "aria-label": "Emplacement" });
        const kind = h("select", { "aria-label": "Type" }, (Object.keys(STORAGE_KINDS) as StorageKind[]).map((k) => h("option", { value: k, selected: k === pl.kind }, STORAGE_KINDS[k])));
        const locked = h("input", { type: "checkbox", checked: pl.locked });
        const commit = () => {
          pl.room = room.value.trim() || pl.room;
          pl.name = name.value.trim() || pl.name;
          pl.kind = kind.value as StorageKind;
          pl.locked = locked.checked;
          save();
        };
        [room, name].forEach((x) => x.addEventListener("change", commit));
        kind.addEventListener("change", commit);
        locked.addEventListener("change", commit);
        return h(
          "div",
          { class: "pe-row" },
          room,
          name,
          kind,
          h("label", { class: "check" }, locked, "Fermé à clé"),
          h(
            "button",
            {
              class: "icon-btn",
              "aria-label": `Supprimer ${pl.name}`,
              disabled: used > 0,
              title: used ? `${used} produit(s) rangé(s) ici` : undefined,
              onclick: () => {
                db.places = db.places.filter((x) => x !== pl);
                save();
                paintPlaces();
              },
            },
            icon("trash", 16),
          ),
        );
      }),
      h(
        "button",
        {
          class: "linklike small",
          onclick: () => {
            const pl: Place = { id: newId("pl"), room: "Nouveau local", name: "Nouvel emplacement", kind: "etagere", locked: false };
            db.places.push(pl);
            save();
            paintPlaces();
          },
        },
        icon("plus", 14),
        "Ajouter un emplacement",
      ),
    );
  }
  paintPlaces();

  const importInput = h("input", { type: "file", accept: ".json,application/json", hidden: true });
  importInput.addEventListener("change", async () => {
    const f = importInput.files?.[0];
    if (!f) return;
    try {
      const d = JSON.parse(await f.text()) as Db;
      if (d.version !== 1 || !Array.isArray(d.products) || !Array.isArray(d.places) || !d.company) throw new Error();
      if (!(await confirmBox("Remplacer le registre ?", `Le fichier contient ${d.products.length} produits. Le registre actuel sera remplacé.`, "Remplacer", true))) return;
      setDb(d);
      toast("Registre importé.");
      route();
    } catch {
      toast("Ce fichier n'est pas une sauvegarde de Classeur.", "err");
    }
  });

  return h(
    "div",
    { class: "page" },
    h("div", { class: "page-head" }, h("div", null, h("h1", null, "Réglages"))),
    h(
      "section",
      { class: "card form-sec" },
      h("h2", null, "Entreprise"),
      h("div", { class: "form-2" }, field("Raison sociale", inp("name")), field("Activité", inp("activity"))),
      h("div", { class: "form-2" }, field("Adresse", inp("address")), field("Code postal et ville", inp("city"))),
      h("div", { class: "form-2" }, field("Responsable de l'évaluation", inp("manager")), field("Effectif", inp("staff", { type: "number", min: 0 }))),
      h(
        "button",
        {
          class: "btn btn-primary",
          onclick: () => {
            db.company = c;
            save();
            toast("Entreprise enregistrée.");
            route();
          },
        },
        "Enregistrer",
      ),
    ),
    h("section", { class: "card form-sec" }, h("h2", null, "Locaux et emplacements"), h("p", { class: "muted small sec-hint" }, "Un emplacement qui contient des produits ne peut pas être supprimé : déplacez-les d'abord."), placesBox),
    h(
      "section",
      { class: "card form-sec" },
      h("h2", null, "Sauvegarde"),
      h("p", { class: "muted small sec-hint" }, "Les données restent dans ce navigateur. Téléchargez une sauvegarde régulièrement, ou pour passer sur un autre ordinateur (les PDF de FDS ne sont pas inclus)."),
      h(
        "div",
        { class: "head-actions" },
        h("button", { class: "btn btn-ghost", onclick: () => download(`classeur-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(getDb(), null, 2), "application/json") }, icon("download", 16), "Télécharger la sauvegarde"),
        h("button", { class: "btn btn-ghost", onclick: () => importInput.click() }, icon("upload", 16), "Importer une sauvegarde"),
        importInput,
        h(
          "button",
          {
            class: "btn btn-ghost danger-text",
            onclick: async () => {
              if (!(await confirmBox("Revenir à la démonstration ?", "Le registre actuel est effacé et remplacé par le garage fictif.", "Réinitialiser", true))) return;
              resetDemo();
              toast("Démonstration rechargée.");
              location.hash = "#/";
              route();
            },
          },
          "Réinitialiser la démo",
        ),
      ),
    ),
  );
}
