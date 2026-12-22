export const CONFIG_URL="https://games.nexodistrito.lat/api/ads/direct-selection-config";
export const SESSION_URL="https://nexodistrito.lat/identity/ecosystem-session/";
export const CAP_KEY="nexo-sponsored-last-click-v1";
export const CAP_COOKIE="nexo_sponsored_last_click_v1";
export const PRODUCTION_ORIGIN="https://news.nexodistrito.lat";
export const MONETAG_URL="https://uplcm.com/4/12544402";
export const ADSTERRA_URL="https://araplhn.org/4/3658eebb52716bc6d4ec9a9966de9923";

export type SelectionConfig={enabled:boolean;monetagWeight:number;adsterraWeight:number;cooldownMinutes:number};
type Eligibility={
  origin:string;
  config:SelectionConfig|null;
  advertisingConsent:boolean;
  privacySignal:boolean;
  guest:boolean;
  disclosurePresent:boolean;
};
type Gesture={
  isTrusted:boolean;
  button:number;
  detail:number;
  defaultPrevented:boolean;
  altKey:boolean;
  ctrlKey:boolean;
  metaKey:boolean;
  shiftKey:boolean;
};
type LinkSelection={href:string;target:string;download:boolean};
export type CapStore={getItem(key:string):string|null;setItem(key:string,value:string):void};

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
export function allowsDisclosure(state:Omit<Eligibility,"disclosurePresent">):boolean {
  return state.origin===PRODUCTION_ORIGIN && validatedConfig(state.config)?.enabled===true &&
    state.advertisingConsent && !state.privacySignal && state.guest;
}
export function validGesture(gesture:Gesture):boolean {
  return gesture.isTrusted===true && gesture.button===0 && gesture.detail>0 &&
    !gesture.defaultPrevented && !gesture.altKey && !gesture.ctrlKey &&
    !gesture.metaKey && !gesture.shiftKey;
}
export function isArticleLink(link:LinkSelection,origin:string):boolean {
  if((link.target && link.target.toLowerCase()!=="_self") || link.download) return false;
  try {
    const url=new URL(link.href,origin);
    return url.origin===origin && /^\/articulo\/[a-z0-9-]+\/?$/.test(url.pathname);
  } catch {return false;}
}
export function chooseOffer(config:SelectionConfig,random:number):string|null {
  if(!validatedConfig(config) || !config.enabled || !Number.isFinite(random) || random<0 || random>=1) return null;
  return random*100 < config.monetagWeight ? MONETAG_URL : ADSTERRA_URL;
}
export function capAllows(last:string|null,now:number,minutes:number):boolean {
  if(!Number.isSafeInteger(now) || now<0 || !Number.isInteger(minutes) || minutes<0 || minutes>1440) return false;
  if(last===null) return true;
  if(!/^\d+$/.test(last)) return false;
  const timestamp=Number(last);
  if(!Number.isSafeInteger(timestamp) || timestamp<0 || timestamp>now) return false;
  return now-timestamp>=minutes*60000;
}
export function readCapCookie(cookies:string):string|null {
  const rows=cookies.split(";").map(value=>value.trim()).filter(value=>value.startsWith(CAP_COOKIE+"="));
  if(rows.length===0)return null;
  if(rows.length>1)return "conflict"; // malformed/ambiguous timestamp fails closed
  return rows[0].slice(CAP_COOKIE.length+1);
}
export function cookieCapStore(doc:{cookie:string}):CapStore {
  return {
    getItem:()=>readCapCookie(doc.cookie),
    setItem:(_key,value)=>{
      doc.cookie=CAP_COOKIE+"="+value+"; Domain=nexodistrito.lat; Path=/; Secure; SameSite=Lax; Max-Age=86400";
      if(readCapCookie(doc.cookie)!==value)throw new Error("Could not set cross-domain frequency cap");
    },
  };
}
export function attemptSelection(input:Eligibility & {
  gesture:Gesture;link:LinkSelection;store:CapStore;sharedStore?:CapStore;now:number;random:()=>number;
  openOffer:(url:string,target:string,features:string)=>unknown;
}):boolean {
  // Native article navigation must remain untouched. All errors skip extra advertising.
  if(!input.disclosurePresent || !allowsDisclosure(input) || !validGesture(input.gesture) ||
    !isArticleLink(input.link,input.origin) || !input.config) return false;
  try {
    const stores=[input.sharedStore,input.store].filter((store):store is CapStore=>Boolean(store));
    const readable:CapStore[]=[];
    for(const store of stores) {
      try {
        const last=store.getItem(CAP_KEY);
        // Both cap stores must permit the click; a more recent timestamp always wins.
        if(!capAllows(last,input.now,input.config.cooldownMinutes))return false;
        readable.push(store);
      } catch {/* Another store can still enforce the cap. */}
    }
    if(!readable.length && input.config.cooldownMinutes>0)return false;
    const offer=chooseOffer(input.config,input.random());
    if(!offer) return false;
    // Record the attempt before opening: don't retry if the browser blocks the tab.
    // The non-identifying shared cookie caps all Nexo subdomains; local storage
    // remains a fallback. If neither can persist, honor the nonzero cap and skip.
    let written=false;
    for(const store of readable) {
      try {store.setItem(CAP_KEY,String(input.now));written=true;} catch {/* try the other cap store */}
    }
    if(!written && input.config.cooldownMinutes>0)return false;
    input.openOffer(offer,"_blank","noopener,noreferrer");
    return true;
  } catch {return false;}
}
