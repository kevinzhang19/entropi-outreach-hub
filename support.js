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
const SUP_CHIPS=['Set up an email campaign for creators with 60+ posts and 5k average views','Scout food creators with 10k average views','Where is my data stored?','How do I install the extension?'];
function supHtml(){const k=localStorage.getItem(SUP_KEY);
 return `<div style="display:flex;flex-direction:column;height:calc(100vh - 60px)">
 <div class="flex" style="justify-content:space-between"><div><h2>Support</h2><span class="mut">Ask anything about setting up or using the hub.</span></div>
 <details style="text-align:right"><summary class="mut" style="cursor:pointer">AI settings</summary><div class="card" style="text-align:left;width:340px;position:absolute;right:20px;z-index:5"><p class="mut">Optional: paste an Anthropic API key for full AI answers. It stays in this browser and goes only to api.anthropic.com. Without one, the assistant still understands common requests (scouting bar, campaigns, templates) and the guide, but a key lets it handle free-form requests.</p><div class="flex"><input id="supkey" type="password" placeholder="${k?'Key saved in this browser':'sk-ant-…'}" style="flex:1"><button class="btn sec" id="supsave">Save</button>${k?'<button class="btn sec" id="supclr">Remove</button>':''}</div><p><button class="btn sec" id="supcopy">Copy guide + prompt for another AI</button></p></div></details></div>
 <div id="supchat" style="flex:1;overflow:auto;margin:10px 0"></div>
 <div id="supchips" class="flex" style="margin-bottom:8px">${SUP_CHIPS.map(c=>`<button class="btn sec supchip">${esc(c)}</button>`).join('')}</div>
 <div class="flex"><input id="supmsg" placeholder="Type your question and press Enter" style="flex:1" autofocus><button class="btn" id="supsend">Send</button></div></div>`}
function supLocal(q){const w=q.toLowerCase().split(/\W+/).filter(x=>x.length>2);const sc=FAQ.map(f=>{const t=(f[0]+' '+f[1]).toLowerCase();return[w.reduce((n,x)=>n+(t.includes(x)?1:0),0),f]}).sort((a,b)=>b[0]-a[0]);
 const top=sc.filter(x=>x[0]>0).slice(0,2);return top.length?top.map(x=>x[1][0]+'\n'+x[1][1]).join('\n\n'):'I could not find that in the built-in guide. Try rephrasing, or add an Anthropic API key under AI settings for full answers.'}
function supDraw(){const box=document.getElementById('supchat');if(!box)return;box.innerHTML='';
 if(!SUP_LOG.length){const p=document.createElement('div');p.className='msg in';p.innerHTML='<b>Assistant</b><div style="white-space:pre-wrap">Hi! Tell me what you want and I will set it up for you, for example: \"set up an email campaign for travel creators with 60+ posts and 5k average views\". I can set the scouting bar, build the campaign queue, edit templates and answer setup questions. You always confirm every send yourself.</div>';box.appendChild(p)}
 SUP_LOG.forEach(m=>{const p=document.createElement('div');p.className='msg '+(m.who==='You'?'out':'in');p.innerHTML='<b>'+m.who+'</b><div style="white-space:pre-wrap"></div>';p.lastChild.textContent=m.text;box.appendChild(p)});box.scrollTop=box.scrollHeight;
 const c=document.getElementById('supchips');if(c)c.style.display=SUP_LOG.length?'none':''}
// ---------- actions the assistant can take (all local; sending is always confirmed by the user) ----------
const SUP_VIEWS={search:'sources',scout:'sources','creator search':'sources',followups:'followups','follow-ups':'followups',campaign:'campaign',log:'log',templates:'templates',settings:'settings',all:'all'};
function supGo(v){const id=SUP_VIEWS[String(v).toLowerCase()]||v;view=id;if(typeof sel!=='undefined')sel=null;setNav();render()}
function supScouting(p){const o=S.scout,ch=[];
 if(p.min_posts!=null){o.minPosts=+p.min_posts;ch.push('min posts '+o.minPosts)}
 if(p.min_avg_views!=null){o.minAvg=+p.min_avg_views;ch.push('min avg views per post '+o.minAvg)}
 if(p.days!=null){o.days=+p.days;ch.push('last '+o.days+' days')}
 if(p.country){o.country=String(p.country).toUpperCase();ch.push('country '+o.country)}
 if(Array.isArray(p.types)&&p.types.length){o.types=p.types.filter(t=>['travel','attractions','food'].includes(t));ch.push('post type '+o.types.join(' + '))}
 if(p.extra_keywords!=null){o.include=String(p.extra_keywords);ch.push('extra keywords')}
 if(p.exclude_keywords!=null){o.exclude=String(p.exclude_keywords);ch.push('exclude keywords')}
 if(p.need_email!=null){o.needEmail=!!p.need_email;ch.push(o.needEmail?'public email required':'email not required')}
 save();supGo('sources');return ch.length?'Updated the scouting bar: '+ch.join(', ')+'. Open the Chrome extension and press Run scout to use it, or it filters creators you import.':'Nothing to change.'}
function supCampaign(p){const ch=p.channel&&CH[p.channel]?p.channel:(S.camCh||'email');S.camCh=ch;
 const all=Object.values(S.creators);if(!all.length)return'There are no creators in the hub yet. Import a CSV in Settings & data, or run a scout first, then I can build the campaign.';
 const st=p.include_contacted?(c=>status(c)!=='bound'&&status(c)!=='skip'):(c=>status(c)==='new');
 const m=all.filter(c=>st(c)&&meetsBar(c)&&kw(c,incKw()));
 checked.clear();m.forEach(c=>checked.add(c.handle));
 const el=m.filter(c=>!blocked(c,ch));save();supGo('campaign');
 let r='Campaign ready on '+CH[ch]+': '+m.length+' creators match your scouting bar, '+el.length+' can be contacted now.';
 if(m.length&&!el.length){const c=m[0];r+=' Blocked: '+blocked(c,ch)}
 else if(!m.length)r+=' Try lowering min posts or min avg views.';
 else r+=' I opened the Campaign queue. Review the message, then click Open & copy and Mark sent for each one. I never send for you.';
 return r}
function supTemplate(p){const ch=p.channel;if(!CH[ch])return'Unknown channel.';if(p.subject!=null&&ch==='email')S.templates.email.subject=p.subject;if(p.body!=null)S.templates[ch].body=p.body;save();supGo('templates');return'Saved the '+CH[ch]+' template. Variables {handle} {name} {posts30} {contact} still work.'}
function supState(){const n=Object.keys(S.creators).length,o=S.scout;return 'Creators in hub: '+n+'. Scouting bar: min posts '+o.minPosts+', min avg views '+o.minAvg+', last '+o.days+' days, country '+o.country+', types '+(o.types||[]).join('+')+', email required '+o.needEmail+'. Campaign channel: '+(S.camCh||'email')+'. Sending stopped: '+!!S.stopped+'.'}
const SUP_TOOLS=[
 {name:'set_scouting',description:'Set the creator scouting bar (what counts as a good creator). Only pass fields the user specified.',input_schema:{type:'object',properties:{min_posts:{type:'number'},min_avg_views:{type:'number',description:'minimum average views per post'},days:{type:'number'},country:{type:'string'},types:{type:'array',items:{type:'string',enum:['travel','attractions','food']}},extra_keywords:{type:'string'},exclude_keywords:{type:'string'},need_email:{type:'boolean'}}}},
 {name:'build_campaign',description:'Select every not-yet-contacted creator in the hub that meets the scouting bar and open the Campaign queue on a channel. Does not send anything.',input_schema:{type:'object',properties:{channel:{type:'string',enum:['invite','dm','email','rednote','whatsapp']},include_contacted:{type:'boolean'}}}},
 {name:'set_template',description:'Set the message template for a channel. Variables: {handle} {name} {posts30} {contact}.',input_schema:{type:'object',properties:{channel:{type:'string',enum:['invite','dm','email','rednote','whatsapp']},subject:{type:'string'},body:{type:'string'}},required:['channel','body']}},
 {name:'open_tab',description:'Open a tab for the user.',input_schema:{type:'object',properties:{tab:{type:'string',enum:['search','followups','campaign','log','templates','settings','all']}},required:['tab']}}];
function supRun(name,p){try{if(name==='set_scouting')return supScouting(p);if(name==='build_campaign')return supCampaign(p);if(name==='set_template')return supTemplate(p);if(name==='open_tab'){supGo(p.tab);return'Opened '+p.tab+'.'}return'Unknown action.'}catch(e){return'Failed: '+e.message}}
// local (no-key) understanding of plain-English requests
function supNum(v,suf){let n=parseFloat(String(v).replace(/,/g,''));if(/k/i.test(suf||''))n*=1e3;if(/m/i.test(suf||''))n*=1e6;return n}
function supLocalAct(q){const t=q.toLowerCase(),p={};let hit=false;
 let m=t.match(/(\d[\d,.]*)\s*([km])?\+?\s*(?:avg\.?|average)\s*views|(?:avg\.?|average)\s*views(?:\s*per\s*post)?\s*(?:of|>=?|over|above|at least|:)?\s*(\d[\d,.]*)\s*([km])?|(\d[\d,.]*)\s*([km])?\+?\s*views\s*per\s*post/);
 if(m){p.min_avg_views=m[1]?supNum(m[1],m[2]):m[3]?supNum(m[3],m[4]):supNum(m[5],m[6]);hit=true}
 m=t.match(/(\d[\d,.]*)\+?\s*(?:posts?|videos?)/);if(m){p.min_posts=supNum(m[1]);hit=true}
 m=t.match(/(?:last|past|in)\s*(\d+)\s*days?/);if(m){p.days=+m[1];hit=true}
 const ty=['travel','attractions','food'].filter(x=>t.includes(x)||(x==='food'&&/restaurant|dining|delivery/.test(t))||(x==='attractions'&&/attraction|theme park|things to do/.test(t)));if(ty.length){p.types=ty;hit=true}
 if(/no email|without email|email not required/.test(t)){p.need_email=false;hit=true}else if(/(with|public|has) email|email required/.test(t)){p.need_email=true;hit=true}
 const tm=q.match(/(?:set|change|update|write)\s+(?:the\s+)?(invite|dm|email|rednote|whatsapp)\s+(?:template|message)\s*(?:to|as|:)\s*([\s\S]+)/i);
 if(tm)return supTemplate({channel:tm[1].toLowerCase(),body:tm[2].trim()});
 const chm=t.match(/\b(invite|dm|email|rednote|whatsapp)\b/);const ch=chm?chm[1]:null;
 const camp=/campaign|reach out|contact|message them|mass|outreach|email everyone|dm everyone|send/.test(t)||(ch&&/set ?up|start|prepare|build|queue|run/.test(t));
 const scout=/scout|search|find|look for|criteria|filter|bar|set (?:the )?(?:min|minimum)/.test(t)||hit;
 const nav=t.match(/(?:open|go to|show)\s+(?:the\s+)?(follow-?ups?|log|templates|settings|campaign|creator search|all creators)/);
 let out=[];
 if(scout&&hit)out.push(supScouting(p));
 if(camp){if(ch)p.channel=ch;out.push(supCampaign(p))}
 if(!out.length&&nav){const k=nav[1].replace(/ups?$/,'ups').replace('follow-ups','followups').replace('all creators','all');supGo(k.startsWith('follow')?'followups':k);return'Opened '+nav[1]+'.'}
 if(!out.length&&scout&&/scout|search|find/.test(t)){supGo('sources');return'Opened Creator search. Tell me the bar (for example "60 posts, 5k average views, food") and I will set it, then press Run scout in the extension.'}
 return out.length?out.join('\n\n'):null}
async function supAsk(text){const key=localStorage.getItem(SUP_KEY);
 SUP_LOG.push({who:'You',text});const reply={who:'Assistant',text:'…'};SUP_LOG.push(reply);supDraw();
 if(!key){reply.text=supLocalAct(text)||supLocal(text);supDraw();return}
 SUP_HIST.push({role:'user',content:text});
 const sys='You are the in-app assistant for the ENTROPI Outreach Hub, a static website for recruiting creators on TikTok GO, RedNote and other platforms. You can DO things for the user with tools: set the scouting bar, build a campaign queue from the creators already in the hub, edit message templates, open tabs. Use tools whenever the user describes parameters or asks you to set something up, then say briefly what you did. You can never send messages: the user confirms every send in the Campaign queue. Scouting itself runs in the Chrome extension (Run scout button). Current state: '+supState()+'\nGuide:\n'+FAQ.map(f=>f[0]+': '+f[1]).join('\n');
 try{let acts=[];for(let i=0;i<4;i++){const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model:SUP_MODEL,max_tokens:800,system:sys,tools:SUP_TOOLS,messages:SUP_HIST.slice(-14)})});
   const j=await r.json();if(!r.ok)throw new Error(j.error?.message||r.status);SUP_HIST.push({role:'assistant',content:j.content});
   const tu=j.content.filter(x=>x.type==='tool_use');
   if(!tu.length||j.stop_reason!=='tool_use'){const a=j.content.map(x=>x.text||'').join('').trim();reply.text=(acts.length?'Done:\n'+acts.map(x=>'• '+x).join('\n')+'\n\n':'')+a;break}
   const res=tu.map(x=>{const o=supRun(x.name,x.input||{});acts.push(o);return{type:'tool_result',tool_use_id:x.id,content:o}});SUP_HIST.push({role:'user',content:res})}
  if(reply.text==='…')reply.text=acts.join('\n')}
 catch(e){while(SUP_HIST.length&&SUP_HIST[SUP_HIST.length-1].role!=='user'||(SUP_HIST.length&&Array.isArray(SUP_HIST[SUP_HIST.length-1].content)))SUP_HIST.pop();SUP_HIST.pop();reply.text='Could not reach the AI ('+e.message+'). '+(supLocalAct(text)||supLocal(text))}
 supDraw()}
function supBind(){const $$=s=>document.querySelector(s);supDraw();
 $$('#supsave').onclick=()=>{const v=$$('#supkey').value.trim();if(v){localStorage.setItem(SUP_KEY,v);renderDetail()}};
 $$('#supclr')&&($$('#supclr').onclick=()=>{localStorage.removeItem(SUP_KEY);renderDetail()});
 const go=()=>{const m=$$('#supmsg'),t=m.value.trim();if(t){m.value='';supAsk(t)}};
 $$('#supsend').onclick=go;$$('#supmsg').onkeydown=e=>{if(e.key==='Enter')go()};
 document.querySelectorAll('.supchip').forEach(b=>b.onclick=()=>supAsk(b.textContent));
 $$('#supcopy').onclick=()=>{navigator.clipboard?.writeText('I need help with the ENTROPI Outreach Hub (a static browser app). Guide:\n'+FAQ.map(f=>f[0]+': '+f[1]).join('\n')+'\n\nMy problem: ');$$('#supcopy').textContent='Copied'}}
