import { SearchStrategy } from "./SearchStrategy.js";

export class SearchByName extends SearchStrategy {
  search(data, query) {
    const q = String(query).toLowerCase();
    return (data ?? []).filter(x => (x.name ?? "").toLowerCase().includes(q));
  }
}
