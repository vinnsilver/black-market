// Edit the sample inventory here. Put product photos in assets/image/products/.
// Set image to a relative path such as "assets/image/products/phone.jpg".
const WHATSAPP_NUMBER = "254794855225";
const CATALOG_SIZE = 50;
const PAGE_SIZE = 48;
let submittedProducts=[];

const baseProducts=[
{id:1,name:"Wireless headphones",category:"Electronics",price:2850,icon:"🎧",image:"assets/image/products/shopping (17).webp"},
{id:2,name:"Smartphone",category:"Electronics",price:18900,icon:"📱",image:""},
{id:3,name:"Laptop",category:"Electronics",price:52000,icon:"💻",image:""},
{id:4,name:"Portable speaker",category:"Electronics",price:3500,icon:"🔊",image:""},
{id:5,name:"Smart watch",category:"Electronics",price:6500,icon:"⌚",image:""},
{id:6,name:"Digital camera",category:"Electronics",price:24500,icon:"📷",image:""},
{id:7,name:"Everyday streetwear",category:"Fashion",price:1900,icon:"🧥",image:""},
{id:8,name:"Everyday sneakers",category:"Fashion",price:4200,icon:"👟",image:""},
{id:9,name:"Casual dress",category:"Fashion",price:2800,icon:"👗",image:""},
{id:10,name:"Leather jacket",category:"Fashion",price:7500,icon:"🧥",image:""},
{id:11,name:"Classic shirt",category:"Fashion",price:1450,icon:"👔",image:""},
{id:12,name:"Minimal desk lamp",category:"Home",price:2400,icon:"💡",image:""},
{id:13,name:"Ceramic home set",category:"Home",price:1650,icon:"🏺",image:""},
{id:14,name:"Coffee maker",category:"Home",price:5800,icon:"☕",image:""},
{id:15,name:"Modern wall clock",category:"Home",price:2100,icon:"🕰️",image:""},
{id:16,name:"Storage shelves",category:"Home",price:6800,icon:"🗄️",image:""},
{id:17,name:"Classic wristwatch",category:"Accessories",price:3200,icon:"⌚",image:""},
{id:18,name:"Premium sunglasses",category:"Accessories",price:1250,icon:"🕶️",image:""},
{id:19,name:"Leather handbag",category:"Accessories",price:4800,icon:"👜",image:""},
{id:20,name:"Gold necklace",category:"Accessories",price:3900,icon:"📿",image:""},
{id:21,name:"Skincare set",category:"Beauty",price:3500,icon:"🧴",image:""},
{id:22,name:"Makeup collection",category:"Beauty",price:4200,icon:"💄",image:""},
{id:23,name:"Perfume",category:"Beauty",price:2900,icon:"🧴",image:""},
{id:24,name:"Gym dumbbells",category:"Sports",price:5600,icon:"🏋️",image:""},
{id:25,name:"Football",category:"Sports",price:1800,icon:"⚽",image:""},
{id:26,name:"Yoga mat",category:"Sports",price:2200,icon:"🧘",image:""},
{id:27,name:"Bicycle",category:"Sports",price:18500,icon:"🚲",image:""},
{id:28,name:"Business guide",category:"Books",price:950,icon:"📘",image:""},
{id:29,name:"Self-development book",category:"Books",price:1200,icon:"📚",image:""},
{id:30,name:"Cookbook",category:"Books",price:1100,icon:"📖",image:""},
{id:31,name:"Motorcycle",category:"Vehicles",price:145000,icon:"🏍️",image:""},
{id:32,name:"Used car",category:"Vehicles",price:850000,icon:"🚗",image:""},
{id:33,name:"Used car",category:"Vehicles",price:850000,icon:"🚗",image:""}];
const catalogMeta=[
["Electronics","📦","Marketplace electronic item"],["Fashion","👕","Marketplace fashion item"],["Home","🏠","Marketplace home item"],["Accessories","🛍️","Marketplace accessory"],["Beauty","✨","Marketplace beauty item"],["Sports","🏅","Marketplace sports item"],["Books","📚","Marketplace book"],["Vehicles","🚙","Marketplace vehicle"]
];
let category="All",cart=[],currentPage=1;
const money=n=>"KSh "+Number(n).toLocaleString("en-KE");
const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
const grid=document.getElementById("products"),search=document.getElementById("search"),sort=document.getElementById("sort");

function getProduct(id){
  const submitted=submittedProducts.find(p=>String(p.id)===String(id));
  if(submitted)return submitted;
  id=Number(id);
  if(id<=baseProducts.length)return baseProducts[id-1];
  const index=id-baseProducts.length-1;
  const meta=catalogMeta[index%catalogMeta.length];
  const variant=Math.floor(index/catalogMeta.length)+1;
  const price=(500+(index*137)%500000);
  return {id,name:`${meta[2]} ${variant}`,category:meta[0],price,icon:meta[1],image:""};
}
function matches(p){return (category=== "All"||p.category===category)&&(`${p.name} ${p.category}`.toLowerCase().includes(search.value.toLowerCase().trim()));}
function render(){
  const query=search.value.toLowerCase().trim();
  const hasFilter=category!=="All"||query;
  const pageStart=(currentPage-1)*PAGE_SIZE;
  const pageEnd=pageStart+PAGE_SIZE;
  let list=hasFilter?submittedProducts.filter(matches):submittedProducts.slice(pageStart,pageEnd);
  if(!hasFilter){
    const firstBaseIndex=Math.max(0,pageStart-submittedProducts.length);
    const lastBaseIndex=Math.max(0,pageEnd-submittedProducts.length);
    for(let index=firstBaseIndex;index<lastBaseIndex&&index<CATALOG_SIZE;index++)list.push(getProduct(index+1));
  }else{
    for(let id=1;id<=CATALOG_SIZE;id++){
      const p=getProduct(id);
      if(!submittedProducts.some(item=>String(item.id)===String(p.id))&&matches(p))list.push(p);
    }
  }
  if(sort.value==="low")list.sort((a,b)=>a.price-b.price);
  if(sort.value==="high")list.sort((a,b)=>b.price-a.price);
  let total=category==="All"?CATALOG_SIZE+submittedProducts.length:list.length;
  if(hasFilter){total=list.length;list=list.slice(pageStart,pageEnd);}
  document.getElementById("count").textContent=`Showing ${list.length} of ${total.toLocaleString("en-KE")} products`;
  document.getElementById("empty").hidden=!!list.length;
  grid.innerHTML=list.map(p=>`<article class="product" data-product="${escapeHtml(p.id)}" tabindex="0" role="group" aria-label="${escapeHtml(p.name)}, ${escapeHtml(p.category)}. Press Enter to view details."><div class="photo">${p.image?`<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="this.remove()">`:""}<span>${p.image?"":escapeHtml(p.icon)}</span></div><div class="info"><span class="category">${escapeHtml(p.category)}</span><h3>${escapeHtml(p.name)}</h3><div class="bottom"><span class="price">${money(p.price)}</span><button class="add" data-add="${escapeHtml(p.id)}">＋ Add</button></div></div></article>`).join("");
  const totalPages=Math.max(1,Math.ceil(total/PAGE_SIZE));
  currentPage=Math.min(currentPage,totalPages);
  document.getElementById("pagination").innerHTML=`<button id="prevPage" ${currentPage===1?"disabled":""}>← Previous</button><span>Page ${currentPage} of ${totalPages.toLocaleString("en-KE")}</span><button id="nextPage" ${currentPage===totalPages?"disabled":""}>Next →</button>`;
}
function updateCart(){const itemCount=cart.reduce((sum,p)=>sum+p.qty,0),cartTotal=cart.reduce((sum,p)=>sum+p.price*p.qty,0);document.getElementById("cartCount").textContent=itemCount;document.getElementById("total").textContent=money(cartTotal);document.getElementById("floatingCartCount").textContent=itemCount;document.getElementById("floatingCartTotal").textContent=money(cartTotal);document.getElementById("floatingCart").hidden=itemCount===0;document.getElementById("cartItems").innerHTML=cart.length?cart.map(p=>`<div class="row"><div class="cart-photo">${p.image?`<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" onerror="this.remove();this.nextElementSibling.hidden=false">`:""}<span ${p.image?"hidden":""}>${escapeHtml(p.icon||"🛍️")}</span></div><div class="cart-product"><b>${escapeHtml(p.name)}</b><small>${money(p.price)} × ${p.qty}</small></div><button class="remove" data-remove="${escapeHtml(p.id)}">Remove</button></div>`).join(""):'<p class="hint">Your cart is empty. Add a product to begin.</p>'}
function addToCart(p){const old=cart.find(x=>String(x.id)===String(p.id));old?old.qty++:cart.push({...p,qty:1});updateCart()}
const productModal=document.getElementById("productModal"),cartModal=document.getElementById("modal");
const overlays={productModal,modal:cartModal};
const navlinks=document.getElementById("navlinks");
function showOverlay(id){Object.entries(overlays).forEach(([name,overlay])=>overlay.hidden=name!==id);document.body.classList.toggle("overlay-open",!!id)}
function syncOpenPanels(state=history.state){showOverlay(state?.blackMarketOverlay||"");navlinks.classList.toggle("open",!!state?.blackMarketMenu&&!state?.blackMarketOverlay)}
function openOverlay(id){if(!overlays[id])return;navlinks.classList.remove("open");showOverlay(id);if(history.state?.blackMarketOverlay!==id)history.pushState({...history.state,blackMarketMenu:false,blackMarketOverlay:id},"",location.href)}
function closeOverlay(){if(!Object.values(overlays).some(overlay=>!overlay.hidden))return;if(history.state?.blackMarketOverlay)history.back();else syncOpenPanels({...history.state,blackMarketOverlay:""})}
function closeTopPanel(){if(Object.values(overlays).some(overlay=>!overlay.hidden)){closeOverlay();return}if(navlinks.classList.contains("open")){if(history.state?.blackMarketMenu)history.back();else navlinks.classList.remove("open")}}
window.addEventListener("popstate",event=>syncOpenPanels(event.state));
function openProduct(p){document.getElementById("detailCategory").textContent=p.category;document.getElementById("detailName").textContent=p.name;document.getElementById("detailPrice").textContent=money(p.price);document.getElementById("detailDescription").textContent=p.description||"Contact the seller for more information about this item.";document.getElementById("detailPhoto").innerHTML=p.image?`<img src="${p.image}" alt="${p.name}">`:`<span>${p.icon||"🛍️"}</span>`;document.getElementById("detailAdd").dataset.add=p.id;document.getElementById("detailOrder").onclick=()=>{if(!WHATSAPP_NUMBER)return alert("Add your WhatsApp number to WHATSAPP_NUMBER at the top of app.js first.");window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hello, I am interested in ${p.name} (${money(p.price)}).`)}`,"_blank")};openOverlay("productModal")}
grid.addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(b){const p=getProduct(b.dataset.add);addToCart(p);b.textContent="✓ Added";setTimeout(()=>b.textContent="＋ Add",800);return}const card=e.target.closest("[data-product]");if(card)openProduct(getProduct(card.dataset.product))});
grid.addEventListener("keydown",e=>{if((e.key==="Enter"||e.key===" ")&&e.target.matches("[data-product]")){e.preventDefault();openProduct(getProduct(e.target.dataset.product))}});
document.getElementById("detailAdd").onclick=e=>{addToCart(getProduct(e.currentTarget.dataset.add));closeOverlay()};
document.getElementById("closeProduct").onclick=closeOverlay;document.getElementById("backFromProduct").onclick=closeOverlay;productModal.addEventListener("click",e=>{if(e.target===productModal)closeOverlay()});
document.getElementById("cartItems").addEventListener("click",e=>{const b=e.target.closest("[data-remove]");if(b){cart=cart.filter(p=>String(p.id)!==String(b.dataset.remove));updateCart()}});
document.querySelectorAll("[data-cat]").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll("[data-cat]").forEach(x=>x.classList.remove("active"));b.classList.add("active");category=b.dataset.cat;currentPage=1;render()}));
search.addEventListener("input",()=>{currentPage=1;render()});sort.addEventListener("change",()=>{currentPage=1;render()});
document.getElementById("pagination").addEventListener("click",e=>{if(e.target.id==="prevPage"&&currentPage>1){currentPage--;render()}if(e.target.id==="nextPage"){currentPage++;render()}});
document.getElementById("cartButton").onclick=()=>openOverlay("modal");document.getElementById("floatingCart").onclick=()=>openOverlay("modal");document.getElementById("close").onclick=closeOverlay;document.getElementById("backFromCart").onclick=closeOverlay;cartModal.addEventListener("click",e=>{if(e.target===cartModal)closeOverlay()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeTopPanel()});
document.getElementById("checkoutForm").addEventListener("submit",event=>{event.preventDefault();if(!cart.length)return alert("Your cart is empty.");if(!WHATSAPP_NUMBER)return alert("Add your WhatsApp number to WHATSAPP_NUMBER at the top of app.js first.");const phone=document.getElementById("orderPhone").value.trim();const location=document.getElementById("orderLocation").value.trim();const lines=cart.map(p=>`${p.name} x ${p.qty} — ${money(p.price*p.qty)}`).join("\n");const total=cart.reduce((s,p)=>s+p.price*p.qty,0);const message=`Hello, I would like to place this order:\n${lines}\nTotal: ${money(total)}\n\nMy phone number: ${phone}\nStreet / delivery location: ${location}`;window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,"_blank","noopener,noreferrer")});
const sellWhatsApp=document.getElementById("sellWhatsApp");
if(sellWhatsApp&&WHATSAPP_NUMBER){const listingMessage="Hello, I would like to list a product on Black Market. I will attach a product photo and include the details below.\n\nName: \nCategory: (Electronics, Fashion, Home, Accessories, Beauty, Sports, Books, or Vehicles)\nPrice: (KSh)\nDescription: ";sellWhatsApp.href=`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(listingMessage)}`;sellWhatsApp.target="_blank";sellWhatsApp.rel="noopener noreferrer";}
document.getElementById("menuButton").onclick=()=>{if(navlinks.classList.contains("open")){closeTopPanel();return}navlinks.classList.add("open");history.pushState({...history.state,blackMarketMenu:true,blackMarketOverlay:""},"",location.href)};
navlinks.addEventListener("click",event=>{if(event.target.closest("a")&&navlinks.classList.contains("open")){navlinks.classList.remove("open");history.replaceState({...history.state,blackMarketMenu:false},"",location.href)}});
document.getElementById("year").textContent=new Date().getFullYear();render();updateCart();
if(!location.hostname.endsWith(".github.io"))fetch("/api/products").then(r=>r.ok?r.json():[]).then(products=>{if(Array.isArray(products))submittedProducts=products.filter(p=>!/^[0-9]+$/.test(String(p.id)));render()}).catch(()=>{});