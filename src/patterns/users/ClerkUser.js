import { UserBase } from "./UserBase.js";
export class ClerkUser extends UserBase {
  canSearch()       { return true; }
  canReserve()      { return true; }
  canCommit()       { return true; }
  canRelease()      { return true; }
  canEditLocation() { return true; }
}