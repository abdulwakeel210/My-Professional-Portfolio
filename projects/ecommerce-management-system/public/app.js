const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const money=n=>'Rs. '+Number(n||0).toLocaleString('en-PK');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl=s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)?u.href:''}catch{return ''}};
async function api(url,opts={}){const r=await fetch(url,{headers:{'Content-Type':'application/json'},...opts});const d=await r.json();if(!r.ok)throw Error(d.error||'Something went wrong');return d}
let products=[],cart=[],activeCategory='all',selectedProduct=null,adminSignedIn=false;
const show=id=>$('#'+id).classList.add('show'),hide=id=>$('#'+id).classList.remove('show');
$$('[data-close]').forEach(b=>b.onclick=()=>hide(b.dataset.close));
$$('.overlay').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)o.classList.remove('show')}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.overlay.show').forEach(o=>o.classList.remove('show'))});

async function loadProducts(){
 const q=new URLSearchParams({q:$('#search').value,category:activeCategory,sort:$('#sort').value});
 products=await api('/api/products?'+q);
 $('#products').innerHTML=products.map(p=>{
  const img=safeUrl(p.image),art=img?`<img src="${esc(img)}" alt="${esc(p.name)}" loading="lazy">`:`<span class="art-letter">${esc(p.name.charAt(0).toUpperCase())}</span>`;
  return `<article class="product-card"><button class="product-art" style="width:100%;border:0;cursor:pointer" onclick="openProduct(${p.id})">${art}${p.featured?'<span class="product-tag">FEATURED</span>':''}</button><div class="product-info"><span class="product-category">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p class="product-description">${esc(p.description)}</p><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="text-button" onclick="addToCart(${p.id})" ${p.stock<1?'disabled':''}>${p.stock<1?'OUT OF STOCK':'ADD TO BAG +'}</button></div></div></article>`;
 }).join('');
 $('#empty').hidden=products.length>0;
}
async function loadCategories(){
 const cats=await api('/api/categories');
 $('#categories').innerHTML='<button class="filter active" data-category="all">All products</button>'+cats.map(c=>`<button class="filter" data-category="${esc(c.category)}">${esc(c.category)}</button>`).join('');
 $$('#categories .filter').forEach(b=>b.onclick=()=>{$$('#categories .filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');activeCategory=b.dataset.category;loadProducts()});
}
$('#search').oninput=()=>loadProducts();$('#sort').onchange=()=>loadProducts();
window.openProduct=id=>{
 const p=products.find(x=>x.id===id);if(!p)return;selectedProduct=p;
 const img=safeUrl(p.image);
 $('#productDetail').innerHTML=`<div class="detail-layout"><div class="detail-art">${img?`<img src="${esc(img)}" alt="${esc(p.name)}">`:esc(p.name.charAt(0))}</div><div class="detail-copy"><p class="eyebrow">${esc(p.category)}</p><h2>${esc(p.name)}</h2><p>${esc(p.description)}</p><div class="detail-price">${money(p.price)}</div><p class="small-note">${p.stock} unit(s) currently available</p><div class="qty-control"><button onclick="changeDetailQty(-1)">−</button><b id="detailQty">1</b><button onclick="changeDetailQty(1)">+</button></div><button class="btn btn-dark btn-block" onclick="addDetailToCart()" ${p.stock<1?'disabled':''}>Add to shopping bag →</button></div></div>`;
 show('productModal');
};
let detailQty=1;
window.changeDetailQty=delta=>{if(!selectedProduct)return;detailQty=Math.max(1,Math.min(selectedProduct.stock,detailQty+delta));$('#detailQty').textContent=detailQty};
window.addDetailToCart=()=>{if(!selectedProduct)return;addToCart(selectedProduct.id,detailQty);hide('productModal');detailQty=1};
window.addToCart=(id,qty=1)=>{
 const p=products.find(x=>x.id===id);if(!p)return;
 const existing=cart.find(x=>x.id===id),current=existing?.quantity||0;
 if(current+qty>p.stock){alert(`Only ${p.stock} unit(s) available.`);return}
 if(existing)existing.quantity+=qty;else cart.push({id,quantity:qty});
 updateCartCount();
};
function updateCartCount(){$('#cartCount').textContent=cart.reduce((n,x)=>n+x.quantity,0)}
function cartTotals(){
 const subtotal=cart.reduce((s,x)=>s+(products.find(p=>p.id===x.id)?.price||0)*x.quantity,0),shipping=subtotal===0||subtotal>=5000?0:250;
 return {subtotal,shipping,total:subtotal+shipping};
}
function renderCart(){
 const valid=cart.filter(x=>products.some(p=>p.id===x.id));cart=valid;
 $('#cartItems').innerHTML=cart.map(x=>{const p=products.find(p=>p.id===x.id);return `<div class="cart-row"><div><strong>${esc(p.name)}</strong><small>${money(p.price)} each</small></div><div class="cart-qty"><button onclick="changeCartQty(${p.id},-1)">−</button><b>${x.quantity}</b><button onclick="changeCartQty(${p.id},1)">+</button></div><button class="remove" onclick="removeCart(${p.id})">Remove</button></div>`}).join('')||'<p class="small-note">Your bag is currently empty. Explore the collection to add something.</p>';
 const t=cartTotals();$('#cartTotals').innerHTML=`<div class="total-line"><span>Subtotal</span><b>${money(t.subtotal)}</b></div><div class="total-line"><span>Delivery</span><b>${t.shipping?money(t.shipping):'FREE'}</b></div><div class="total-line grand"><span>Total</span><b>${money(t.total)}</b></div>`;
 $('#checkoutStart').disabled=!cart.length;updateCartCount();
}
window.changeCartQty=(id,d)=>{const x=cart.find(x=>x.id===id),p=products.find(p=>p.id===id);if(!x||!p)return;const next=x.quantity+d;if(next<1)cart=cart.filter(i=>i.id!==id);else if(next<=p.stock)x.quantity=next;else alert(`Only ${p.stock} unit(s) available.`);renderCart()};
window.removeCart=id=>{cart=cart.filter(x=>x.id!==id);renderCart()};
$('#cartOpen').onclick=()=>{renderCart();show('cartModal')};
$('#checkoutStart').onclick=()=>{if(!cart.length)return;hide('cartModal');const t=cartTotals();$('#checkoutSummary').innerHTML=`<div class="total-line"><span>Items subtotal</span><b>${money(t.subtotal)}</b></div><div class="total-line"><span>Delivery</span><b>${t.shipping?money(t.shipping):'FREE'}</b></div><div class="total-line grand"><span>Order total</span><b>${money(t.total)}</b></div>`;show('checkoutModal')};
$('#checkoutForm').onsubmit=async e=>{
 e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
 try{const d=await api('/api/orders',{method:'POST',body:JSON.stringify({...f,items:cart})});cart=[];updateCartCount();hide('checkoutModal');$('#successText').textContent=`Your demo order #${d.orderId} has been recorded. Order total: ${money(d.total)}. No payment was collected.`;show('successModal');e.target.reset();await loadProducts()}
 catch(err){$('#checkoutMessage').textContent=err.message}
};

$('#adminOpen').onclick=()=>{show('adminModal');if(adminSignedIn)loadAdmin()};
$('#loginForm').onsubmit=async e=>{e.preventDefault();try{await api('/api/admin/login',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});adminSignedIn=true;e.target.hidden=true;$('#adminPanel').hidden=false;$('#loginMessage').textContent='';await loadAdmin()}catch(err){$('#loginMessage').textContent=err.message}};
$('#logout').onclick=async()=>{await api('/api/admin/logout',{method:'POST'});adminSignedIn=false;$('#adminPanel').hidden=true;$('#loginForm').hidden=false};
$$('.tab').forEach(b=>b.onclick=()=>{$$('.tab').forEach(x=>x.classList.toggle('active',x===b));$$('.admin-view').forEach(v=>v.classList.toggle('active',v.id===b.dataset.tab));});
async function loadAdmin(){
 const [s,orders,prods,customers]=await Promise.all([api('/api/admin/summary'),api('/api/admin/orders'),api('/api/admin/products'),api('/api/admin/customers')]);
 $('#stats').innerHTML=[['Products',s.products],['Orders',s.orders],['Customers',s.customers],['Revenue',money(s.revenue)],['Pending orders',s.pending],['Low stock',s.lowStock]].map(x=>`<div class="stat"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('');
 $('#recentOrders').innerHTML=s.recent.map(o=>`<div class="order-item"><span>#${o.id} · ${esc(o.customer_name)}<br><small>${esc(o.status)}</small></span><b>${money(o.total)}</b></div>`).join('')||'<p class="admin-empty">No orders yet.</p>';
 $('#bestProducts').innerHTML=s.best.map(p=>`<div class="order-item"><span>${esc(p.product_name)}</span><b>${p.units} sold</b></div>`).join('')||'<p class="admin-empty">No sales data yet.</p>';
 $('#adminProducts').innerHTML=`<table class="admin-table"><thead><tr><th>PRODUCT</th><th>CATEGORY</th><th>PRICE</th><th>STOCK</th><th>ACTIONS</th></tr></thead><tbody>${prods.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${money(p.price)}</td><td>${p.stock}</td><td><button class="action-btn" onclick="editProduct(${p.id})">Edit</button><button class="action-btn danger" onclick="deleteProduct(${p.id})">Delete</button></td></tr>`).join('')}</tbody></table>`;
 $('#adminOrders').innerHTML=`<table class="admin-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>TOTAL</th><th>STATUS</th><th>DETAILS</th></tr></thead><tbody>${orders.map(o=>`<tr><td>#${o.id}<br><small>${esc(o.created_at)}</small></td><td>${esc(o.customer_name)}<br><small>${esc(o.email)}</small></td><td>${money(o.total)}</td><td><select onchange="updateOrderStatus(${o.id},this.value)">${['Pending','Processing','Shipped','Completed','Cancelled'].map(v=>`<option ${v===o.status?'selected':''}>${v}</option>`).join('')}</select></td><td><button class="action-btn" onclick="viewOrder(${o.id})">View</button></td></tr>`).join('')}</tbody></table>`||'<p class="admin-empty">No orders have been placed.</p>';
 $('#adminCustomers').innerHTML=`<table class="admin-table"><thead><tr><th>CUSTOMER</th><th>PHONE</th><th>ORDERS</th><th>TOTAL SPENT</th><th>LAST ORDER</th></tr></thead><tbody>${customers.map(c=>`<tr><td>${esc(c.name)}<br><small>${esc(c.email)}</small></td><td>${esc(c.phone||'—')}</td><td>${c.orders}</td><td>${money(c.spent)}</td><td>${esc(c.last_order)}</td></tr>`).join('')}</tbody></table>`||'<p class="admin-empty">Customer list is empty until an order is placed.</p>';
}
$('#newProduct').onclick=()=>openProductForm();
function openProductForm(p=null){
 $('#productForm').reset();$('#productForm').elements.id.value=p?.id||'';$('#productFormTitle').textContent=p?'Edit product':'Add product';
 if(p){for(const k of ['name','category','price','stock','image','description'])$('#productForm').elements[k].value=p[k]??'';$('#productForm').elements.featured.checked=!!p.featured}
 $('#productFormMessage').textContent='';show('productFormModal');
}
window.editProduct=async id=>{try{const p=await api('/api/products/'+id);openProductForm(p)}catch(e){alert(e.message)}};
window.deleteProduct=async id=>{if(!confirm('Delete this product?'))return;try{await api('/api/admin/products/'+id,{method:'DELETE'});await loadAdmin();await loadProducts()}catch(e){alert(e.message)}};
$('#productForm').onsubmit=async e=>{
 e.preventDefault();const data=Object.fromEntries(new FormData(e.target));data.featured=$('#productForm').elements.featured.checked;const id=data.id;delete data.id;
 try{await api(id?'/api/admin/products/'+id:'/api/admin/products',{method:id?'PUT':'POST',body:JSON.stringify(data)});hide('productFormModal');await loadAdmin();await loadProducts()}catch(err){$('#productFormMessage').textContent=err.message}
};
window.updateOrderStatus=async(id,status)=>{try{await api('/api/admin/orders/'+id,{method:'PATCH',body:JSON.stringify({status})});await loadAdmin()}catch(e){alert(e.message)}};
window.viewOrder=async id=>{try{const o=await api('/api/admin/orders/'+id);$('#orderDetail').innerHTML=`<p class="eyebrow">ORDER #${o.id}</p><h2>Order details</h2><div class="order-detail-grid"><div><b>Customer</b><br>${esc(o.customer_name)}</div><div><b>Email</b><br>${esc(o.email)}</div><div><b>Phone</b><br>${esc(o.phone||'—')}</div><div><b>Status</b><br>${esc(o.status)}</div><div style="grid-column:1/-1"><b>Address</b><br>${esc(o.address)}</div></div><h3>Items</h3>${o.items.map(i=>`<div class="order-item"><span>${esc(i.product_name)} × ${i.quantity}</span><b>${money(i.unit_price*i.quantity)}</b></div>`).join('')}<div class="totals"><div class="total-line"><span>Subtotal</span><b>${money(o.subtotal)}</b></div><div class="total-line"><span>Delivery</span><b>${money(o.shipping)}</b></div><div class="total-line grand"><span>Total</span><b>${money(o.total)}</b></div></div>`;show('orderModal')}catch(e){alert(e.message)}};

(async()=>{try{await loadCategories();await loadProducts()}catch(e){$('#products').textContent='Could not load products. Make sure the Node.js server is running.'}})();
