"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import {
  CONFIG_URL, SESSION_URL, PRODUCTION_ORIGIN, allowsDisclosure, attemptSelection,
  guestFromSession, storedAdvertisingConsent, validatedConfig, cookieCapStore, type SelectionConfig,
} from "./news-sponsored-policy";

const NOTICE_ID="news-sponsored-selection-notice";
type ConsentBridge={current?:()=>{advertising?:boolean}|null};
type NexoWindow=Window & {nexoConsent?:ConsentBridge};
type Settings={config:SelectionConfig|null;guest:boolean;checkedAt:number};
const CLOSED:Settings={config:null,guest:false,checkedAt:0};
const CONFIG_MAX_AGE=5*60*1000;

function consentAllowed():boolean {
  // Both the current shared consent state and actual domain consent must be affirmative.
  try {
    return (window as NexoWindow).nexoConsent?.current?.()?.advertising===true &&
      storedAdvertisingConsent(document.cookie);
  } catch {return false;}
}
function privacySignal():boolean {
  return (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true;
}
type AdContext={notice:boolean;select:(event:MouseEvent<HTMLAnchorElement>)=>void};
const AdsContext=createContext<AdContext>({notice:false,select:()=>{}});
async function readJson(url:string,signal:AbortSignal,credentials:"omit"|"include"):Promise<unknown>{
  const response=await fetch(url,{method:"GET",credentials,mode:"cors",cache:"no-store",signal,headers:{Accept:"application/json"}});
  if(!response.ok) throw new Error("No se pudo comprobar la configuración publicitaria");
  return response.json();
}
export function NewsSponsoredProvider({children}:{children:ReactNode}) {
  const verified=useRef<Settings>(CLOSED);
  const [notice,setNotice]=useState(false);
  // Synchronize from the shared cookie-consent service. An unavailable or unsigned
  // session response never permits ads for a possibly ad-free account.
  useEffect(()=>{
    if(location.origin!==PRODUCTION_ORIGIN)return;
    let controller:AbortController|null=null;
    let disposed=false;
    const refresh=async()=>{
      controller?.abort();
      verified.current=CLOSED;
      setNotice(false);
      if(disposed||!consentAllowed()||privacySignal())return;
      const nextController=new AbortController();
      controller=nextController;
      try {
        // Separate public config from account check; only a confirmed guest is eligible.
        const [rawConfig,rawSession]=await Promise.all([
          readJson(CONFIG_URL,nextController.signal,"omit"),
          readJson(SESSION_URL,nextController.signal,"include"),
        ]);
        if(disposed||nextController.signal.aborted||controller!==nextController)return;
        const config=validatedConfig(rawConfig);
        const guest=guestFromSession(rawSession);
        const allowed=allowsDisclosure({origin:location.origin,config,guest,advertisingConsent:consentAllowed(),privacySignal:privacySignal()});
        verified.current={config,guest,checkedAt:Date.now()};
        setNotice(allowed);
      } catch {
        if(!disposed && controller===nextController) {verified.current=CLOSED;setNotice(false);}
      }
    };
    const refreshOnVisible=()=>{if(document.visibilityState==="visible") void refresh();};
    document.addEventListener("nexo:consent-change",refresh);
    window.addEventListener("focus",refresh);
    window.addEventListener("pageshow",refresh);
    document.addEventListener("visibilitychange",refreshOnVisible);
    void refresh();
    return ()=>{
      disposed=true;controller?.abort();verified.current=CLOSED;
      document.removeEventListener("nexo:consent-change",refresh);
      window.removeEventListener("focus",refresh);
      window.removeEventListener("pageshow",refresh);
      document.removeEventListener("visibilitychange",refreshOnVisible);
    };
  },[]);
  const select=useCallback((event:MouseEvent<HTMLAnchorElement>)=>{
    const settings=verified.current;
    const now=Date.now();
    // Never act on an old, not-yet-refreshed, or superseded config/session snapshot.
    if(!notice||!settings.checkedAt||now<settings.checkedAt||now-settings.checkedAt>CONFIG_MAX_AGE)return;
    const link=event.currentTarget;
    const disclosure=document.getElementById(NOTICE_ID);
    try {
      attemptSelection({
        origin:location.origin,config:settings.config,guest:settings.guest,
        advertisingConsent:consentAllowed(),privacySignal:privacySignal(),
        disclosurePresent:!!disclosure && !disclosure.hidden && link.getAttribute("aria-describedby")===NOTICE_ID,
        gesture:event.nativeEvent,
        link:{href:link.href,target:link.target,download:link.hasAttribute("download")},
        store:{getItem:key=>window.localStorage.getItem(key),setItem:(key,value)=>window.localStorage.setItem(key,value)},
        sharedStore:cookieCapStore(document),now,random:Math.random,
        openOffer:(url,target,features)=>window.open(url,target,features),
      });
    } catch {/* Browser storage can be disabled; continue reading normally. */}
    // Intentionally do not preventDefault, manipulate focus, or navigate another tab.
  },[notice]);
  return <AdsContext.Provider value={{notice,select}}>{children}</AdsContext.Provider>;
}

export function NewsSponsoredNotice(){
  const {notice}=useContext(AdsContext);
  if(!notice) return null;
  return <aside id={NOTICE_ID} className="news-sponsored-disclosure" role="note"><strong>Publicidad</strong><span>Al continuar se abre una oferta publicitaria en otra pestaña cuando corresponde por frecuencia. El artículo permanece en esta pestaña.</span></aside>;
}
export function NewsSponsoredHint(){
  const {notice}=useContext(AdsContext);
  return notice?<small className="news-sponsored-hint">Publicidad: puede abrir otra pestaña.</small>:null;
}
export function ArticleLink({children,...props}:AnchorHTMLAttributes<HTMLAnchorElement>){
  const {notice,select}=useContext(AdsContext);
  return <a {...props} aria-describedby={notice?NOTICE_ID:props["aria-describedby"]} onClick={select}>{children}</a>;
}
