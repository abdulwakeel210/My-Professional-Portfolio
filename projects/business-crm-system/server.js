const express=require('express'),session=require('express-session'),path=require('path');
const {DatabaseSync}=require('node:sqlite');
const app=express(),db=new DatabaseSync(path.join(__dirname,'crm.db'));
db.exec(`
 PRAGMA foreign_keys=ON;
 CREATE TABLE IF NOT EXISTS leads(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL,email TEXT NOT NULL,phone TEXT DEFAULT '',company TEXT DEFAULT '',source TEXT DEFAULT 'Website',status TEXT DEFAULT 'New',value REAL DEFAULT 0,notes TEXT DEFAULT '',created_at TEXT DEFAULT CURRENT_TIMESTAMP);
 CREATE TABLE IF NOT EXISTS activities(id INTEGER PRIMARY KEY AUTOINCREMENT,lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,kind TEXT NOT NULL,note TEXT NOT NULL,due_date TEXT DEFAULT '',done INTEGER DEFAULT 0,created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
if(db.prepare('SELECT COUNT(*) n FROM leads').get().n===0){
 const add=db.prepare('INSERT INTO leads(name,email,phone,company,source,status,value,notes) VALUES(?,?,?,?,?,?,?,?)');
 [['Ayesha Khan','ayesha@example.com','03001234567','Northstar Studio','Website','Qualified',85000,'Interested in a business website.'],['Hamza Ali','hamza@example.com','03009876543','Urban Living','Referral','Contacted',45000,'Asked for a follow-up proposal.'],['Sara Ahmed','sara@example.com','03111222333','Sapphire Works','Social Media','New',60000,'Looking for digital marketing support.']].forEach(x=>add.run(...x));
}
app.use(express.json());app.use(express.urlencoded({extended:true}));app.use(session({secret:process.env.SESSION_SECRET||'change-this-demo-secret',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax'}}));app.use(express.static(path.join(__dirname,'public')));
const auth=(req,res,next)=>req.session.user?next():res.status(401).json({error:'Please sign in first.'});
app.post('/api/login',(req,res)=>{if(req.body.email==='admin@demo.com'&&req.body.password==='Demo123!'){req.session.user=true;return res.json({ok:true})}res.status(401).json({error:'Incorrect demo login details.'})});
app.post('/api/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/summary',auth,(req,res)=>res.json({
 total:db.prepare('SELECT COUNT(*) n FROM leads').get().n,
 open:db.prepare("SELECT COUNT(*) n FROM leads WHERE status NOT IN ('Won','Lost')").get().n,
 won:db.prepare("SELECT COUNT(*) n FROM leads WHERE status='Won'").get().n,
 pipeline:db.prepare("SELECT COALESCE(SUM(value),0) n FROM leads WHERE status NOT IN ('Won','Lost')").get().n,
 activities:db.prepare('SELECT COUNT(*) n FROM activities WHERE done=0').get().n
}));
app.get('/api/leads',auth,(req,res)=>res.json(db.prepare('SELECT * FROM leads ORDER BY id DESC').all()));
app.post('/api/leads',auth,(req,res)=>{
 const {name,email,phone,company,source,status,value,notes}=req.body;
 if(!name||!email)return res.status(400).json({error:'Name and email are required.'});
 const r=db.prepare('INSERT INTO leads(name,email,phone,company,source,status,value,notes) VALUES(?,?,?,?,?,?,?,?)').run(name,email,phone||'',company||'',source||'Website',status||'New',Math.max(0,Number(value)||0),notes||'');
 res.status(201).json({id:Number(r.lastInsertRowid)});
});
app.patch('/api/leads/:id',(req,res)=>{
 if(!req.session.user)return res.status(401).json({error:'Please sign in first.'});
 const allowed=['New','Contacted','Qualified','Proposal','Won','Lost'];
 if(!allowed.includes(req.body.status))return res.status(400).json({error:'Invalid lead status.'});
 const r=db.prepare('UPDATE leads SET status=? WHERE id=?').run(req.body.status,Number(req.params.id));res.json({updated:r.changes});
});
app.delete('/api/leads/:id',auth,(req,res)=>{const r=db.prepare('DELETE FROM leads WHERE id=?').run(Number(req.params.id));res.json({deleted:r.changes})});
app.get('/api/activities',auth,(req,res)=>res.json(db.prepare('SELECT a.*,l.name lead_name FROM activities a JOIN leads l ON l.id=a.lead_id ORDER BY a.done ASC,a.due_date ASC,a.id DESC').all()));
app.post('/api/activities',auth,(req,res)=>{
 const {lead_id,kind,note,due_date}=req.body;if(!lead_id||!note)return res.status(400).json({error:'Select a lead and enter a note.'});
 const r=db.prepare('INSERT INTO activities(lead_id,kind,note,due_date) VALUES(?,?,?,?)').run(Number(lead_id),kind||'Follow-up',note,due_date||'');
 res.status(201).json({id:Number(r.lastInsertRowid)});
});
app.patch('/api/activities/:id',(req,res)=>{if(!req.session.user)return res.status(401).json({error:'Please sign in first.'});const r=db.prepare('UPDATE activities SET done=? WHERE id=?').run(req.body.done?1:0,Number(req.params.id));res.json({updated:r.changes})});
const PORT=process.env.PORT||3001;app.listen(PORT,()=>console.log(`Business CRM running at http://localhost:${PORT}`));
