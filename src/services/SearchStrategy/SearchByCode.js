import { SearchStrategy } from "./SearchStrategy.js";

export class SearchByCode extends SearchStrategy {
  search(data, query) {
    const q = String(query).toLowerCase();
    return (data ?? []).filter(x => (x.code ?? "").toLowerCase().includes(q));
  }
}
