export const ADMIN_SECTIONS = ["characters", "accounts", "catalogues"] as const;
export type AdminSection = typeof ADMIN_SECTIONS[number];
export type CharacterFilter = "all" | "unassigned" | "quiver";

export function readDashboardParams(params: URLSearchParams) {
  const section = params.get("section");
  const filter = params.get("filter");
  return {
    section: section === "accounts" || section === "catalogues" ? section : "characters",
    filter: filter === "unassigned" || filter === "quiver" ? filter : "all",
    query: params.get("q") ?? "",
    selectedSlug: params.get("character"),
    catalogue: params.get("catalogue") === "inventions" ? "inventions" : "light",
  } as const;
}

export function dashboardPath(params: URLSearchParams): string {
  const query = params.toString();
  return query ? `/dashboard?${query}` : "/dashboard";
}
