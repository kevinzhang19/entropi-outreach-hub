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
function supHtml(){const k=localStorage.getItem(SUP_KEY);
 return `<h2>Support</h2><p class="mut">Setup help for this hub. Search the guide, or ask the AI assistant.</p>
 <div class="card"><b>Search the guide</b><input id="supq" placeholder="e.g. extension, backup, invite" style="width:100%;margin:8px 0"><div id="supfaq">${supFaq('')}</div></div>
 <div class="card"><b>Ask the AI assistant</b>
  <p class="mut">Uses your own Anthropic API key, stored only in this browser. Your key and questions go directly to api.anthropic.com. Do not paste creator emails or other private data.</p>
  <div class="flex"><input id="supkey" type="password" placeholder="${k?'Key saved in this browser':'Paste your Anthropic API key'}" style="flex:1"><button class="btn sec" id="supsave">Save key</button>${k?'<button class="btn sec" id="supclr">Remove key</button>':''}</div>
  <div id="supchat" style="max-height:340px;overflow:auto;margin:10px 0"></div>
  <div class="flex"><input id="supmsg" placeholder="Describe the problem" style="flex:1"><button class="btn" id="supsend">Ask</button></div>
  <p class="mut">No key? Copy the guide into Claude or ChatGPT: <button class="btn sec" id="supcopy">Copy guide + question prompt</button></p></div>`}
function supFaq(q){q=q.toLowerCase();const L=FAQ.filter(f=>!q||(f[0]+' '+f[1]).toLowerCase().includes(q));
 return L.length?L.map(f=>`<details style="margin:6px 0"><summary><b>${esc(f[0])}</b></summary><p>${esc(f[1])}</p></details>`).join(''):'<p class="mut">No match. Try the AI assistant below.</p>'}
const SUP_HIST=[];
async function supAsk(text){const key=localStorage.getItem(SUP_KEY);const box=document.getElementById('supchat');
 const add=(who,t)=>{const p=document.createElement('div');p.className='msg '+(who==='You'?'out':'in');p.innerHTML='<b>'+who+'</b><div style="white-space:pre-wrap"></div>';p.lastChild.textContent=t;box.appendChild(p);box.scrollTop=box.scrollHeight;return p.lastChild};
 add('You',text);if(!key){add('Assistant','Save your Anthropic API key first, or use the copy button.');return}
 SUP_HIST.push({role:'user',content:text});const out=add('Assistant','…');
 const sys='You are the setup assistant for the ENTROPI Outreach Hub, a static website that helps recruit creators on TikTok GO, RedNote and other platforms. Data lives only in the browser. Sending happens in the user\'s own tabs; the hub logs what they confirm. Answer briefly and practically using this guide:\n'+FAQ.map(f=>f[0]+': '+f[1]).join('\n');
 try{const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:SUP_MODEL,max_tokens:700,system:sys,messages:SUP_HIST.slice(-10)})});
  const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);const a=j.content.map(x=>x.text||'').join('');SUP_HIST.push({role:'assistant',content:a});out.textContent=a}
 catch(e){SUP_HIST.pop();out.textContent='Could not reach the assistant: '+e.message}}
function supBind(){const $$=s=>document.querySelector(s);
 $$('#supq').oninput=e=>$$('#supfaq').innerHTML=supFaq(e.target.value);
 $$('#supsave').onclick=()=>{const v=$$('#supkey').value.trim();if(v){localStorage.setItem(SUP_KEY,v);renderDetail()}};
 $$('#supclr')&&($$('#supclr').onclick=()=>{localStorage.removeItem(SUP_KEY);renderDetail()});
 const go=()=>{const m=$$('#supmsg'),t=m.value.trim();if(t){m.value='';supAsk(t)}};
 $$('#supsend').onclick=go;$$('#supmsg').onkeydown=e=>{if(e.key==='Enter')go()};
 $$('#supcopy').onclick=()=>{navigator.clipboard?.writeText('I need help with the ENTROPI Outreach Hub (a static browser app). Guide:\n'+FAQ.map(f=>f[0]+': '+f[1]).join('\n')+'\n\nMy problem: ');$$('#supcopy').textContent='Copied'}}
