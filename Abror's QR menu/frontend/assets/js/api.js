
const API_URL = "";
function token(){ return localStorage.getItem("token"); }
function refreshToken(){ return localStorage.getItem("refreshToken"); }
function user(){ try{return JSON.parse(localStorage.getItem("user") || "null");}catch{return null;} }
function esc(v){ return String(v ?? "").replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c])); }
async function api(path, options={}, retry=true){
  const headers = { ...(options.headers || {}) };
  if(!(options.body instanceof FormData) && options.body !== undefined) headers["Content-Type"] = "application/json";
  if(token() && !path.startsWith("/api/public/")) headers.Authorization = `Bearer ${token()}`;
  const res = await fetch(API_URL + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if(res.status === 401 && retry && refreshToken()){
    const refreshed = await fetch(API_URL + "/api/auth/refresh", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ refreshToken:refreshToken() })}).then(r=>r.json()).catch(()=>null);
    if(refreshed && refreshed.success && refreshed.data){
      localStorage.setItem("token", refreshed.data.token); localStorage.setItem("refreshToken", refreshed.data.refreshToken); localStorage.setItem("user", JSON.stringify(refreshed.data.user)); return api(path, options, false);
    }
  }
  if(res.status===401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/public/')){clearSession();location.replace('/pages/login.html');}
  if(data.must_change_password) location.replace('/pages/login.html');
  if(!res.ok || data.success === false) throw new Error(data.error || data.message || "Xato yuz berdi");
  return data.data;
}
function clearSession(){['token','refreshToken','user','current_restaurant_id','current_restaurant_name'].forEach(k=>localStorage.removeItem(k));}
async function logout(){try{if(token())await api('/api/auth/logout',{method:'POST'});}finally{clearSession();location.href='/pages/login.html';}}
async function protect(){if(!token()||!user()){location.replace('/pages/login.html');return;}try{const current=await api('/api/auth/me');localStorage.setItem('user',JSON.stringify(current));}catch(e){toast(e.message);}}
function toast(msg){ const el=document.createElement("div"); el.className="toast"; el.textContent=msg; document.body.appendChild(el); setTimeout(()=>{el.style.opacity="0";el.style.transform="translateY(10px)";setTimeout(()=>el.remove(),180)},2800); }
function setTheme(isLight){ document.body.classList.toggle("light", isLight); localStorage.setItem("theme", isLight ? "light" : "dark"); document.querySelectorAll(".theme").forEach(b=>b.textContent = isLight ? "☀️ Yorug‘" : "🌙 Tungi"); }
document.addEventListener("DOMContentLoaded",()=>{ setTheme(localStorage.getItem("theme")!=="dark"); document.querySelectorAll(".theme").forEach(b=>b.onclick=()=>setTheme(!document.body.classList.contains("light"))); });
