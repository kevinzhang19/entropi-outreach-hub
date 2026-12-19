'use strict';
const KEY='entropi.outreach.hub.v1';
const CH={invite:'TikTok GO invite',dm:'TikTok DM',email:'Email',rednote:'RedNote',whatsapp:'WhatsApp'};
const CHX=Object.assign({search:'Scouted',note:'Note'},CH);
const DEF={creators:{},log:[],stopped:false,
 scout:{agencyId:'',minViews:5000,minPosts:60,minAvg:0,types:['travel','attractions'],days:30,country:'US',needEmail:true,include:'travel, hotel, resort, theme park, disney, universal, national park, beach, things to do',exclude:'studio, agency, promo, gossip, fan page, comedy, quotes',sources:[{name:'TikTok GO Partner Center marketplace',platform:'tiktok-go',url:'https://partner.tiktok-go.us/creator-manage/creator-marketplace?sorting_rule=3',notes:'Unbound creators with TikTok GO. Sort by 30-day POI views.'},{name:'TikTok POI sweep',platform:'tiktok',url:'https://www.tiktok.com/',notes:'Creators posting at your POIs, including ones bound elsewhere.'},{name:'TikTok One (Creator Marketplace)',platform:'tiktok-one',url:'https://ads.tiktok.com/creative/forpartners/creator/explore?region=us_ttp',notes:'Sign in to Ads Manager, search TikTok One, open Explore creators. Search by keyword (e.g. delivery, door dash, travel). Cards show views and engagement; open a profile for the public bio and who manages the creator. No hidden emails.'}],queries:''},
 settings:{contact:'',partnerUrl:'https://partner.tiktok-go.us/creator-manage/creator-list',caps:{invite:30,dm:15,email:15,rednote:15,whatsapp:15},gapMin:8,inviteDays:7,followDays:3},
 templates:{
  email:{subject:'{posts30} TikTok GO posts last month. Nice work',body:'Hey, Kevin from ENTROPI here.\n\nYou posted {posts30} TikTok GO videos last month. That\'s real consistency, and your content stands out.\n\nWe\'re ENTROPI, a TikTok GO agency. We connect creators with hotels and local spots, so your visits turn into paid content.\n\nWe\'ll arrange a free stay for you to start, and if it works out well, you can expect monthly free stays after that. Our collab packages also pay cash rewards and hotel stays as your sales grow.\n\nReply "I WANT IN" and I\'ll send your ENTROPI agency invite.{contact}\n\nBest regards,\nKevin\nENTROPI'},
  dm:{body:'Hi {name}, Kevin from ENTROPI here, a TikTok GO agency. Loved your recent hotel and attraction videos. Your agency invite is waiting in your TikTok inbox.{contact}'},
  invite:{body:'Partner Center agency invite (portal default message). Handle: {handle}'},
  rednote:{body:'Hi {name}, Kevin from ENTROPI. We connect travel creators with hotels and local spots so your visits turn into paid content. Happy to share details.{contact}'},
  whatsapp:{body:'Hi {name}, Kevin from ENTROPI. Following up on TikTok GO. Happy to walk you through how it works.{contact}'}}};
let S=load();if(!S.scout.types)S.scout.types=['travel','attractions'];if(S.scout.minAvg==null)S.scout.minAvg=0;if(!S.scout.sources.some(x=>x.platform==='tiktok-one'))S.scout.sources.push(structuredClone(DEF.scout.sources.find(x=>x.platform==='tiktok-one')));{const t=S.scout.sources.find(x=>x.platform==='tiktok-one'),d=DEF.scout.sources.find(x=>x.platform==='tiktok-one');if(t&&t.url==='https://one.tiktok.com/'){t.url=d.url;t.notes=d.notes;}}
let view='all',sel=null,checked=new Set(),queue=[],lastSend=0;
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s)return merge(structuredClone(DEF),s)}catch(e){}return structuredClone(DEF)}
function merge(a,b){for(const k in b){if(b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])&&a[k]&&typeof a[k]==='object')merge(a[k],b[k]);else a[k]=b[k]}return a}
function save(){localStorage.setItem(KEY,JSON.stringify(S))}
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>new Date().toISOString().slice(0,10);
function touches(h,ch){return S.log.filter(l=>l.handle===h&&(!ch||l.channel===ch))}
function status(c){if(c.flag==='bound')return'bound';if(c.flag==='skip')return'skip';const t=touches(c.handle);if(t.some(l=>l.result==='replied'))return'replied';if(t.some(l=>['sent','delivered'].includes(l.result)))return'contacted';return'new'}
function sentToday(ch){return S.log.filter(l=>l.channel===ch&&l.ts.slice(0,10)===today()&&['sent','delivered'].includes(l.result)).length}
function fill(t,c){const ct=S.settings.contact?'\n\n'+S.settings.contact:'';return t.replace(/\{handle\}/g,c.handle).replace(/\{name\}/g,c.name||c.handle).replace(/\{posts30\}/g,c.posts30||'').replace(/\{contact\}/g,ct?' '+S.settings.contact:'')}
function blocked(c,ch){ // guardrails
 if(S.stopped)return'All sending is stopped (guideline notice). Clear it in Settings.';
 if(c.flag==='skip')return'Marked do-not-contact.';
 if(c.flag==='bound'&&ch==='invite')return'Already bound.';
 if(ch==='email'&&!c.email)return'No email on file.';
 if(sentToday(ch)>=S.settings.caps[ch])return'Daily cap reached for '+CH[ch]+' ('+S.settings.caps[ch]+').';
 if(ch==='invite'){const d=S.settings.inviteDays*864e5,r=touches(c.handle,'invite').filter(l=>['sent','delivered'].includes(l.result)).pop();if(r&&Date.now()-new Date(r.ts)<d)return'Invited within the last '+S.settings.inviteDays+' days.'}
 if(touches(c.handle,ch).some(l=>l.result==='replied'))return'Already replied on this channel.';
 return''}
function setFollow(h,days){const c=S.creators[h];if(!c||c.flag==='bound'||c.flag==='skip')return;c.followUp={due:new Date(Date.now()+(days==null?S.settings.followDays:days)*864e5).toISOString().slice(0,10),note:''}}
function addLog(handle,channel,result,note,text){S.log.push({ts:new Date().toISOString(),handle,channel,result,note:note||'',text:text||''});const c=S.creators[handle];
 if(['sent','delivered'].includes(result))setFollow(handle);else if(result==='replied'&&c)delete c.followUp;save();render()}
function backfillFollow(){let n=0;Object.values(S.creators).forEach(c=>{if(c.followUp||c.flag==='bound'||c.flag==='skip')return;const t=touches(c.handle);if(t.some(l=>l.result==='replied'))return;const last=t.filter(l=>['sent','delivered'].includes(l.result)).map(l=>l.ts).sort().pop();if(!last)return;c.followUp={due:new Date(new Date(last).getTime()+S.settings.followDays*864e5).toISOString().slice(0,10),note:''};n++});save();return n}
function dueList(){const t=today();return Object.values(S.creators).filter(c=>c.followUp&&c.flag!=='skip'&&c.flag!=='bound').sort((a,b)=>a.followUp.due.localeCompare(b.followUp.due)).map(c=>({c,due:c.followUp.due<=t}))}
function followupsHtml(){const L=dueList(),due=L.filter(x=>x.due),later=L.filter(x=>!x.due),row=x=>{const c=x.c,t=touches(c.handle).filter(l=>l.channel!=='search').sort((a,b)=>a.ts.localeCompare(b.ts)),l=t[t.length-1];return `<div class="msg out"><b>@${esc(c.handle)}</b> <span class="pill ${x.due?'warn':''}">${esc(c.followUp.due)}</span> <span class="mut">${l?esc((CHX[l.channel]||l.channel)+' · '+l.result+' · '+l.ts.slice(0,10)):'no touch yet'}${c.followUp.note?' · '+esc(c.followUp.note):''}</span><div class="flex"><button class="btn sec" data-fu-open="${esc(c.handle)}">Open</button><button class="btn sec" data-fu-snz="${esc(c.handle)}">+${S.settings.followDays} days</button><button class="btn sec" data-fu-done="${esc(c.handle)}">Done</button></div></div>`};
 return `<h2>Follow-ups</h2><p class="mut">Creators you contacted who have not replied. A follow-up is set automatically ${S.settings.followDays} days after each send (change it in Settings), and cleared when you log a reply.</p>
 <div class="flex"><button class="btn sec" id="fu_rebuild">Rebuild from history</button><span class="mut">${due.length} due · ${later.length} later</span></div>
 <div class="card"><b>Due now</b>${due.slice(0,150).map(row).join('')||'<p class="mut">Nothing due.</p>'}${due.length>150?'<p class="mut">Showing the 150 oldest of '+due.length+'.</p>':''}</div>
 <div class="card"><b>Later</b>${later.slice(0,60).map(row).join('')||'<p class="mut">none</p>'}</div>`}
// ---------- list ----------
function shown(){const q=$('#q').value.toLowerCase(),st=$('#fstat').value,mn=+$('#fmin').value||0,em=$('#femail').checked;
 return Object.values(S.creators).filter(c=>(!q||(c.handle+' '+(c.name||'')+' '+(c.bio||'')+' '+(c.email||'')).toLowerCase().includes(q))&&(!st||status(c)===st)&&(+c.posts30||0)>=mn&&(!em||c.email)&&(['all','campaign','log','templates','settings','sources','followups','support'].includes(view)||touches(c.handle,view).length||true)).sort((a,b)=>(+b.posts30||0)-(+a.posts30||0))}
function renderList(){const rows=shown();$('#rows').innerHTML=rows.slice(0,400).map(c=>{const s=status(c),cls={new:'',contacted:'warn',replied:'ok',bound:'ok',skip:'bad'}[s];
 return `<div class="row ${sel===c.handle?'sel':''}" data-h="${esc(c.handle)}"><input type="checkbox" class="ck" ${checked.has(c.handle)?'checked':''}><div class="av">${esc(c.handle[0]||'?').toUpperCase()}</div><div class="rm"><div class="rn">@${esc(c.handle)}</div><div class="rs">${esc(c.posts30||'?')} posts/30d${avgViews(c)?' · '+avgViews(c)+' avg views':''} · ${esc(c.email||'no email')}</div></div><span class="pill ${cls}">${s}</span></div>`}).join('')||'<div class="rs" style="padding:20px">No creators yet. Open Settings & data to import your CSVs.</div>';
 $('#caps').textContent='Today\n'+Object.keys(CH).map(k=>CH[k]+': '+sentToday(k)+'/'+S.settings.caps[k]).join('\n')+(S.stopped?'\n⛔ STOPPED':'')}
// ---------- detail ----------
function renderDetail(){const d=$('#detail');
 if(view==='sources')return d.innerHTML=sourcesHtml();
 if(view==='support'){d.innerHTML=supHtml();return supBind()}
 if(view==='followups')return d.innerHTML=followupsHtml();
 if(view==='campaign')return d.innerHTML=campaignHtml();
 if(view==='log')return d.innerHTML=logHtml();
 if(view==='templates')return d.innerHTML=templatesHtml();
 if(view==='settings')return d.innerHTML=settingsHtml();
 const c=S.creators[sel];if(!c)return d.innerHTML='<h2>Pick a creator</h2><p class="mut">Select one from the list to see their thread and send on a channel. Tick several to build a campaign.</p>';
 const ch=['invite','dm','email','rednote','whatsapp'].includes(view)?view:'dm',t=S.templates[ch];
 const text=ch==='email'?fill(t.body,c):fill(t.body,c),subj=ch==='email'?fill(t.subject,c):'',b=blocked(c,ch);
 d.innerHTML=`<h2>@${esc(c.handle)} <span class="pill">${status(c)}</span></h2><div class="mut">${esc(c.name||'')} ${esc(c.email||'')} · ${esc(c.posts30||'?')} posts/30d</div><div class="mut">${esc(c.bio||'')}</div>
 <div class="card"><div class="flex" id="chsel">${Object.keys(CH).map(k=>`<button class="btn ${k===ch?'':'sec'}" data-ch2="${k}">${CH[k]}</button>`).join('')}</div>
 ${b?`<div class="warnbox">${esc(b)}</div>`:''}
 ${ch==='email'?`<p><input id="subj" style="width:100%" value="${esc(subj)}"></p>`:''}
 <textarea id="msg">${esc(text)}</textarea><div class="flex" style="margin-top:8px"><button class="btn" id="open" ${b?'disabled':''}>Open ${CH[ch]} & copy text</button><button class="btn sec" id="mark" ${b?'disabled':''}>Mark sent</button><button class="btn sec" id="failed">Mark failed</button><button class="btn sec" id="replied">Mark replied</button></div>
 <p class="mut" style="font-size:12px">Sending happens in your own logged-in tab. This hub opens the right place and logs what you confirm.</p></div>
 <div class="card"><b>History</b>${histSummary(c)}${touches(c.handle).slice().sort((a,b)=>a.ts.localeCompare(b.ts)).map(l=>`<div class="msg ${l.result==='replied'?'in':'out'}"><div class="mut" style="font-size:11px">${esc(l.ts.slice(0,16).replace('T',' '))} · ${esc(CHX[l.channel]||l.channel)} · ${esc(l.result)}</div>${esc(l.text||l.note)}</div>`).join('')||'<span class="mut"> nothing yet</span>'}</div>
 <div class="card"><b>Log a reply, note or follow-up</b>
 <p class="flex"><input id="hreply" placeholder="What they said (logs a reply on ${esc(CHX[ch])})" style="flex:1"><button class="btn" id="logreply">Log reply</button></p>
 <p class="flex"><input id="hnote" placeholder="Private note about this creator" style="flex:1"><button class="btn sec" id="addnote">Add note</button></p>
 <p class="flex"><label>Follow up on <input type="date" id="fdue" value="${esc(c.followUp?c.followUp.due:'')}"></label><input id="fnote" placeholder="Follow-up note" value="${esc(c.followUp?c.followUp.note:'')}" style="flex:1"><button class="btn sec" id="fsave">Set</button><button class="btn sec" id="fclr">Clear</button></p></div>
 <div class="flex"><button class="btn sec" id="fbound">Flag bound</button><button class="btn sec" id="fskip">Flag do-not-contact</button><button class="btn sec" id="fclear">Clear flag</button></div>`;
 d.querySelectorAll('[data-ch2]').forEach(b=>b.onclick=()=>{view=b.dataset.ch2;setNav();renderDetail()});
 $('#open').onclick=()=>doOpen(c,ch);$('#mark').onclick=()=>{addLog(c.handle,ch,'sent','',$('#msg').value);lastSend=Date.now()};
 $('#failed').onclick=()=>addLog(c.handle,ch,'failed','');$('#replied').onclick=()=>addLog(c.handle,ch,'replied','');
 $('#logreply').onclick=()=>{const v=$('#hreply').value.trim();addLog(c.handle,ch,'replied','',v)};
 $('#addnote').onclick=()=>{const v=$('#hnote').value.trim();if(v)addLog(c.handle,'note','note',v)};
 $('#fsave').onclick=()=>{const v=$('#fdue').value;if(!v)return;c.followUp={due:v,note:$('#fnote').value};save();render()};
 $('#fclr').onclick=()=>{delete c.followUp;save();render()};
 $('#fbound').onclick=()=>{c.flag='bound';save();render()};$('#fskip').onclick=()=>{c.flag='skip';save();render()};$('#fclear').onclick=()=>{delete c.flag;save();render()}}
function histSummary(c){const t=touches(c.handle),f=t.filter(l=>l.channel==='search').map(l=>l.ts).sort()[0]||(c.scouted?c.scouted:''),out=t.filter(l=>l.channel!=='search'&&l.channel!=='note'&&['sent','delivered'].includes(l.result)),rep=t.filter(l=>l.result==='replied').map(l=>l.ts).sort().pop();
 return `<p class="mut">First found: ${esc(f?String(f).slice(0,10):'not recorded')} · Sent: ${out.length} · Replied: ${rep?esc(rep.slice(0,10)):'no'} · Follow-up: ${c.followUp?esc(c.followUp.due):'none'}</p>`}
function doOpen(c,ch){const m=$('#msg')?.value||'';navigator.clipboard?.writeText(m).catch(()=>{});
 const u={email:()=>'https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(c.email)+'&su='+encodeURIComponent($('#subj')?.value||'')+'&body='+encodeURIComponent(m),
  dm:()=>'https://www.tiktok.com/@'+encodeURIComponent(c.handle),invite:()=>S.settings.partnerUrl,
  rednote:()=>'https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(c.handle),
  whatsapp:()=>c.phone?'https://wa.me/'+c.phone.replace(/\D/g,'')+'?text='+encodeURIComponent(m):'https://web.whatsapp.com/'}[ch]();window.open(u,'_blank','noopener')}

function meetsBar(c){const s=S.scout;return (+c.posts30||0)>=s.minPosts&&(!(+s.minAvg>0)||!c.views30||avgViews(c)>=+s.minAvg)&&(!s.needEmail||c.email)&&!kw(c,s.exclude)}
const TYPES={travel:['travel','hotel','resort','vacation','trip','getaway','airbnb','stay','beach'],attractions:['theme park','disney','universal','national park','things to do','attraction','museum','zoo','tour','landmark'],food:['food','foodie','restaurant','eats','dining','chef','cafe','brunch','dessert','bbq','delivery','doordash']};
function incKw(){const s=S.scout;return[...(s.types||[]).flatMap(t=>TYPES[t]||[]),...String(s.include||'').split(',')].map(x=>x.trim()).filter(Boolean).join(', ')}
function avgViews(c){const v=+c.views30||0,p=+c.posts30||0;return p?Math.round(v/p):0}
function kw(c,list){const t=((c.bio||'')+' '+(c.handle||'')+' '+(c.name||'')).toLowerCase();return list.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).some(k=>t.includes(k))}
function sourcesHtml(){const s=S.scout,all=Object.values(S.creators),fresh=all.filter(c=>status(c)==='new'),pass=fresh.filter(meetsBar),trav=pass.filter(c=>kw(c,incKw()));
 return `<h2>Creator search</h2><p class="mut">Tell the hub who to look for and where. The Chrome extension reads these settings when it scouts, and the same rules filter creators you import. Average views per post uses the marketplace's 30-day views divided by posts.</p>
 <div class="card"><b>Scouting bar</b><div class="flex"><label>Min posts <input type="number" id="sc_min" value="${s.minPosts}" style="width:70px"></label><label>Min avg views per post <input type="number" id="sc_avg" value="${s.minAvg||0}" style="width:90px"></label><label>in last days <input type="number" id="sc_days" value="${s.days}" style="width:60px"></label><label>Country <input id="sc_cty" value="${esc(s.country)}" style="width:60px"></label><label><input type="checkbox" id="sc_em" ${s.needEmail?'checked':''}> public email required</label></div>
 <p><b>Post type</b> <span class="mut">(creators whose bio, name or handle match)</span><br>${['travel','attractions','food'].map(t=>`<label style="margin-right:14px"><input type="checkbox" class="sc_type" value="${t}" ${(s.types||[]).includes(t)?'checked':''}> ${t}</label>`).join('')}</p>
 <p><label>Extra keywords (comma separated, optional)<input id="sc_inc" style="width:100%" value="${esc(s.include)}"></label></p>
 <p><label>Exclude keywords<input id="sc_exc" style="width:100%" value="${esc(s.exclude)}"></label></p><button class="btn" id="sc_save">Save</button></div>
 <div class="card"><b>Preview on your imported creators</b><p class="mut">${all.length} imported · ${fresh.length} not yet contacted · <b>${pass.length}</b> pass the bar · <b>${trav.length}</b> also match include keywords</p>
 <div class="flex"><button class="btn sec" id="sc_apply">Select the ${trav.length} matches</button></div></div>
 <div class="card"><b>Sources</b><p class="mut">Pages the scout reads: marketplaces, hashtag or place searches, lists, other platforms.</p>
 ${s.sources.map((x,i)=>`<div class="msg out"><b>${esc(x.name)}</b> <span class="pill">${esc(x.platform)}</span><br><a href="${esc(x.url)}" target="_blank" rel="noopener" class="mut">${esc(x.url)}</a><div class="mut">${esc(x.notes)}</div><button class="btn sec" data-rmsrc="${i}">Remove</button></div>`).join('')||'<span class="mut">none yet</span>'}
 <p class="flex"><input id="ns_name" placeholder="Name" style="width:150px"><input id="ns_plat" placeholder="Platform (rednote, tiktok…)" style="width:170px"><input id="ns_url" placeholder="https://…" style="flex:1"></p><p><input id="ns_notes" placeholder="What to look for here" style="width:100%"></p><button class="btn" id="ns_add">Add source</button></div>
 <div class="card"><b>Extra search terms and notes</b><p class="mut">Keywords, hashtags, places, or a pasted list of handles to check. Stored locally; the extension will read it.</p><textarea id="sc_q" placeholder="e.g. #nyctravel, #hotelreview, Disney World, Orlando">${esc(s.queries)}</textarea><button class="btn sec" id="sc_qsave">Save notes</button></div>
 <div class="card"><b>Run scout</b><p class="mut" id="ext_state">Checking for the Chrome extension…</p>
 <p class="flex"><label>Partner Center agency ID <input id="sc_agency" value="${esc(s.agencyId||'')}" placeholder="your agency ID" style="width:170px"></label><label>Min POI views <input type="number" id="sc_views" value="${s.minViews||0}" style="width:90px"></label></p>
 <p class="mut">Before running: open the <b>Creator marketplace</b> page in Partner Center and any <b>tiktok.com</b> tab, both logged in. The scout only reads; it sends nothing.</p>
 <div class="flex"><button class="btn" id="sc_run" disabled>Run scout</button><button class="btn sec" id="sc_stop" disabled>Stop</button></div>
 <div id="sc_prog" class="mut" style="margin-top:8px"></div></</div>`}
// ---------- campaign ----------
function campaignHtml(){const ch=S.camCh||'email',ids=[...checked];
 const ok=ids.map(h=>S.creators[h]).filter(Boolean),elig=ok.filter(c=>!blocked(c,ch));
 const gap=Math.max(0,S.settings.gapMin*60-(Date.now()-lastSend)/1e3);
 return `<h2>Campaign queue</h2><p class="mut">Tick creators in the list, pick a channel, then step through one at a time. Each send is confirmed by you, throttled to the daily cap with a ${S.settings.gapMin}-minute gap.</p>
 <div class="card flex"><select id="camch">${Object.keys(CH).map(k=>`<option value="${k}" ${k===ch?'selected':''}>${CH[k]}</option>`).join('')}</select><b>${ids.length}</b> selected · <b>${elig.length}</b> eligible · ${sentToday(ch)}/${S.settings.caps[ch]} sent today</div>
 ${ok.length-elig.length?`<div class="warnbox">${ok.length-elig.length} skipped by guardrails:<br>${ok.filter(c=>blocked(c,ch)).slice(0,8).map(c=>'@'+esc(c.handle)+': '+esc(blocked(c,ch))).join('<br>')}</div>`:''}
 ${elig[0]?(()=>{const c=elig[0],tt=S.templates[ch];return `<div class="card"><b>Next: @${esc(c.handle)}</b> (${elig.length} left)${ch==='email'?`<p><input id="csubj" style="width:100%" value="${esc(fill(tt.subject,c))}"></p>`:''}<textarea id="cmsg">${esc(fill(tt.body,c))}</textarea><div class="flex" style="margin-top:8px"><button class="btn" id="cnext" ${gap>0?'disabled':''}>${gap>0?'Wait '+Math.ceil(gap/60)+' min':'Open & copy'}</button><button class="btn sec" id="cmark">Mark sent, next</button><button class="btn sec" id="cskip">Skip</button></div></div>`})():'<div class="card mut">Nothing eligible. Select creators in the list.</div>'}
 <button class="btn bad" id="stopall">⛔ Guideline notice hit: stop all sending</button>`}
// ---------- log / templates / settings ----------
function logHtml(){const rows=[...S.log].reverse().slice(0,500);return `<h2>Touch log</h2><div class="flex"><button class="btn sec" id="explog">Export CSV</button><span class="mut">${S.log.length} touches</span></div><div class="card"><table><tr><th>When</th><th>Creator</th><th>Channel</th><th>Result</th><th>Note</th></tr>${rows.map(l=>`<tr><td>${esc(l.ts.slice(0,16).replace('T',' '))}</td><td>@${esc(l.handle)}</td><td>${esc(CHX[l.channel]||l.channel)}</td><td>${esc(l.result)}</td><td>${esc(l.note)}</td></tr>`).join('')}</table></div>`}
function templatesHtml(){return `<h2>Templates</h2><p class="mut">Variables: {handle} {name} {posts30} {contact}. Vary DM wording: near-identical DMs get flagged.</p>`+Object.keys(CH).map(k=>`<div class="card"><b>${CH[k]}</b>${k==='email'?`<p><input data-t="${k}.subject" style="width:100%" value="${esc(S.templates[k].subject)}"></p>`:''}<textarea data-t="${k}.body">${esc(S.templates[k].body)}</textarea></div>`).join('')}
function settingsHtml(){const s=S.settings;return `<h2>Settings & data</h2>
 <div class="card"><b>Import creators CSV</b><p class="mut">Columns: handle, email, posts_30d (or go_posts_30d), bio, name, phone. Extra columns are ignored.</p><input type="file" id="impc" accept=".csv"></div>
 <div class="card"><b>Import outreach log CSV</b><p class="mut">Your existing outreach-log.csv (date,handle,...,outreach_method,...,result,note).</p><input type="file" id="impl" accept=".csv"></div>
 <div class="card"><b>Contact line (added to messages)</b><p><input id="scontact" style="width:100%" value="${esc(s.contact)}" placeholder="e.g. Happy to chat on WhatsApp at +1 ..."></p><p class="mut">Stored only in this browser, never in the repo.</p>
 <b>Daily caps</b><div class="flex">${Object.keys(CH).map(k=>`<label>${CH[k]} <input type="number" class="cap" data-k="${k}" value="${s.caps[k]}" style="width:60px"></label>`).join('')}</div>
 <p><label>Minutes between sends <input type="number" id="sgap" value="${s.gapMin}" style="width:60px"></label> <label>Days between invites <input type="number" id="sinv" value="${s.inviteDays}" style="width:60px"></label> <label>Follow up after (days) <input type="number" id="sfol" value="${s.followDays}" style="width:60px"></label></p>
 <p><label>Partner Center URL <input id="spu" style="width:100%" value="${esc(s.partnerUrl)}"></label></p><button class="btn" id="ssave">Save</button></div>
 <div class="card"><b>Sending is ${S.stopped?'STOPPED':'enabled'}</b> <button class="btn sec" id="stoggle">${S.stopped?'Re-enable':'Stop all'}</button></div>
 <div class="card"><b>Data</b><p class="mut">Everything lives in this browser's storage (about ${Math.round(JSON.stringify(S).length/1024)} KB used of roughly 5,000 KB). Creator history never goes to GitHub. Export a backup regularly, and before clearing browser data.</p><div class="flex"><button class="btn sec" id="expall">Export backup JSON</button><button class="btn sec" id="impall">Import backup JSON</button><input type="file" id="impallf" accept=".json" hidden><button class="btn bad" id="wipe">Erase all</button></div></div>`}
function csv(t){const rows=[];let r=[],f='',q=false;for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=ch}else if(ch=='"')q=true;else if(ch==','){r.push(f);f=''}else if(ch=='\n'||ch=='\r'){if(ch=='\r'&&t[i+1]=='\n')i++;r.push(f);f='';if(r.length>1||r[0]!=='')rows.push(r);r=[]}else f+=ch}if(f||r.length){r.push(f);rows.push(r)}
 const h=rows.shift().map(x=>x.trim().toLowerCase());return rows.map(r=>Object.fromEntries(h.map((k,i)=>[k,(r[i]||'').trim()])))}
function download(name,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text]));a.download=name;a.click()}
function toCsv(rows,cols){return [cols.join(',')].concat(rows.map(r=>cols.map(c=>'"'+String(r[c]??'').replace(/"/g,'""')+'"').join(','))).join('\n')}
const M={agency_invite:'invite',tiktok_dm:'dm',email:'email',rednote:'rednote',whatsapp:'whatsapp'};
function bindExtra(){const d=$('#detail');
 d.querySelector('#camch')&&(d.querySelector('#camch').onchange=e=>{S.camCh=e.target.value;save();renderDetail()});
 const cm=$('#cmsg');if(cm){const ch=S.camCh||'email',c=[...checked].map(h=>S.creators[h]).find(c=>c&&!blocked(c,ch));
  $('#cnext')&&($('#cnext').onclick=()=>{const keep=$('#msg');window.__m=cm.value;navigator.clipboard?.writeText(cm.value).catch(()=>{});const cs=$('#csubj')?.value||'';const u=ch==='email'?'https://mail.google.com/mail/?view=cm&fs=1&to='+encodeURIComponent(c.email)+'&su='+encodeURIComponent(cs)+'&body='+encodeURIComponent(cm.value):ch==='dm'?'https://www.tiktok.com/@'+c.handle:ch==='invite'?S.settings.partnerUrl:ch==='rednote'?'https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(c.handle):'https://web.whatsapp.com/';window.open(u,'_blank','noopener')});
  $('#cmark').onclick=()=>{addLog(c.handle,ch,'sent','campaign',cm.value);lastSend=Date.now();checked.delete(c.handle);render()};
  $('#cskip').onclick=()=>{checked.delete(c.handle);render()}}
 $('#sc_run')&&(()=>{const run=$('#sc_run'),st=$('#sc_stop');const sync=()=>{$('#ext_state').textContent=EXT.ready?'Extension connected (v'+EXT.version+').':'Extension not detected. Install it from the extension folder (see README), then reload this page.';run.disabled=!EXT.ready||EXT.busy;st.disabled=!EXT.busy};EXT.sync=sync;sync();
  run.onclick=()=>{const s=S.scout;s.agencyId=($('#sc_agency').value||'').trim();s.minViews=+$('#sc_views').value||0;save();EXT.busy=true;sync();$('#sc_prog').textContent='Starting…';
   window.postMessage({src:'entropi-hub',type:'scout:start',cfg:{agencyId:s.agencyId,country:s.country,minPosts:s.minPosts,minAvg:s.minAvg||0,days:s.days,minViews:s.minViews,maxPages:60,include:incKw(),exclude:s.exclude,needEmail:s.needEmail,known:Object.keys(S.creators).concat(S.log.map(l=>l.handle))}},window.location.origin)};
  st.onclick=()=>window.postMessage({src:'entropi-hub',type:'scout:stop'},window.location.origin)})();
 $('#sc_save')&&($('#sc_save').onclick=()=>{const s=S.scout;s.minPosts=+$('#sc_min').value;s.minAvg=+$('#sc_avg').value||0;s.types=[...document.querySelectorAll('.sc_type:checked')].map(x=>x.value);s.days=+$('#sc_days').value;s.country=$('#sc_cty').value;s.needEmail=$('#sc_em').checked;s.include=$('#sc_inc').value;s.exclude=$('#sc_exc').value;save();renderDetail();bindExtra()});
 $('#sc_qsave')&&($('#sc_qsave').onclick=()=>{S.scout.queries=$('#sc_q').value;save()});
 $('#sc_apply')&&($('#sc_apply').onclick=()=>{checked.clear();Object.values(S.creators).filter(c=>status(c)==='new'&&meetsBar(c)&&kw(c,incKw())).forEach(c=>checked.add(c.handle));view='campaign';setNav();render()});
 $('#ns_add')&&($('#ns_add').onclick=()=>{const n=$('#ns_name').value.trim(),u=$('#ns_url').value.trim();if(!n||!/^https?:\/\//.test(u))return alert('Give a name and an http(s) URL');S.scout.sources.push({name:n,platform:$('#ns_plat').value.trim()||'other',url:u,notes:$('#ns_notes').value});save();renderDetail();bindExtra()});
 d.querySelectorAll('[data-rmsrc]').forEach(b=>b.onclick=()=>{S.scout.sources.splice(+b.dataset.rmsrc,1);save();renderDetail();bindExtra()});
 $('#fu_rebuild')&&($('#fu_rebuild').onclick=()=>{alert('Set '+backfillFollow()+' follow-ups from your history');render()});
 d.querySelectorAll('[data-fu-open]').forEach(b=>b.onclick=()=>{sel=b.dataset.fuOpen;view='dm';setNav();render()});
 d.querySelectorAll('[data-fu-snz]').forEach(b=>b.onclick=()=>{setFollow(b.dataset.fuSnz);save();render()});
 d.querySelectorAll('[data-fu-done]').forEach(b=>b.onclick=()=>{delete S.creators[b.dataset.fuDone].followUp;save();render()});
 $('#stopall')&&($('#stopall').onclick=()=>{S.stopped=true;save();render()});
 $('#explog')&&($('#explog').onclick=()=>download('outreach-log-'+today()+'.csv',toCsv(S.log,['ts','handle','channel','result','note'])));
 d.querySelectorAll('[data-t]').forEach(el=>el.oninput=()=>{const[k,f]=el.dataset.t.split('.');S.templates[k][f]=el.value;save()});
 $('#impc')&&($('#impc').onchange=async e=>{const rows=csv(await e.target.files[0].text());let n=0;rows.forEach(r=>{const h=(r.handle||r.tiktok_handle||'').replace(/^@/,'');if(!h)return;const c=S.creators[h]||(S.creators[h]={handle:h});c.email=r.email||c.email||'';c.posts30=r.posts_30d||r.go_posts_30d||r.posts30||c.posts30||'';c.posts7=r.go_posts_7d||c.posts7||'';c.bio=r.bio||c.bio||'';c.name=r.name||c.name||'';c.phone=r.phone||c.phone||'';n++});save();alert('Imported '+n+' creators');render()});
 $('#impl')&&($('#impl').onchange=async e=>{const rows=csv(await e.target.files[0].text());let n=0;rows.forEach(r=>{const h=(r.handle||'').split(' ')[0].replace(/^@/,'');if(!h)return;const m=(r.outreach_method||'').replace(/\(.*/,'');const ch=M[m];if(!S.creators[h])S.creators[h]={handle:h,email:r.contact_address&&r.contact_address.includes('@')?r.contact_address:''};if(!ch&&r.result==='skipped'){S.creators[h].flag='skip';return}if(!ch)return;S.log.push({ts:(r.date||today())+'T12:00:00.000Z',handle:h,channel:ch,result:r.result||'sent',note:r.note||'',text:''});n++});const fu=backfillFollow();save();alert('Imported '+n+' touches, '+fu+' follow-ups set');render()});
 $('#ssave')&&($('#ssave').onclick=()=>{const s=S.settings;s.contact=$('#scontact').value;s.gapMin=+$('#sgap').value;s.inviteDays=+$('#sinv').value;s.followDays=+$('#sfol').value||3;s.partnerUrl=$('#spu').value;d.querySelectorAll('.cap').forEach(i=>s.caps[i.dataset.k]=+i.value);save();render()});
 $('#stoggle')&&($('#stoggle').onclick=()=>{S.stopped=!S.stopped;save();render()});
 $('#expall')&&($('#expall').onclick=()=>download('outreach-hub-backup-'+today()+'.json',JSON.stringify(S)));
 $('#impall')&&($('#impall').onclick=()=>$('#impallf').click());
 $('#impallf')&&($('#impallf').onchange=async e=>{S=merge(structuredClone(DEF),JSON.parse(await e.target.files[0].text()));save();render()});
 $('#wipe')&&($('#wipe').onclick=()=>{if(confirm('Erase all creators, log and settings in this browser?')){localStorage.removeItem(KEY);S=load();render()}})}

// ---------- Chrome extension bridge ----------
const EXT={ready:false,busy:false,version:'',sync(){}};
window.addEventListener('message',e=>{const m=e.data;if(e.source!==window||!m||m.src!=='entropi-ext')return;
 if(m.type==='ready'){EXT.ready=true;EXT.version=m.version;EXT.sync()}
 const p=$('#sc_prog');
 if(m.type==='progress'&&p)p.textContent=m.stage+': '+m.done+' / '+(m.total||'?')+' · '+m.found+' found';
 if(m.type==='error'){EXT.busy=false;EXT.sync();if(p)p.textContent='Error: '+m.message}
 if(m.type==='results'){EXT.busy=false;EXT.sync();let n=0;(m.creators||[]).forEach(c=>{const h=c.handle;if(!h)return;const x=S.creators[h]||(S.creators[h]={handle:h});
   x.name=c.name||x.name||'';x.email=c.email||x.email||'';x.posts30=String(c.posts30);x.posts7=String(c.posts7||'');x.views30=c.views30||x.views30||0;x.bio=c.bio||x.bio||'';x.creatorId=c.creatorId;x.city=c.city||'';x.scouted=today();
   if(c.elig===103)x.flag='bound';
   const dd=today();if(!S.log.some(l=>l.handle===h&&l.channel==='search'&&l.ts.slice(0,10)===dd))S.log.push({ts:new Date().toISOString(),handle:h,channel:'search',result:'found',note:'Scout: '+c.posts30+' GO posts/30d, '+(c.email?'public email':'no email')+', '+({1:'invitable',103:'bound elsewhere',109:'invite pending'}[c.elig]||'eligibility unknown'),text:''});n++});save();if(p)p.textContent='Done. '+(m.note||'')+' Added '+n+' creators to the list.';render()}});
window.postMessage({src:'entropi-hub',type:'ping'},window.location.origin);
function setNav(){document.querySelectorAll('#channels button').forEach(b=>b.classList.toggle('active',b.dataset.ch===view))}
function render(){renderList();renderDetail();bindExtra();const fb=document.querySelector('[data-ch=followups]');if(fb){const n=dueList().filter(x=>x.due).length;fb.textContent='Follow-ups'+(n?' ('+n+')':'')}}
document.querySelectorAll('#channels button').forEach(b=>b.onclick=()=>{view=b.dataset.ch;setNav();render()});
['q','fstat','fmin','femail'].forEach(i=>$('#'+i).oninput=renderList);
$('#selall').onchange=e=>{shown().forEach(c=>e.target.checked?checked.add(c.handle):checked.delete(c.handle));render()};
$('#rows').onclick=e=>{const r=e.target.closest('.row');if(!r)return;const h=r.dataset.h;if(e.target.classList.contains('ck')){e.target.checked?checked.add(h):checked.delete(h);if(view==='campaign')renderDetail(),bindExtra();return}sel=h;if(['campaign','log','templates','settings','sources'].includes(view)){view='all';setNav()}render()};
render();
