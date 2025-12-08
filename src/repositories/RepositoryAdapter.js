
import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";
import { db } from "./db/connection.js";

const isSqlite = (process.env.DB ?? "json").toLowerCase() === "sqlite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const jsonPath = (name) => path.resolve(__dirname, `../../data/${name}.json`);
const readJson = async (name) => { try { return JSON.parse(await fs.readFile(jsonPath(name), "utf8")); } catch { return []; } };
const writeJson = async (name, list) => { await fs.mkdir(path.dirname(jsonPath(name)), { recursive: true }); await fs.writeFile(jsonPath(name), JSON.stringify(list, null, 2), "utf8"); };

class SQLiteProvider {
  async items_getAll() { return db.all("SELECT * FROM items"); }
  async items_getById(id) { return db.get("SELECT * FROM items WHERE id = ?", [id]); }
  async items_create(d) {
    const id = d.id ?? String(Date.now());
    await db.run(
      "INSERT INTO items (id,code,name,description,quantity,reserved,position_id,category_id) VALUES (?,?,?,?,?,?,?,?)",
      [id, d.code ?? null, d.name, d.description ?? null, d.quantity, d.reserved, d.position_id ?? null, d.category_id ?? null]
    );
    return this.items_getById(id);
  }
  async items_update(id, patch) {
    const k = Object.keys(patch);
    if (!k.length) return this.items_getById(id);
    await db.run(`UPDATE items SET ${k.map(x=>`${x}=?`).join(",")} WHERE id=?`, [...k.map(x=>patch[x]), id]);
    return this.items_getById(id);
  }
  async items_delete(id) { await db.run("DELETE FROM items WHERE id=?", [id]); return { success:true }; }
  async items_search(mode, q) {
    const like = `%${String(q).toLowerCase()}%`;
    if (mode === "code") return db.all("SELECT * FROM items WHERE LOWER(code) LIKE ?", [like]);
    if (mode === "location")
      return db.all("SELECT i.* FROM items i LEFT JOIN positions p ON p.id=i.position_id WHERE LOWER(p.section||'-'||p.rack||'-'||p.shelf) LIKE ?", [like]);
    return db.all("SELECT * FROM items WHERE LOWER(name) LIKE ?", [like]);
  }

  async users_findByUsername(u) { return db.get("SELECT * FROM users WHERE LOWER(username)=LOWER(?)", [u]); }

  async positions_getAll({ onlyFree=false }={}) {
    const base = "SELECT id,section,rack,shelf,occupied FROM positions";
    return db.all(onlyFree ? `${base} WHERE occupied=0` : base);
  }
  async positions_create({ id, section, rack, shelf }) {
    const newId = id ?? String(Date.now());
    await db.run("INSERT INTO positions (id,section,rack,shelf,occupied) VALUES (?,?,?,?,0)", [newId, section, rack, shelf]);
    return db.get("SELECT * FROM positions WHERE id=?", [newId]);
  }
  async positions_setOccupied(id, occ) { await db.run("UPDATE positions SET occupied=? WHERE id=?", [occ?1:0, id]); return db.get("SELECT * FROM positions WHERE id=?", [id]); }

  async categories_getAll() { return db.all("SELECT id,name,description FROM categories"); }
  async categories_create({ id, name, description }) {
    const newId = id ?? String(Date.now());
    await db.run("INSERT INTO categories (id,name,description) VALUES (?,?,?)", [newId, name, description ?? null]);
    return db.get("SELECT id,name,description FROM categories WHERE id=?", [newId]);
  }

  async reservations_create({ id, item_id, user_id, quantity }) {
    const newId = id ?? String(Date.now()), now = new Date().toISOString();
    await db.run("INSERT INTO reservations (id,item_id,user_id,quantity,status,created_at) VALUES (?,?,?,?, 'reserved', ?)", [newId, item_id, user_id, quantity, now]);
    return db.get("SELECT * FROM reservations WHERE id=?", [newId]);
  }
  async reservations_getById(id) { return db.get("SELECT * FROM reservations WHERE id=?", [id]); }
  async reservations_list({ item_id, user_id, status }={}) {
    let sql = "SELECT * FROM reservations WHERE 1=1", p=[];
    if (item_id) { sql+=" AND item_id=?"; p.push(item_id); }
    if (user_id) { sql+=" AND user_id=?"; p.push(user_id); }
    if (status)  { sql+=" AND status=?";  p.push(status); }
    return db.all(sql, p);
  }
  async reservations_setStatus(id, s) { await db.run("UPDATE reservations SET status=?,updated_at=? WHERE id=?", [s, new Date().toISOString(), id]); return this.reservations_getById(id); }

  async logs_write({ action, description, user_id, item_code }) {
    const id = String(Date.now()), ts = new Date().toISOString();
    await db.run("INSERT INTO logs (id,action,timestamp,description,user_id,item_code) VALUES (?,?,?,?,?,?)", [id, action, ts, description ?? null, user_id ?? null, item_code ?? null]);
    return db.get("SELECT * FROM logs WHERE id=?", [id]);
  }
  async logs_list({ limit=100 }={}) { return db.all("SELECT * FROM logs ORDER BY timestamp DESC LIMIT ?", [limit]); }
}

class JsonProvider {
  async items_getAll() { return readJson("items"); }
  async items_getById(id) { const l=await readJson("items"); return l.find(i=>i.id===id)??null; }
  async items_create(d) {
    const l=await readJson("items"), id=d.id??String(Date.now());
    const r={ id, code:d.code??null, name:d.name, description:d.description??null, quantity:d.quantity, reserved:d.reserved, position_id:d.position_id??null, category_id:d.category_id??null };
    l.push(r); await writeJson("items", l); return r;
  }
  async items_update(id, patch) { const l=await readJson("items"), ix=l.findIndex(i=>i.id===id); if(ix<0)return null; l[ix]={...l[ix],...patch}; await writeJson("items", l); return l[ix]; }
  async items_delete(id) { const l=await readJson("items"); await writeJson("items", l.filter(i=>i.id!==id)); return {success:true}; }
  async items_search(mode, q) {
    const l=await readJson("items"), pos=await readJson("positions"), map=new Map(pos.map(p=>[p.id, `${p.section}-${p.rack}-${p.shelf}`])), s=String(q).toLowerCase();
    if (mode==="code") return l.filter(i=>String(i.code??"").toLowerCase().includes(s));
    if (mode==="location") return l.filter(i=>String(map.get(i.position_id)??"").toLowerCase().includes(s));
    return l.filter(i=>String(i.name??"").toLowerCase().includes(s));
  }

  async users_findByUsername(u) { const l=await readJson("users"); return l.find(x=>(x.username??"").toLowerCase()===String(u).toLowerCase())??null; }

  async positions_getAll({ onlyFree=false }={}) {
    const l=await readJson("positions"); return onlyFree ? l.filter(p=>!p.occupied) : l;
  }
  async positions_create({ id, section, rack, shelf }) {
    const l=await readJson("positions"), newId=id??String(Date.now()); const r={id:newId,section,rack,shelf,occupied:0};
    l.push(r); await writeJson("positions", l); return r;
  }
  async positions_setOccupied(id, occ) { const l=await readJson("positions"), ix=l.findIndex(p=>p.id===id); if(ix<0)return null; l[ix].occupied=occ?1:0; await writeJson("positions", l); return l[ix]; }

  async categories_getAll() { return readJson("categories"); }
  async categories_create({ id, name, description }) {
    const l=await readJson("categories"), newId=id??String(Date.now()); const r={id:newId,name,description:description??null};
    l.push(r); await writeJson("categories", l); return r;
  }

  async reservations_create({ id, item_id, user_id, quantity }) {
    const l=await readJson("reservations"), newId=id??String(Date.now());
    const r={ id:newId, item_id, user_id, quantity, status:"reserved", created_at:new Date().toISOString(), updated_at:null };
    l.push(r); await writeJson("reservations", l); return r;
  }
  async reservations_getById(id) { const l=await readJson("reservations"); return l.find(r=>r.id===id)??null; }
  async reservations_list({ item_id, user_id, status }={}) {
    let l=await readJson("reservations");
    if (item_id) l=l.filter(r=>r.item_id===item_id);
    if (user_id) l=l.filter(r=>r.user_id===user_id);
    if (status)  l=l.filter(r=>r.status===status);
    return l;
  }
  async reservations_setStatus(id, s) { const l=await readJson("reservations"), ix=l.findIndex(r=>r.id===id); if(ix<0)return null; l[ix].status=s; l[ix].updated_at=new Date().toISOString(); await writeJson("reservations", l); return l[ix]; }

  async logs_write({ action, description, user_id, item_code }) {
    const l=await readJson("logs");
    const r={ id:String(Date.now()), action, timestamp:new Date().toISOString(), description:description??null, user_id:user_id??null, item_code:item_code??null };
    l.push(r); await writeJson("logs", l); return r;
  }
  async logs_list({ limit=100 }={}) {
    const l=await readJson("logs"); return l.slice(0, limit);
  }
}

const provider = isSqlite ? new SQLiteProvider() : new JsonProvider();

export const adapter = {
  items: { getAll:()=>provider.items_getAll(), getById:(id)=>provider.items_getById(id), create:(d)=>provider.items_create(d), update:(id,p)=>provider.items_update(id,p), delete:(id)=>provider.items_delete(id), search:(m,q)=>provider.items_search(m,q) },
  users: { findByUsername:(u)=>provider.users_findByUsername(u) },
  positions: { getAll:(o)=>provider.positions_getAll(o), create:(d)=>provider.positions_create(d), setOccupied:(id,occ)=>provider.positions_setOccupied(id,occ) },
  categories: { getAll:()=>provider.categories_getAll(), create:(d)=>provider.categories_create(d) },
  reservations: { create:(d)=>provider.reservations_create(d), getById:(id)=>provider.reservations_getById(id), list:(f)=>provider.reservations_list(f), setStatus:(id,s)=>provider.reservations_setStatus(id,s) },
  logs: { write:(d)=>provider.logs_write(d), list:(o)=>provider.logs_list(o) },
};
