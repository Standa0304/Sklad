
import { AdminUser }    from "./AdminUser.js";
import { ClerkUser }    from "./ClerkUser.js";
import { SupplierUser } from "./SupplierUser.js";
import { CustomerUser } from "./CustomerUser.js";
import { UserBase }     from "./UserBase.js";

export class UserFactory {
  static create(role, props) {
    const r = String(role || "").toLowerCase();
    if (r === "admin")    return new AdminUser(props);
    if (r === "clerk")    return new ClerkUser(props);
    if (r === "supplier") return new SupplierUser(props);
    if (r === "customer") return new CustomerUser(props);
    return new UserBase(props); // fallback = žádná práva
  }
}
