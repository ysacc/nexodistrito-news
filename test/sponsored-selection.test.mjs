import {test} from "node:test";
import assert from "node:assert/strict";
import {
  MONETAG_ZONE,MONETAG_SCRIPT,PRODUCTION_ORIGIN,validatedConfig,guestFromSession,
  storedAdvertisingConsent,allowsPopunder,createNewsPopunderController
} from "../app/news-sponsored-policy.ts";

const config={enabled:true,monetagWeight:65,adsterraWeight:35,cooldownMinutes:15};
const state={origin:PRODUCTION_ORIGIN,pathname:"/",topLevel:true,config,
  guest:true,advertisingConsent:true,privacySignal:false,providerConsent:true};

function fixture(sample=0.25){
  const scripts=[], effects=[];
  const mockDocument={
    head:{appendChild:element=>scripts.push(element)},
    createElement:name=>({name,dataset:{},remove:()=>effects.push("removed")})
  };
  const ads=createNewsPopunderController(mockDocument,()=>effects.push("reload"),()=>sample);
  return {scripts,effects,ads};
}

test("admin configuration must be valid; no fallback",()=>{
  assert.deepEqual(validatedConfig(config),config);
  assert.equal(validatedConfig(null),null);
  for(const candidate of [{...config,enabled:"true"},{...config,adsterraWeight:30},{...config,monetagWeight:-1},{...config,cooldownMinutes:0.5},{...config,cooldownMinutes:1441},{...config,monetagWeight:"65"}])assert.equal(validatedConfig(candidate),null);
});
test("explicit shared cookie consent and guest status required",()=>{
  const cookie=value=>"nexo_consent_v1="+encodeURIComponent(JSON.stringify(value));
  const consent={version:1,advertising:true,analytics:false};
  assert.equal(storedAdvertisingConsent(cookie(consent)),true);
  for(const v of ["",cookie({...consent,advertising:false}),cookie({...consent,analytics:"true"}),cookie(consent)+";"+cookie(consent),"nexo_consent_v1=bad"])assert.equal(storedAdvertisingConsent(v),false);
  assert.equal(guestFromSession({signedIn:false}),true);
  for(const v of [null,{signedIn:true},{signedIn:0},{}])assert.equal(guestFromSession(v),false);
});
test("all safety gates fail closed without loading any script",()=>{
  for(const changes of [
    {origin:"https://preview.vercel.app"},{pathname:"/privacidad/"},{topLevel:false},
    {advertisingConsent:false},{guest:false},{privacySignal:true},{providerConsent:false},
    {config:null},{config:{...config,enabled:false}}
  ]) {
    const {ads,scripts,effects}=fixture();
    assert.equal(ads.sync({...state,...changes}),false);
    assert.equal(scripts.length,0);assert.deepEqual(effects,[]);
  }
});
test("weights honored per eligible document; no fallback Adsterra script",()=>{
  assert.equal(allowsPopunder(state,0.6499),true);
  assert.equal(allowsPopunder(state,0.65),false);
  assert.equal(allowsPopunder({...state,config:{...config,monetagWeight:0,adsterraWeight:100}},0),false);
  assert.equal(allowsPopunder({...state,config:{...config,monetagWeight:100,adsterraWeight:0}},0.9999),true);
  assert.equal(allowsPopunder(state,1),false);
  assert.equal(allowsPopunder(state,NaN),false);
  const {ads,scripts}=fixture(0.75);
  assert.equal(ads.sync(state),false);
  assert.equal(ads.sync(state),false);
  assert.equal(scripts.length,0);
});
test("only the exact supplied Monetag tag is inserted once per eligible page",()=>{
  const {ads,scripts}=fixture();
  assert.equal(ads.sync(state),true);
  assert.equal(ads.sync(state),true);
  assert.equal(scripts.length,1);
  assert.equal(scripts[0].name,"script");
  assert.equal(scripts[0].dataset.zone,MONETAG_ZONE);
  assert.equal(MONETAG_ZONE,"12550755");
  assert.equal(scripts[0].src,MONETAG_SCRIPT);
  assert.equal(MONETAG_SCRIPT,"https://al5sm.com/tag.min.js");
});
test("only News home and existing article entry route are allowed",()=>{
  assert.equal(allowsPopunder({...state,pathname:"/articulo/fechas-estreno-anime"},0.2),true);
  assert.equal(allowsPopunder({...state,pathname:"/articulo/fechas-estreno-anime/"},0.2),true);
  assert.equal(allowsPopunder({...state,pathname:"/articulo//"},0.2),false);
  assert.equal(allowsPopunder({...state,pathname:"/cuenta/"},0.2),false);
});
test("revoking consent, session, config or GPC cleans up native provider once",()=>{
  for(const change of [{advertisingConsent:false},{guest:false},{privacySignal:true},{providerConsent:false},{config:null},{config:{...config,enabled:false}}]){
    const {ads,scripts,effects}=fixture();
    assert.equal(ads.sync(state),true);
    assert.equal(ads.sync({...state,...change}),false);
    ads.revoke();
    assert.equal(ads.sync(state),false);
    assert.deepEqual(effects,["removed","reload"]);assert.equal(scripts.length,1);
  }
});
test("no reload or network request when script not inserted",()=>{
  const {ads,scripts,effects}=fixture(0.75);
  assert.equal(ads.sync(state),false);
  ads.revoke();
  assert.deepEqual(effects,[]);assert.equal(scripts.length,0);
});
