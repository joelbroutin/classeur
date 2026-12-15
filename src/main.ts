import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { getDb } from "./data/store";
import { alerts } from "./domain/risk";
import { h, icon } from "./ui/dom";
import { renderDashboard } from "./pages/dashboard";
import { renderProducts } from "./pages/products";
import { renderProduct } from "./pages/product";
import { renderStorage } from "./pages/storage";
import { renderRisk } from "./pages/risk";
import { renderReports } from "./pages/reports";
import { renderSettings } from "./pages/settings";

const app = document.getElementById("app")!;

const TABS = [
  { id: "", label: "Tableau de bord", icon: "today" },
  { id: "produits", label: "Produits", icon: "flask" },
  { id: "stockage", label: "Stockage", icon: "layers" },
  { id: "evaluation", label: "Évaluation", icon: "shield" },
  { id: "documents", label: "Documents", icon: "doc" },
  { id: "reglages", label: "Réglages", icon: "settings" },
];

export function route() {
  const [page = "", arg] = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
  const params = new URLSearchParams(location.hash.split("?")[1] ?? "");
  const db = getDb();
  const reds = alerts(db).filter((a) => a.level === "rouge").length;
  let content: HTMLElement;
  const base = page.split("?")[0];
  switch (base) {
    case "produits":
      content = arg ? renderProduct(arg.split("?")[0]) : renderProducts(params);
      break;
    case "stockage":
      content = renderStorage();
      break;
    case "evaluation":
      content = renderRisk();
      break;
    case "documents":
      content = renderReports();
      break;
    case "reglages":
      content = renderSettings();
      break;
    default:
      content = renderDashboard();
  }
  const tabs = h(
    "nav",
    { class: "tabs", "aria-label": "Sections" },
    TABS.map((t) =>
      h(
        "a",
        { href: `#/${t.id}`, class: base === t.id ? "tab on" : "tab", "aria-current": base === t.id ? "page" : undefined },
        icon(t.icon, 18),
        h("span", null, t.label),
        t.id === "" && reds ? h("span", { class: "badge", title: "Alertes rouges" }, String(reds)) : null,
      ),
    ),
  );
  app.replaceChildren(
    h(
      "header",
      { class: "top" },
      h(
        "div",
        { class: "top-in" },
        h("a", { href: "#/", class: "brand" }, h("span", { class: "spine", "aria-hidden": "true" }), h("span", null, h("strong", null, "Classeur"), h("small", null, "Registre des produits chimiques"))),
        h("p", { class: "company" }, h("strong", null, db.company.name), h("span", null, db.company.city)),
      ),
      tabs,
    ),
    h("main", { class: "main", id: "contenu" }, content),
    h(
      "footer",
      { class: "foot" },
      h("p", null, "Démonstration : un garage fictif, des produits et des marques inventés. Les données restent dans votre navigateur."),
      h("p", null, "Conçu par ", h("a", { href: "https://joelbroutin.fr" }, "Joël Broutin")),
    ),
  );
  const t = document.title.split(" · ")[0];
  document.title = `${t} · Classeur`;
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
