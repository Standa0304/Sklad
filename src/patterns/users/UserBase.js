
export class UserBase {
  constructor({ id, username, fullName, role }) {
    this.id = id;
    this.username = username;
    this.fullName = fullName;
    this.role = role;
  }
  // práva (default = vše zakázáno)
  canSearch()         { return false; }
  canReserve()        { return false; }
  canCommit()         { return false; }
  canRelease()        { return false; }
  canEditQuantity()   { return false; }
  canEditName()       { return false; }
  canEditLocation()   { return false; }
  canCreateItem()     { return false; }
  canDeleteItem()     { return false; }
}
