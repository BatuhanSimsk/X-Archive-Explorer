const DEMO=[
  {id:'1',created_at:'2024-03-21 10:00:00 +03:00',full_text:'A new perspective on UI design. Focus on typography, whitespace, and subtle micro-interactions to elevate the user experience. ✨',screen_name:'design_tips',name:'Design Tips',url:'https://twitter.com/design_tips/status/1',media:[{type:'photo',original:'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=800&q=80'}],favorite_count:1542,retweet_count:340,bookmark_count:521,views_count:85000},
  {id:'2',created_at:'2024-03-20 14:30:00 +03:00',full_text:'Remember: Great architecture is not just about the code you write, but the code you don\'t have to write. Keep it simple.',screen_name:'dev_insights',name:'Dev Insights',url:'https://twitter.com/dev_insights/status/2',media:[],favorite_count:2890,retweet_count:750,bookmark_count:1200,views_count:120000},
  {id:'3',created_at:'2024-03-19 09:15:00 +03:00',full_text:'Exploring the beautiful landscapes of the Pacific Northwest. The misty mornings here are something else. 🌲🏔️',screen_name:'nature_shots',name:'Nature Shots',url:'https://twitter.com/nature_shots/status/3',media:[{type:'photo',original:'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=800&q=80'}],favorite_count:4500,retweet_count:890,bookmark_count:2300,views_count:210000},
  {id:'4',created_at:'2024-03-18 13:00:00 +03:00',full_text:'Just published a new article on optimizing frontend performance. Check out these 5 tips to score 100 on Lighthouse! 🚀',screen_name:'web_perf',name:'Web Perf',url:'https://twitter.com/web_perf/status/4',media:[],favorite_count:890,retweet_count:210,bookmark_count:450,views_count:45000},
  {id:'5',created_at:'2024-03-17 10:30:00 +03:00',full_text:'Coffee and code. The perfect combination for a Sunday morning. ☕💻',screen_name:'coder_life',name:'Coder Life',url:'https://twitter.com/coder_life/status/5',media:[{type:'photo',original:'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80'}],favorite_count:1200,retweet_count:150,bookmark_count:340,views_count:60000},
  {id:'6',created_at:'2024-03-16 08:00:00 +03:00',full_text:'Machine learning is fundamentally changing how we approach problem-solving. The next decade will be wild.',screen_name:'ai_future',name:'AI Future',url:'https://twitter.com/ai_future/status/6',media:[],favorite_count:3400,retweet_count:1100,bookmark_count:1800,views_count:150000},
];

const defaultFilters = () => ({ currentPage: 1, perPage: 48, selMedia: 'all', selSort: 'date-desc', query: '', selUser: '', hideBroken: false });

const store = {
  bookmarks: { data: [], loaded: false, filters: defaultFilters() },
  likes: { data: [], loaded: false, filters: defaultFilters() }
};
let activeTab = 'bookmarks';

// Set initials from default
let { currentPage, perPage, selMedia, selSort, query, selUser, hideBroken } = defaultFilters();
let allTweets = [];

// --- Veri ---
function hasMedia(t){return t.media&&t.media.length>0;}
function isVideo(t){
  if(!hasMedia(t)) return false;
  const type = t.media[0].type;
  return type === 'video' || type === 'animated_gif';
}
function isPhoto(t){
  if(!hasMedia(t)) return false;
  const type = t.media[0].type;
  return type !== 'video' && type !== 'animated_gif';
}

function getImgUrl(t){
  if(!hasMedia(t))return null;
  const m=t.media[0];
  // Add media_url and preview_image_url for better compatibility with GIFs and Videos
  return m.original||m.media_url_https||m.media_url||m.preview_image_url||m.thumbnail||m.url||null;
}

function fmtNum(n){if(!n&&n!==0)return'0';if(n>=1000)return(n/1000).toFixed(1)+'k';return String(n);}
function fmtDate(s){try{const d=new Date(s);if(isNaN(d))return s.slice(0,10);return d.toLocaleDateString('en-US',{day:'2-digit',month:'short',year:'numeric'});}catch{return'—';}}
function esc(s){return(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function highlight(text,q){if(!q)return esc(text);const e=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return esc(text).replace(new RegExp('('+e+')','gi'),'<mark>$1</mark>');}


function isDeleted(t) {
  if(t.hasBrokenMedia) return true;
  const txt = (t.full_text || '').toLowerCase();
  return txt.includes('this tweet is unavailable') || 
         txt.includes('this tweet was deleted') || 
         txt.includes('bu tweet kullanılamıyor') || 
         txt.includes('bu tweet silindi') ||
         txt.includes('tweet yazar tarafından silindi');
}

window.handleMediaError = function(id, el) {
  const t = allTweets.find(x => String(x.id) === String(id));
  if(t && !t.hasBrokenMedia) {
    t.hasBrokenMedia = true;
    if(hideBroken) {
      el.closest('.card').style.display = 'none';
      updateStats();
      const textSpan = document.querySelector('#result-line span');
      if(textSpan) textSpan.textContent = getFiltered().length.toLocaleString('en-US');
    } else {
      el.closest('.card-media').style.display = 'none';
    }
  } else if (!hideBroken) {
    el.closest('.card-media').style.display = 'none';
  }
};

// --- Filtre: her zaman allTweets üzerinde ---
function getFiltered(){
  let data=[...allTweets];
  if(hideBroken) data = data.filter(t => !isDeleted(t));
  if(selUser) data = data.filter(t => t.screen_name === selUser);
  if(selMedia==='photo')data=data.filter(isPhoto);
  if(selMedia==='video')data=data.filter(isVideo);
  if(selMedia==='none')data=data.filter(t=>!hasMedia(t));
  if(query){
    const q=query.toLowerCase();
    data=data.filter(t=>
      (t.full_text||'').toLowerCase().includes(q)||
      (t.name||'').toLowerCase().includes(q)||
      (t.screen_name||'').toLowerCase().includes(q)
    );
  }
  if(selSort==='date-desc')data.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));
  else if(selSort==='date-asc')data.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  else if(selSort==='likes')data.sort((a,b)=>(b.favorite_count||0)-(a.favorite_count||0));
  else if(selSort==='views')data.sort((a,b)=>(b.views_count||0)-(a.views_count||0));
  else if(selSort==='bookmarks')data.sort((a,b)=>(b.bookmark_count||0)-(a.bookmark_count||0));
  return data;
}

// --- Pagination ---
function buildPagination(total, current, pp){
  const totalPages=Math.ceil(total/pp);
  if(totalPages<=1)return'';

  const btns=[];
  const prev=`<button class="pg-btn" id="pg-prev" ${current===1?'disabled':''}>←</button>`;
  const next=`<button class="pg-btn" id="pg-next" ${current===totalPages?'disabled':''}>→</button>`;

  // Hangi sayfa numaralarını göster: ilk, son, current ±2, aralarında ellipsis
  const pages=new Set([1, totalPages]);
  for(let i=Math.max(2,current-2);i<=Math.min(totalPages-1,current+2);i++)pages.add(i);
  const sorted=[...pages].sort((a,b)=>a-b);

  let pageHtml='';
  let prev_p=0;
  for(const p of sorted){
    if(prev_p&&p-prev_p>1)pageHtml+=`<span class="pg-ellipsis">…</span>`;
    pageHtml+=`<button class="pg-btn${p===current?' active':''}" data-page="${p}">${p}</button>`;
    prev_p=p;
  }

  return prev+pageHtml+next+
    `<span style="font-family:var(--font-mono);font-size:10px;color:var(--text3);margin-left:8px;">${current}/${totalPages}</span>`;
}

function attachPaginationEvents(total, pp){
  const totalPages=Math.ceil(total/pp);
  document.querySelectorAll('.pg-btn[data-page]').forEach(b=>{
    b.addEventListener('click',()=>{goToPage(parseInt(b.dataset.page));});
  });
  const prev=document.getElementById('pg-prev');
  const next=document.getElementById('pg-next');
  if(prev)prev.addEventListener('click',()=>{if(currentPage>1)goToPage(currentPage-1);});
  if(next)next.addEventListener('click',()=>{if(currentPage<totalPages)goToPage(currentPage+1);});
}

function goToPage(p){
  currentPage=p;
  renderCurrentPage();
  // Sayfanın üstüne kaydır
  document.getElementById('card-grid').scrollIntoView({behavior:'smooth',block:'start'});
}

// --- Render ---
function renderCurrentPage(){
  const filtered=getFiltered();
  const total=filtered.length;
  const totalPages=Math.max(1,Math.ceil(total/perPage));

  // Sayfa sınırı aşılmışsa (örn. filtre değişti) 1'e çek
  if(currentPage>totalPages)currentPage=1;

  const start=(currentPage-1)*perPage;
  const pageItems=filtered.slice(start, start+perPage);

  // Result line
  const showing_start=total===0?0:start+1;
  const showing_end=Math.min(start+perPage,total);
  let resultHtml = `<span>${total.toLocaleString('en-US')}</span> results — showing: ${showing_start}\u2013${showing_end}`;
  if(selUser) resultHtml += ` <span style="color:var(--gold);margin-left:4px;">@${esc(selUser)}</span>`;
  document.getElementById('result-line').innerHTML = resultHtml;

  // Cards
  const grid=document.getElementById('card-grid');
  if(!pageItems.length){
    grid.innerHTML='<div class="empty">no results found</div>';
    document.getElementById('pagination').innerHTML='';
    return;
  }

  grid.innerHTML=pageItems.map((t, i)=>{
    const imgUrl=getImgUrl(t);
    const m = t.media && t.media[0] ? t.media[0] : null;
    let mType = m ? m.type : 'photo';
    if(mType === 'animated_gif') mType = 'gif';

    const isHot = (t.favorite_count||0) >= 500;
    const rawText=t.full_text||'';
    const isMediaOnly=rawText.match(/^https:\/\/t\.co\/\S+$/)&&imgUrl;
    const displayText=isMediaOnly?'':rawText;
    const urlMatch=displayText.match(/(https?:\/\/[^\s]+)/g);
    const textHtml=highlight(displayText.replace(/(https?:\/\/[^\s]+)/g,''),query);
    const urlHtml=urlMatch?urlMatch.map(u=>`<a class="card-link-url" href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join(''):'';

    const sn = t.screen_name || '';

    return`<div class="card" style="animation-delay:${i*18}ms">
      <div class="card-head">
        ${sn ? `<button class="card-user" data-user="${esc(sn)}">@${esc(sn)}</button>` : '<span></span>'}
        <span class="card-date">${fmtDate(t.created_at)}</span>
      </div>
      ${imgUrl?`<div class="card-media">
        <a class="media-link" href="${esc(imgUrl)}" target="_blank" rel="noopener">
          ${imgUrl.toLowerCase().includes('.mp4')
            ? `<video src="${esc(imgUrl)}" autoplay loop muted playsinline onerror="handleMediaError('${t.id}', this)"></video>`
            : `<img src="${esc(imgUrl)}" alt="" loading="lazy" onerror="handleMediaError('${t.id}', this)">`
          }
        </a>
        <div class="media-type-badge">${mType}</div>
      </div>`:''}
      <div class="card-body">
        <div class="card-text">${textHtml||(!imgUrl?'<span style="color:var(--text3);font-style:italic;font-size:12px;">[ visual content ]</span>':'')}</div>
        ${urlHtml}
      </div>
      <div class="card-footer">
        <div class="metrics">
          <span class="metric${isHot?' hot':''}"><i class="ti ti-heart"></i>${fmtNum(t.favorite_count)}</span>
          <span class="metric"><i class="ti ti-repeat"></i>${fmtNum(t.retweet_count)}</span>
          <span class="metric"><i class="ti ti-eye"></i>${fmtNum(t.views_count)}</span>
          <span class="metric"><i class="ti ti-bookmark"></i>${fmtNum(t.bookmark_count)}</span>
        </div>
        <a class="open-link" href="${esc(t.url||'#')}" target="_blank" rel="noopener">Open on X ↗</a>
      </div>
    </div>`;
  }).join('');

  // Username click → filter
  grid.querySelectorAll('.card-user').forEach(btn => {
    btn.addEventListener('click', () => {
      selUser = btn.dataset.user;
      resetAndRender();
    });
  });

  // Pagination
  document.getElementById('pagination').innerHTML=buildPagination(total, currentPage, perPage);
  attachPaginationEvents(total, perPage);
}

function updateStats(){
  const baseData = hideBroken ? allTweets.filter(t => !isDeleted(t)) : allTweets;
  document.getElementById('s-total').textContent=baseData.length.toLocaleString('en-US');
  document.getElementById('s-photo').textContent=baseData.filter(isPhoto).length.toLocaleString('en-US');
  document.getElementById('s-video').textContent=baseData.filter(isVideo).length.toLocaleString('en-US');
  document.getElementById('s-text').textContent=baseData.filter(t=>!hasMedia(t)).length.toLocaleString('en-US');
}

// Filtre/arama değişince 1. sayfaya dön
function resetAndRender(){
  currentPage=1;
  renderCurrentPage();
}

function loadData(tweets){
  store[activeTab].data = tweets;
  store[activeTab].loaded = true;
  allTweets = tweets;
  currentPage=1;
  document.getElementById('upload-section').style.display='none';
  document.getElementById('main-ui').style.display='block';
  updateStats();
  renderCurrentPage();
}

function switchTab(tabId) {
  if (activeTab === tabId) return;
  
  // Save current filters
  store[activeTab].filters = { currentPage, perPage, selMedia, selSort, query, selUser, hideBroken };

  activeTab = tabId;
  
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
  document.getElementById('tab-' + tabId).classList.add('active');

  if (tabId === 'likes') {
    document.body.classList.add('theme-likes');
  } else {
    document.body.classList.remove('theme-likes');
  }

  // Restore new tab's filters
  const f = store[tabId].filters;
  currentPage = f.currentPage;
  perPage = f.perPage;
  selMedia = f.selMedia;
  selSort = f.selSort;
  query = f.query;
  selUser = f.selUser;
  hideBroken = f.hideBroken;

  // Update UI inputs
  document.getElementById('search-input').value = query;
  document.getElementById('sort-sel').value = selSort;
  document.getElementById('media-sel').value = selMedia;
  document.getElementById('perpage-sel').value = perPage;
  document.getElementById('hide-broken-chk').checked = hideBroken;

  allTweets = store[tabId].data;
  
  if (store[tabId].loaded) {
    document.getElementById('upload-section').style.display='none';
    document.getElementById('main-ui').style.display='block';
    updateStats();
    resetAndRender();
  } else {
    document.getElementById('main-ui').style.display='none';
    document.getElementById('upload-section').style.display='block';
    document.getElementById('card-grid').innerHTML='';
    document.getElementById('pagination').innerHTML='';
    // Reset stats for empty tab
    document.getElementById('s-total').textContent='0';
    document.getElementById('s-photo').textContent='0';
    document.getElementById('s-video').textContent='0';
    document.getElementById('s-text').textContent='0';
  }
}

// --- Event listeners ---
document.getElementById('tab-bookmarks').addEventListener('click', () => switchTab('bookmarks'));
document.getElementById('tab-likes').addEventListener('click', () => switchTab('likes'));

document.getElementById('btn-demo').addEventListener('click',()=>loadData(DEMO));

document.getElementById('file-input').addEventListener('change',e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=ev=>{try{const d=JSON.parse(ev.target.result);loadData(Array.isArray(d)?d:[d]);}catch{alert('Invalid JSON.');}};
  r.readAsText(f);
});

const zone=document.getElementById('upload-zone');
zone.addEventListener('dragover',e=>{e.preventDefault();zone.classList.add('drag-over');});
zone.addEventListener('dragleave',()=>zone.classList.remove('drag-over'));
zone.addEventListener('drop',e=>{
  e.preventDefault();zone.classList.remove('drag-over');
  const f=e.dataTransfer.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=ev=>{try{loadData(JSON.parse(ev.target.result));}catch{alert('Invalid JSON.');}};
  r.readAsText(f);
});

let searchTimer;
document.getElementById('search-input').addEventListener('input',e=>{
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { query=e.target.value.trim(); resetAndRender(); }, 280);
});
document.getElementById('sort-sel').addEventListener('change',e=>{selSort=e.target.value;resetAndRender();});
document.getElementById('media-sel').addEventListener('change',e=>{selMedia=e.target.value;resetAndRender();});
document.getElementById('perpage-sel').addEventListener('change',e=>{perPage=parseInt(e.target.value);resetAndRender();});
document.getElementById('hide-broken-chk').addEventListener('change',e=>{hideBroken=e.target.checked;resetAndRender();updateStats();});

// User filter pill clear
document.addEventListener('click', e => {
  if(e.target.id === 'clear-user-filter') {
    selUser = '';
    resetAndRender();
  }
});

// Re-upload button
document.getElementById('btn-reupload').addEventListener('click', () => {
  store[activeTab].loaded = false;
  store[activeTab].data = [];
  store[activeTab].filters = defaultFilters(); // Reset filters too
  allTweets = [];
  
  // Reset local globals
  const def = defaultFilters();
  currentPage = def.currentPage; perPage = def.perPage; selMedia = def.selMedia; 
  selSort = def.selSort; query = def.query; selUser = def.selUser; hideBroken = def.hideBroken;
  
  // Reset inputs
  document.getElementById('search-input').value = query;
  document.getElementById('sort-sel').value = selSort;
  document.getElementById('media-sel').value = selMedia;
  document.getElementById('perpage-sel').value = perPage;
  document.getElementById('hide-broken-chk').checked = hideBroken;

  document.getElementById('file-input').value = '';
  document.getElementById('main-ui').style.display = 'none';
  document.getElementById('upload-section').style.display = 'block';
  document.getElementById('card-grid').innerHTML = '';
  document.getElementById('pagination').innerHTML = '';
  document.getElementById('s-total').textContent = '0';
  document.getElementById('s-photo').textContent = '0';
  document.getElementById('s-video').textContent = '0';
  document.getElementById('s-text').textContent = '0';
});

// Prevent CSS transitions from firing on initial load
setTimeout(() => {
  document.body.classList.add('theme-ready');
}, 100);
