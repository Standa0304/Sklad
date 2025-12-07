import { SearchStrategy } from "./SearchStrategy.js";

export class SearchByLocation extends SearchStrategy {
  search(data, query) {
    const q = String(query).toLowerCase();
    return (data ?? []).filter(x => (x.location ?? "").toLowerCase().includes(q));
  }
}
