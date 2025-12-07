
import { UserBase } from "./UserBase.js";
export class SupplierUser extends UserBase {
  canSearch()       { return true; }
  canEditQuantity() { return true; }   // doplnění/korekce
  canCreateItem()   { return true; }   // příjem nového zboží
  // ne: reserve/commit/release, name/location (nechávám čisté dle zadání)
}
