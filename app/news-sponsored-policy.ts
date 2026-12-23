export const CONFIG_URL="https://games.nexodistrito.lat/api/ads/direct-selection-config";
export const SESSION_URL="https://nexodistrito.lat/identity/ecosystem-session/";
export const PRODUCTION_ORIGIN="https://news.nexodistrito.lat";
export const MONETAG_ZONE="12550755";
export const MONETAG_SCRIPT="https://al5sm.com/tag.min.js";

export type SelectionConfig={enabled:boolean;monetagWeight:number;adsterraWeight:number;cooldownMinutes:number};
type Eligibility={
  origin:string;pathname:string;topLevel:boolean;
  config:SelectionConfig|null;advertisingConsent:boolean;privacySignal:boolean;guest:boolean;providerConsent:boolean;
};

export function validatedConfig(value:unknown):SelectionConfig|null {
  if(!value || typeof value!=="object") return null;
  const data=value as Record<string,unknown>;
  const integer=(x:unknown,min:number,max:number):x is number=>
    typeof x==="number" && Number.isInteger(x) && x>=min && x<=max;
  if(typeof data.enabled!=="boolean" ||
    !integer(data.monetagWeight,0,100) ||
    !integer(data.adsterraWeight,0,100) ||
    data.monetagWeight+data.adsterraWeight!==100 ||
    !integer(data.cooldownMinutes,0,1440)) return null;
  return {enabled:data.enabled,monetagWeight:data.monetagWeight,adsterraWeight:data.adsterraWeight,cooldownMinutes:data.cooldownMinutes};
}
export function guestFromSession(value:unknown):boolean {
  return Boolean(value && typeof value==="object" && (value as {signedIn?:unknown}).signedIn===false);
}
export function storedAdvertisingConsent(cookies:string):boolean {
  try {
    const rows=cookies.split(";").map(value=>value.trim()).filter(value=>value.startsWith("nexo_consent_v1="));
    if(rows.length!==1) return false; // conflicting/unknown values fail closed
    const data=JSON.parse(decodeURIComponent(rows[0].slice("nexo_consent_v1=".length)));
    return data?.version===1 && data.advertising===true && typeof data.analytics==="boolean";
  } catch {return false;}
}

export function allowsPopunder(state:Eligibility,sample:number):boolean {
  const config=validatedConfig(state.config);
  return state.origin===PRODUCTION_ORIGIN &&
    (state.pathname==="/" || /^\/articulo\/[a-z0-9-]+\/?$/.test(state.pathname)) &&
    state.topLevel===true && state.advertisingConsent===true && state.privacySignal===false &&
    state.guest===true && state.providerConsent===true && config?.enabled===true &&
    Number.isFinite(sample) && sample>=0 && sample<1 && sample*100<config.monetagWeight;
}

// One official provider per eligible document. Adsterra has not supplied a
// News-specific Popunder code, so its reserved share remains unmonetized here.
// Provider, not the article link, owns interaction and frequency.
export function createNewsPopunderController(document:Document,reload:()=>void,random:()=>number=Math.random) {
  const sample=random();
  let script:HTMLScriptElement|null=null;
  let revoked=false;
  function revoke() {
    if(!script || revoked) return;
    revoked=true;
    script.remove();
    // Removing an executed external script cannot remove listeners it installed.
    reload();
  }
  function sync(state:Eligibility):boolean {
    if(!allowsPopunder(state,sample)) {revoke();return false;}
    if(revoked)return false;
    if(script)return true;
    // Use the official supplied zone and provider URL unchanged; head placement
    // follows the provider's OnClick insertion guide, after explicit consent.
    try {
      const tag=document.createElement("script");
      tag.dataset.zone=MONETAG_ZONE;
      tag.src=MONETAG_SCRIPT;
      script=tag;
      document.head.appendChild(tag);
      return true;
    } catch {script=null;return false;}
  }
  return {sync,revoke};
}
