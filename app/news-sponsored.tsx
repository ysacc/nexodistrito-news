"use client";
import { useEffect } from "react";
import {
  CONFIG_URL, SESSION_URL, PRODUCTION_ORIGIN, createNewsPopunderController,
  guestFromSession, storedAdvertisingConsent, validatedConfig,
} from "./news-sponsored-policy";

type ConsentBridge={current?:()=>{advertising?:boolean}|null};
type TcfData={listenerId?:number;gdprApplies?:boolean;eventStatus?:string};
type NexoWindow=Window & {
  nexoConsent?:ConsentBridge;
  __tcfapi?:(command:string,version:number,callback:(data:TcfData,success:boolean)=>void,parameter?:number)=>void;
};

function consentAllowed():boolean {
  try {
    return (window as NexoWindow).nexoConsent?.current?.()?.advertising===true &&
      storedAdvertisingConsent(document.cookie);
  } catch {return false;}
}
function privacySignal():boolean {
  return (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true;
}
function permittedContext():boolean {
  return location.origin===PRODUCTION_ORIGIN && window.top===window.self &&
    (location.pathname==="/" || /^\/articulo\/[a-z0-9-]+\/?$/.test(location.pathname)) &&
    consentAllowed() && !privacySignal();
}
async function providerConsent():Promise<boolean>{
  const api=(window as NexoWindow).__tcfapi;
  // Nexo's shared advertising category authorizes this provider when there is
  // no TCF bridge. If one exists, do not assume a vendor consent ID.
  if(typeof api!=="function")return true;
  return new Promise(resolve=>{
    let done=false, listenerId:number|undefined;
    const finish=(value:boolean)=>{
      if(done)return;
      done=true;clearTimeout(timeout);
      if(listenerId!==undefined)try {api("removeEventListener",2,()=>{},listenerId);}catch {}
      resolve(value);
    };
    const timeout=setTimeout(()=>finish(false),2000);
    try {
      api("addEventListener",2,(data,success)=>{
        listenerId=data?.listenerId;
        if(done){if(listenerId!==undefined)try {api("removeEventListener",2,()=>{},listenerId);}catch {}return;}
        if(success && ["tcloaded","useractioncomplete"].includes(data?.eventStatus??""))finish(data?.gdprApplies===false);
      });
    } catch {finish(false);}
  });
}
async function readJson(url:string,signal:AbortSignal,credentials:"omit"|"include"):Promise<unknown>{
  const response=await fetch(url,{method:"GET",credentials,mode:"cors",cache:"no-store",signal,headers:{Accept:"application/json"}});
  if(!response.ok) throw new Error("No se pudo comprobar la configuración publicitaria");
  return response.json();
}
export function NewsPopunder(){
  useEffect(()=>{
    if(location.origin!==PRODUCTION_ORIGIN || window.top!==window.self)return;
    const ads=createNewsPopunderController(document,()=>location.reload());
    let controller:AbortController|null=null;
    let disposed=false;
    let checkedAt=0;
    const refresh=async()=>{
      controller?.abort();
      if(disposed||!permittedContext()){ads.revoke();return;}
      const next=new AbortController();
      controller=next;
      const timeout=setTimeout(()=>next.abort(),5000);
      try {
        const [rawConfig,rawSession,providerAllowed]=await Promise.all([
          readJson(CONFIG_URL,next.signal,"omit"),
          readJson(SESSION_URL,next.signal,"include"),
          providerConsent(),
        ]);
        if(disposed||controller!==next)return;
        if(next.signal.aborted){ads.revoke();return;}
        checkedAt=Date.now();
        ads.sync({
          origin:location.origin,pathname:location.pathname,topLevel:window.top===window.self,
          config:validatedConfig(rawConfig),guest:guestFromSession(rawSession),
          advertisingConsent:consentAllowed(),privacySignal:privacySignal(),providerConsent:providerAllowed
        });
      } catch {
        if(!disposed && controller===next)ads.revoke();
      } finally {clearTimeout(timeout);}
    };
    const refreshOnVisible=()=>{if(document.visibilityState==="visible") void refresh();};
    const check=()=>{
      if(!permittedContext()){controller?.abort();ads.revoke();return;}
      if(checkedAt && Date.now()-checkedAt>5*60*1000)void refresh();
    };
    document.addEventListener("nexo:consent-change",refresh);
    window.addEventListener("focus",refresh);
    window.addEventListener("pageshow",refresh);
    document.addEventListener("visibilitychange",refreshOnVisible);
    // Recheck changed administrative/session state while a tab sits open.
    const timer=setInterval(check,30_000);
    void refresh();
    return ()=>{
      disposed=true;controller?.abort();clearInterval(timer);
      document.removeEventListener("nexo:consent-change",refresh);
      window.removeEventListener("focus",refresh);
      window.removeEventListener("pageshow",refresh);
      document.removeEventListener("visibilitychange",refreshOnVisible);
      ads.revoke();
    };
  },[]);
  return null;
}
