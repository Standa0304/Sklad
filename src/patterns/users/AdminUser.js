
import { UserBase } from "./UserBase.js";
export class AdminUser extends UserBase {
  canSearch()       { return true; }
  canReserve()      { return true; }
  canCommit()       { return true; }
  canRelease()      { return true; }
  canEditQuantity() { return true; }
  canEditName()     { return true; }
  canEditLocation() { return true; }
  canCreateItem()   { return true; }
  canDeleteItem()   { return true; }
}
