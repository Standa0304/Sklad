
import { UserBase } from "./UserBase.js";
export class CustomerUser extends UserBase {
  canSearch()   { return true; }
  canReserve()  { return true; }   // rezervovat
  // vše ostatní ne
}
