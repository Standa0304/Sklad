
import { SearchByName } from "./SearchByName.js";
import { SearchByCode } from "./SearchByCode.js";
import { SearchByLocation } from "./SearchByLocation.js";

export class SearchContext {
  run(mode, data, query) {
    const m = (mode || "name").toLowerCase();
    const map = { name: new SearchByName(), code: new SearchByCode(), location: new SearchByLocation() };
    const strat = map[m] ?? map.name;
    return strat.search(data, query);
  }
}
