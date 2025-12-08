import { UserBase } from "./UserBase.js";
export class SupplierUser extends UserBase {
  canSearch()       { return true; }
  canEditQuantity() { return true; }
  canCreateItem()   { return true; }
}