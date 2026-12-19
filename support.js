'use strict';
// Support tab: searchable setup guide + optional AI chat. The API key is the user's own,
// kept only in this browser (localStorage), never exported and never sent anywhere but api.anthropic.com.
const SUP_KEY='entropi.outreach.support.key',SUP_MODEL='claude-sonnet-5-5';
const FAQ=[
['Install the Chrome extension','Open chrome://extensions, switch on Developer mode, click Load unpacked and choose the extension folder from the repo. Then reload this page. The "Start extension" button in Creator search should turn from "not detected" to "ready".'],
['Extension says not detected','Reload this page after loading the extension. Make sure the extension is enabled in chrome://extensions and that this site is allowed to run it. Open the page in the same Chrome profile where the extension is installed.'],
['Scouting returns 0 creators','You must be signed in to the TikTok GO Partner Center in the same Chrome profile, with the Creator marketplace page open once. Check the agency ID in Creator search and lower the minimum posts if the bar is too high.'],
['Where is my data stored?','Only in this browser (localStorage). Nothing is sent to a server. Use Settings & data to export a backup regularly, and import it on another browser or computer.'],
['I cleared my browser and lost everything','Browser data is local. Import your last export in Settings & data. If you never exported, the data cannot be recovered, so export weekly.'],
['Add a new creator source','Creator search, then Add source. Give it a name, platform, URL and notes. Sources are a checklist for where to scout; the extension reads Partner Center and public TikTok bios only.'],
['Send an invite, DM or email','Pick a creator, choose the channel, review the text, press Open. The hub opens the right page and copies the message. Send it there yourself, then press Mark sent so it is logged.'],
['Why does the hub not send for me?','By design. Sending happens in your own logged-in tabs so your accounts stay safe and under your control. The hub only logs what you confirm.'],
['Follow-ups','Every touch sets a follow-up date (default 3 days, change it in Settings). The Follow-ups tab lists who is due. Mark Done when they reply or bind.'],
['Daily caps and spam limits','Settings has a cap per channel. Platforms block near-identical mass messages, so vary the wording and space sends out. Stop immediately if a platform shows a Community Guidelines warning.'],
['Gmail compose opens but nothing is filled','Allow pop-ups for this site. The email link pre-fills recipient, subject and body. Check you are signed in to the right Gmail account.'],
['RedNote or other platforms','Use the Open button to go to the search page, find the creator and message them there, then Mark sent. Add notes in the creator history.'],
['Reset everything','Settings & data, Erase. Export first if you want a backup.']];
const SUP_LOG=[],SUP_HIST=[];
const SUP_CHIPS=['How do I install the extension?','Scouting returns 0 creators','Where is my data stored?','How do I send an invite or DM?'];
function supHtml(){const k=localStorage.getItem(SUP_KEY);
 return `<div style="display:flex;flex-direction:column;height:calc(100vh - 60px)">
 <div class="flex" style="justify-content:space-between"><div><h2>Support</h2><span class="mut">Ask anything about setting up or using the hub.</span></div>
 <details style="text-align:right"><summary class="mut" style="cursor:pointer">AI settings</summary><div class="card" style="text-align:left;width:340px;position:absolute;right:20px;z-index:5"><p class="mut">Optional: paste an Anthropic API key for full AI answers. It stays in this browser and goes only to api.anthropic.com. Without one, the assistant answers from the built-in guide.</p><div class="flex"><input id="supkey" type="password" placeholder="${k?'Key saved in this browser':'sk-ant-…'}" style="flex:1"><button class="btn sec" id="supsave">Save</button>${k?'<button class="btn sec" id="supclr">Remove</button>':''}</div><p><button class="btn sec" id="supcopy">Copy guide + prompt for another AI</button></p></div></details></div>
 <div id="supchat" style="flex:1;overflow:auto;margin:10px 0"></div>
 <div id="supchips" class="flex" style="margin-bottom:8px">${SUP_CHIPS.map(c=>`<button class="btn sec supchip">${esc(c)}</button>`).join('')}</div>
 <div class="flex"><input id="supmsg" placeholder="Type your question and press Enter" style="flex:1" autofocus><button class="btn" id="supsend">Send</button></div></div>`}
function supLocal(q){const w=q.toLowerCase().split(/\W+/).filter(x=>x.length>2);const sc=FAQ.map(f=>{const t=(f[0]+' '+f[1]).toLowerCase();return[w.reduce((n,x)=>n+(t.includes(x)?1:0),0),f]}).sort((a,b)=>b[0]-a[0]);
 const top=sc.filter(x=>x[0]>0).slice(0,2);return top.length?top.map(x=>x[1][0]+'\n'+x[1][1]).join('\n\n'):'I could not find that in the built-in guide. Try rephrasing, or add an Anthropic API key under AI settings for full answers.'}
function supDraw(){const box=document.getElementById('supchat');if(!box)return;box.innerHTML='';
 if(!SUP_LOG.length){const p=document.createElement('div');p.className='msg in';p.innerHTML='<b>Assistant</b><div style="white-space:pre-wrap">Hi! I can help with installing the extension, scouting, sending and logging, backups and more. What are you stuck on?</div>';box.appendChild(p)}
 SUP_LOG.forEach(m=>{const p=document.createElement('div');p.className='msg '+(m.who==='You'?'out':'in');p.innerHTML='<b>'+m.who+'</b><div style="white-space:pre-wrap"></div>';p.lastChild.textContent=m.text;box.appendChild(p)});box.scrollTop=box.scrollHeight;
 const c=document.getElementById('supchips');if(c)c.style.display=SUP_LOG.length?'none':''}
async function supAsk(text){const key=localStorage.getItem(SUP_KEY);
 SUP_LOG.push({who:'You',text});const reply={who:'Assistant',text:'…'};SUP_LOG.push(reply);supDraw();
 if(!key){reply.text=supLocal(text);supDraw();return}
 SUP_HIST.push({role:'user',content:text});
 const sys='You are the setup assistant for the ENTROPI Outreach Hub, a static website that helps recruit creators on TikTok GO, RedNote and other platforms. Data lives only in the browser. Sending happens in the user\'s own tabs; the hub logs what they confirm. Answer briefly and practically using this guide:\n'+FAQ.map(f=>f[0]+': '+f[1]).join('\n');
 try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:SUP_MODEL,max_tokens:700,system:sys,messages:SUP_HIST.slice(-10)})});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);const a=j.content.map(x=>x.text||'').join('');SUP_HIST.push({role:'assistant',content:a});reply.text=a}
 catch(e){SUP_HIST.pop();reply.text='Could not reach the AI ('+e.message+'). Here is what the guide says:\n\n'+supLocal(text)}
 supDraw()}
function supBind(){const $$=s=>document.querySelector(s);supDraw();
 $$('#supsave').onclick=()=>{const v=$$('#supkey').value.trim();if(v){localStorage.setItem(SUP_KEY,v);renderDetail()}};
 $$('#supclr')&&($$('#supclr').onclick=()=>{localStorage.removeItem(SUP_KEY);renderDetail()});
 const go=()=>{const m=$$('#supmsg'),t=m.value.trim();if(t){m.value='';supAsk(t)}};
 $$('#supsend').onclick=go;$$('#supmsg').onkeydown=e=>{if(e.key==='Enter')go()};
 document.querySelectorAll('.supchip').forEach(b=>b.onclick=()=>supAsk(b.textContent));
 $$('#supcopy').onclick=()=>{navigator.clipboard?.writeText('I need help with the ENTROPI Outreach Hub (a static browser app). Guide:\n'+FAQ.map(f=>f[0]+': '+f[1]).join('\n')+'\n\nMy problem: ');$$('#supcopy').textContent='Copied'}}
