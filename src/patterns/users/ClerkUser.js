
import { UserBase } from "./UserBase.js";
export class ClerkUser extends UserBase {
  canSearch()       { return true; }
  canReserve()      { return true; }
  canCommit()       { return true; }   // potvrdit výdej
  canRelease()      { return true; }   // uvolnit rezervaci
  canEditLocation() { return true; }   // změnit pozici
  // ne: create, editQuantity, delete
}
