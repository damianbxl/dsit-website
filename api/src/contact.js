'use strict';
const { app } = require('@azure/functions');
const RECIPIENT = 'info@dsitconsulting.be';
function settings() {
  const keys=['CONTACT_TENANT_ID','CONTACT_CLIENT_ID','CONTACT_CLIENT_SECRET','CONTACT_SENDER','CONTACT_TURNSTILE_SITE_KEY','CONTACT_TURNSTILE_SECRET','CONTACT_ALLOWED_HOSTS'];
  return keys.every(k=>process.env[k]?.trim());
}
function result(status,jsonBody){return {status,jsonBody,headers:{'Cache-Control':'no-store'}};}
const clean=(v,max)=>typeof v==='string' && v.trim().length<=max?v.trim():null;
async function postForm(url,params){
  return fetch(url,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params),signal:AbortSignal.timeout(8000)});
}
app.http('contact',{
  methods:['GET','POST'],authLevel:'anonymous',route:'contact',
  handler:async(req,context)=>{
    if(!settings()) return result(503,{error:'Unavailable'});
    if(req.method==='GET') return result(200,{siteKey:process.env.CONTACT_TURNSTILE_SITE_KEY});
    if(!req.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return result(415,{error:'Invalid request'});
    try {
      const raw=await req.text();
      if(raw.length>12000)return result(413,{error:'Invalid request'});
      let data;
      try{data=JSON.parse(raw);}catch{return result(400,{error:'Invalid request'});}
      if(!data||typeof data!=='object'||Array.isArray(data))return result(400,{error:'Invalid request'});
      const name=clean(data.name,100),company=clean(data.company,120),email=clean(data.email,254),phone=clean(data.phone??'',40),brief=clean(data.brief,700),token=clean(data.token,2048),area=clean(data.area??'',40);
      if(!name||!company||!email||!brief||!token||phone===null||area===null||data.website||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||/[\r\n]/.test(email))return result(400,{error:'Invalid request'});
      const areas=['','users','hardware','devices','identity','infrastructure','automation'];
      if(!areas.includes(area))return result(400,{error:'Invalid request'});
      const captcha=await postForm('https://challenges.cloudflare.com/turnstile/v0/siteverify',{secret:process.env.CONTACT_TURNSTILE_SECRET,response:token});
      if(!captcha.ok)return result(503,{error:'Unavailable'});
      const verified=await captcha.json();
      const hosts=process.env.CONTACT_ALLOWED_HOSTS.split(',').map(h=>h.trim().toLowerCase());
      if(!verified.success||verified.action!=='contact'||!hosts.includes(String(verified.hostname).toLowerCase()))return result(400,{error:'Verification failed'});
      const oauth=await postForm('https://login.microsoftonline.com/'+encodeURIComponent(process.env.CONTACT_TENANT_ID)+'/oauth2/v2.0/token',{client_id:process.env.CONTACT_CLIENT_ID,client_secret:process.env.CONTACT_CLIENT_SECRET,scope:'https://graph.microsoft.com/.default',grant_type:'client_credentials'});
      if(!oauth.ok)throw Error('Authentication failed');
      const auth=await oauth.json();
      if(!auth.access_token)throw Error('Authentication failed');
      const body=['New website enquiry','Name: '+name,'Company: '+company,'Email: '+email,'Phone: '+phone,'Service: '+(area||'general'),'Language: '+(data.language==='pl'?'PL':data.language==='fr'?'FR':'EN'),'','Message:',brief].join('\n');
      const sent=await fetch('https://graph.microsoft.com/v1.0/users/'+encodeURIComponent(process.env.CONTACT_SENDER)+'/sendMail',{method:'POST',headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},body:JSON.stringify({message:{subject:'DS IT Consulting — Website enquiry',body:{contentType:'Text',content:body},toRecipients:[{emailAddress:{address:RECIPIENT}}],replyTo:[{emailAddress:{address:email}}]},saveToSentItems:true}),signal:AbortSignal.timeout(8000)});
      if(sent.status!==202)throw Error('Delivery rejected');
      return result(202,{accepted:true});
    }catch{context.error('Contact request could not be processed');return result(503,{error:'Unavailable'});}
  }
});
