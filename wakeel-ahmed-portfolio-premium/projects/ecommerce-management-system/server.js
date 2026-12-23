const express = require('express');
const session = require('express-session');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const db = new DatabaseSync(path.join(__dirname, 'store.db'));
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, slug TEXT,
    category TEXT NOT NULL, price REAL NOT NULL CHECK(price>=0), stock INTEGER NOT NULL DEFAULT 0 CHECK(stock>=0),
    description TEXT DEFAULT '', image TEXT DEFAULT '', featured INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT, customer_name TEXT NOT NULL, email TEXT NOT NULL,
    phone TEXT DEFAULT '', address TEXT NOT NULL, subtotal REAL NOT NULL, shipping REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL, status TEXT NOT NULL DEFAULT 'Pending',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER, product_name TEXT NOT NULL, quantity INTEGER NOT NULL, unit_price REAL NOT NULL
  );
`);
const count = db.prepare('SELECT COUNT(*) AS n FROM products').get().n;
if (!count) {
  const add = db.prepare('INSERT INTO products(name,slug,category,price,stock,description,image,featured) VALUES(?,?,?,?,?,?,?,?)');
  [
    ['Everyday Hoodie','everyday-hoodie','Fashion',2799,18,'A soft fleece layer designed for comfortable everyday wear.','',1],
    ['Wireless Earbuds','wireless-earbuds','Gadgets',1899,25,'Compact wireless earbuds with a pocket charging case.','',1],
    ['Classic Backpack','classic-backpack','Accessories',2199,12,'A practical lightweight backpack for work and travel.','',0],
    ['Desk Organizer','desk-organizer','Lifestyle',999,30,'Keep your workspace tidy with a clean minimal organizer.','',0],
    ['Smart Watch','smart-watch','Gadgets',3499,9,'A versatile everyday smartwatch with a modern look.','',1],
    ['Travel Bottle','travel-bottle','Lifestyle',799,40,'Reusable bottle for daily commutes and trips.','',0]
  ].forEach(p => add.run(...p));
}
app.use(express.json({limit:'1mb'}));
app.use(express.urlencoded({extended:true}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'development-only-change-this-secret',
  resave:false, saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:1000*60*60*4}
}));
app.use(express.static(path.join(__dirname,'public')));
const adminOnly=(req,res,next)=>req.session.admin?next():res.status(401).json({error:'Please sign in as admin.'});
const statuses=['Pending','Processing','Shipped','Completed','Cancelled'];
const productFields=p=>({name:String(p.name||'').trim(),category:String(p.category||'').trim(),price:Number(p.price),stock:Number(p.stock),description:String(p.description||'').trim(),image:String(p.image||'').trim(),featured:p.featured?1:0});
function validProduct(p){return p.name&&p.category&&Number.isFinite(p.price)&&p.price>=0&&Number.isInteger(p.stock)&&p.stock>=0}
app.get('/api/products',(req,res)=>{
 const {q='',category='all',sort='featured'}=req.query;
 let sql='SELECT * FROM products WHERE 1=1', args=[];
 if(q){sql+=' AND (name LIKE ? OR description LIKE ?)';args.push(`%${q}%`,`%${q}%`)}
 if(category!=='all'){sql+=' AND category=?';args.push(category)}
 const order={featured:'featured DESC,id DESC',price_asc:'price ASC',price_desc:'price DESC',newest:'id DESC'}[sort]||'featured DESC,id DESC';
 res.json(db.prepare(sql+' ORDER BY '+order).all(...args));
});
app.get('/api/products/:id',(req,res)=>{
 const p=db.prepare('SELECT * FROM products WHERE id=?').get(Number(req.params.id));
 if(!p)return res.status(404).json({error:'Product not found.'});
 res.json(p);
});
app.get('/api/categories',(req,res)=>res.json(db.prepare('SELECT category,COUNT(*) count FROM products GROUP BY category ORDER BY category').all()));
app.post('/api/orders',(req,res)=>{
 const {name,email,phone,address,items}=req.body;
 if(!String(name||'').trim()||!String(email||'').includes('@')||!String(address||'').trim()||!Array.isArray(items)||!items.length)
   return res.status(400).json({error:'Please enter valid contact details and add at least one product.'});
 const checked=[], get=db.prepare('SELECT * FROM products WHERE id=?');
 for(const item of items){
   const p=get.get(Number(item.id)), qty=Number(item.quantity);
   if(!p||!Number.isInteger(qty)||qty<1||qty>20)return res.status(400).json({error:'Invalid product or quantity.'});
   if(p.stock<qty)return res.status(400).json({error:`Only ${p.stock} unit(s) left for ${p.name}.`});
   checked.push({p,qty});
 }
 const subtotal=checked.reduce((s,x)=>s+x.p.price*x.qty,0),shipping=subtotal>=5000?0:250,total=subtotal+shipping;
 db.exec('BEGIN');
 try{
   const order=db.prepare('INSERT INTO orders(customer_name,email,phone,address,subtotal,shipping,total) VALUES(?,?,?,?,?,?,?)').run(name.trim(),email.trim(),String(phone||'').trim(),address.trim(),subtotal,shipping,total);
   const addItem=db.prepare('INSERT INTO order_items(order_id,product_id,product_name,quantity,unit_price) VALUES(?,?,?,?,?)');
   const reduce=db.prepare('UPDATE products SET stock=stock-? WHERE id=?');
   for(const x of checked){addItem.run(order.lastInsertRowid,x.p.id,x.p.name,x.qty,x.p.price);reduce.run(x.qty,x.p.id)}
   db.exec('COMMIT');
   res.status(201).json({message:'Your order has been placed successfully.',orderId:Number(order.lastInsertRowid),subtotal,shipping,total});
 }catch(e){db.exec('ROLLBACK');res.status(500).json({error:'Could not place order. Please try again.'})}
});
app.post('/api/admin/login',(req,res)=>{
 const {email,password}=req.body;
 if(email==='admin@demo.com'&&password==='Demo123!'){req.session.admin=true;return res.json({ok:true})}
 res.status(401).json({error:'Incorrect demo login details.'});
});
app.post('/api/admin/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/admin/summary',adminOnly,(req,res)=>res.json({
 products:db.prepare('SELECT COUNT(*) n FROM products').get().n,
 orders:db.prepare('SELECT COUNT(*) n FROM orders').get().n,
 customers:db.prepare('SELECT COUNT(DISTINCT email) n FROM orders').get().n,
 revenue:db.prepare("SELECT COALESCE(SUM(total),0) n FROM orders WHERE status!='Cancelled'").get().n,
 pending:db.prepare("SELECT COUNT(*) n FROM orders WHERE status='Pending'").get().n,
 lowStock:db.prepare('SELECT COUNT(*) n FROM products WHERE stock<5').get().n,
 recent:db.prepare('SELECT id,customer_name,total,status,created_at FROM orders ORDER BY id DESC LIMIT 6').all(),
 best:db.prepare('SELECT product_name,SUM(quantity) units FROM order_items GROUP BY product_name ORDER BY units DESC LIMIT 5').all()
}));
app.get('/api/admin/orders',adminOnly,(req,res)=>res.json(db.prepare('SELECT * FROM orders ORDER BY id DESC').all()));
app.get('/api/admin/orders/:id',adminOnly,(req,res)=>{
 const order=db.prepare('SELECT * FROM orders WHERE id=?').get(Number(req.params.id));
 if(!order)return res.status(404).json({error:'Order not found.'});
 order.items=db.prepare('SELECT * FROM order_items WHERE order_id=?').all(order.id);res.json(order);
});
app.patch('/api/admin/orders/:id',adminOnly,(req,res)=>{
 if(!statuses.includes(req.body.status))return res.status(400).json({error:'Invalid order status.'});
 const result=db.prepare('UPDATE orders SET status=? WHERE id=?').run(req.body.status,Number(req.params.id));
 res.json({updated:result.changes});
});
app.get('/api/admin/products',adminOnly,(req,res)=>res.json(db.prepare('SELECT * FROM products ORDER BY id DESC').all()));
app.post('/api/admin/products',adminOnly,(req,res)=>{
 const p=productFields(req.body);if(!validProduct(p))return res.status(400).json({error:'Enter a product name, category, valid price and whole-number stock.'});
 const r=db.prepare('INSERT INTO products(name,slug,category,price,stock,description,image,featured) VALUES(?,?,?,?,?,?,?,?)').run(p.name,p.name.toLowerCase().replace(/[^a-z0-9]+/g,'-'),p.category,p.price,p.stock,p.description,p.image,p.featured);
 res.status(201).json({id:Number(r.lastInsertRowid)});
});
app.put('/api/admin/products/:id',adminOnly,(req,res)=>{
 const p=productFields(req.body);if(!validProduct(p))return res.status(400).json({error:'Enter a product name, category, valid price and whole-number stock.'});
 const r=db.prepare('UPDATE products SET name=?,category=?,price=?,stock=?,description=?,image=?,featured=? WHERE id=?').run(p.name,p.category,p.price,p.stock,p.description,p.image,p.featured,Number(req.params.id));
 res.json({updated:r.changes});
});
app.delete('/api/admin/products/:id',adminOnly,(req,res)=>{
 const used=db.prepare('SELECT COUNT(*) n FROM order_items WHERE product_id=?').get(Number(req.params.id)).n;
 if(used)return res.status(409).json({error:'This product appears in order history. Set its stock to zero instead of deleting it.'});
 const r=db.prepare('DELETE FROM products WHERE id=?').run(Number(req.params.id));res.json({deleted:r.changes});
});
app.get('/api/admin/customers',adminOnly,(req,res)=>res.json(db.prepare(`
 SELECT customer_name name,email,phone,COUNT(*) orders,SUM(total) spent,MAX(created_at) last_order
 FROM orders GROUP BY email ORDER BY last_order DESC
`).all()));
const PORT=process.env.PORT||3000;
app.listen(PORT,()=>console.log(`E-Commerce demo running at http://localhost:${PORT}`));
