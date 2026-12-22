import {test} from "node:test";
import assert from "node:assert/strict";
import {ADSTERRA_URL,MONETAG_URL,CAP_KEY,CAP_COOKIE,readCapCookie,cookieCapStore,PRODUCTION_ORIGIN,validatedConfig,guestFromSession,storedAdvertisingConsent,allowsDisclosure,chooseOffer,capAllows,attemptSelection} from "../app/news-sponsored-policy.ts";

const config={enabled:true,monetagWeight:65,adsterraWeight:35,cooldownMinutes:15};
const time=1_000_000_000;
const click={isTrusted:true,button:0,detail:1,defaultPrevented:false,altKey:false,ctrlKey:false,metaKey:false,shiftKey:false};
function fixture(overrides={}){
  const opened=[];const stored=new Map();
  const input={origin:PRODUCTION_ORIGIN,config,guest:true,advertisingConsent:true,privacySignal:false,disclosurePresent:true,
    gesture:click,link:{href:PRODUCTION_ORIGIN+"/articulo/fechas-estreno-anime",target:"",download:false},
    store:{getItem:key=>stored.get(key)??null,setItem:(key,value)=>stored.set(key,value)},now:time,random:()=>0.25,
    openOffer:(...args)=>opened.push(args),...overrides};
  return {input,opened,stored};
}
test("Admin config strictly validated and no fallback",()=>{
  assert.deepEqual(validatedConfig(config),config);
  assert.equal(validatedConfig(null),null);
  for(const candidate of [{...config,enabled:"true"},{...config,adsterraWeight:30},{...config,monetagWeight:-1},{...config,cooldownMinutes:0.5},{...config,cooldownMinutes:1441},{...config,monetagWeight:"65"}])assert.equal(validatedConfig(candidate),null);
});
test("weights honor administrator and exact endpoint links",()=>{
  assert.equal(chooseOffer(config,0.6499),MONETAG_URL);
  assert.equal(chooseOffer(config,0.65),ADSTERRA_URL);
  assert.equal(chooseOffer({...config,monetagWeight:0,adsterraWeight:100},0),ADSTERRA_URL);
  assert.equal(chooseOffer({...config,monetagWeight:100,adsterraWeight:0},0.9999),MONETAG_URL);
  assert.equal(chooseOffer({...config,enabled:false},0),null);
  assert.equal(chooseOffer(config,1),null);
});
test("shared advertising consent and guest check must be explicit",()=>{
  const cookie=value=>"nexo_consent_v1="+encodeURIComponent(JSON.stringify(value));
  const consent={version:1,advertising:true,analytics:false};
  assert.equal(storedAdvertisingConsent(cookie(consent)),true);
  for(const v of ["",cookie({...consent,advertising:false}),cookie({...consent,analytics:"true"}),cookie(consent)+";"+cookie(consent),"nexo_consent_v1=bad"])assert.equal(storedAdvertisingConsent(v),false);
  assert.equal(guestFromSession({signedIn:false}),true);
  for(const v of [null,{signedIn:true},{signedIn:0},{}])assert.equal(guestFromSession(v),false);
});
test("disclosure only when eligible; no opt-out, GPC or authenticated account advertisement",()=>{
  const base=fixture().input;
  assert.equal(allowsDisclosure(base),true);
  for(const changes of [{origin:"https://preview.vercel.app"},{advertisingConsent:false},{guest:false},{privacySignal:true},{config:null},{config:{...config,enabled:false}}]) {
    const {input,opened}=fixture(changes);assert.equal(allowsDisclosure(input),false);assert.equal(attemptSelection(input),false);assert.equal(opened.length,0);
  }
});
test("one trusted left click opens at most one ad, secure target; repeats suppressed; cap honored",()=>{
  const {input,opened,stored}=fixture();
  assert.equal(attemptSelection(input),true);
  assert.equal(stored.get(CAP_KEY),String(time));
  assert.deepEqual(opened,[[MONETAG_URL,"_blank","noopener,noreferrer"]]);
  assert.equal(attemptSelection(input),false);
  assert.equal(attemptSelection({...input,now:time+14*60000}),false);
  assert.equal(attemptSelection({...input,now:time+15*60000,random:()=>0.75}),true);
  assert.deepEqual(opened[1],[ADSTERRA_URL,"_blank","noopener,noreferrer"]);
  assert.equal(opened.length,2);
});
test("modified/synthetic/middle/keyboard clicks, other routes and missing disclosure never trigger",()=>{
  for(const change of [
    ...Object.keys(click).filter(k=>k.endsWith("Key")).map(k=>({gesture:{...click,[k]:true}})),
    {gesture:{...click,isTrusted:false}}, {gesture:{...click,button:1}}, {gesture:{...click,detail:0}}, {gesture:{...click,defaultPrevented:true}},
    {disclosurePresent:false}, {link:{href:PRODUCTION_ORIGIN+"/",target:"",download:false}},
    {link:{href:"https://external.test/articulo/hello",target:"",download:false}}, {link:{href:"/articulo/test",target:"_blank",download:false}},
    {link:{href:"/articulo/test",target:"",download:true}},
  ]){const {input,opened}=fixture(change);assert.equal(attemptSelection(input),false);assert.equal(opened.length,0);}
});
test("zero cap is admin-enabled; invalid or inaccessible storage fails closed",()=>{
  assert.equal(capAllows(String(time),time,0),true);
  for(const raw of ["bad","1.2","-1",String(time+1),"1e9",""])assert.equal(capAllows(raw,time,0),false);
  const inaccessible=fixture({store:{getItem:()=>{throw Error("denied");},setItem:()=>{throw Error("denied");}}});
  assert.equal(attemptSelection(inaccessible.input),false);assert.equal(inaccessible.opened.length,0);
});
test("a blocked tab is never retried, and article handling has no navigation interception",()=>{
  const {input,stored}=fixture({openOffer:()=>{throw Error("blocked")}});
  assert.equal(attemptSelection(input),false);assert.equal(stored.get(CAP_KEY),String(time));assert.equal(attemptSelection(input),false);
});

test("cross-subdomain cap checks both stores and prefers the newest click",()=>{
  const {input,stored,opened}=fixture();
  let shared=String(time-30000);
  const sharedStore={getItem:()=>shared,setItem:(_key,value)=>{shared=value;}};
  stored.set(CAP_KEY,String(time-16*60000));
  assert.equal(attemptSelection({...input,sharedStore}),false);
  assert.equal(opened.length,0);
  shared=String(time-16*60000);
  assert.equal(attemptSelection({...input,sharedStore}),true);
  assert.equal(shared,String(time));assert.equal(stored.get(CAP_KEY),String(time));
  assert.equal(attemptSelection({...input,now:time+500,sharedStore}),false);
});
test("cookie uses non-identifying timestamp with shared secure scope and storage fallbacks",()=>{
  let raw="";
  const fakeDocument={get cookie(){return raw.split(";")[0]},set cookie(value){raw=value;}};
  cookieCapStore(fakeDocument).setItem(CAP_KEY,String(time));
  assert.equal(raw,`${CAP_COOKIE}=${time}; Domain=nexodistrito.lat; Path=/; Secure; SameSite=Lax; Max-Age=86400`);
  assert.equal(readCapCookie(fakeDocument.cookie),String(time));
  assert.equal(readCapCookie("other=abc"),null);
  assert.equal(capAllows(readCapCookie(CAP_COOKIE+"=1; "+CAP_COOKIE+"=2"),time,15),false);
  const {input,opened}=fixture({store:{getItem:()=>{throw Error("blocked");},setItem:()=>{throw Error("blocked");}}});
  let shared=null;
  const sharedStore={getItem:()=>shared,setItem:(_key,value)=>{shared=value;}};
  assert.equal(attemptSelection({...input,sharedStore}),true);
  assert.equal(shared,String(time));assert.equal(opened.length,1);
  assert.equal(attemptSelection({...input,sharedStore,now:time+1000}),false);
});
test("no cap writes without consent, and no ad with nonzero cap when all stores fail",()=>{
  const {input,opened}=fixture();
  const failing={getItem:()=>null,setItem:()=>{throw Error("blocked");}};
  assert.equal(attemptSelection({...input,store:failing,sharedStore:failing}),false);
  assert.equal(opened.length,0);
  let writes=0;
  const counted={getItem:()=>null,setItem:()=>{writes++;}};
  assert.equal(attemptSelection({...input,guest:false,store:counted,sharedStore:counted}),false);
  assert.equal(attemptSelection({...input,advertisingConsent:false,store:counted,sharedStore:counted}),false);
  assert.equal(writes,0);
  assert.equal(attemptSelection({...input,config:{...config,cooldownMinutes:0},store:failing,sharedStore:failing}),true);
});
