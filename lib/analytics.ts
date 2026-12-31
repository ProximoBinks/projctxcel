/**
 * Sections that never get tracking tags. They are private, gain nothing from ad
 * or analytics tags, and some of their URLs carry one-time tokens
 * (/student/reset-password?token=...) that must not reach Google or Meta.
 */
export const UNTRACKED = ["/student", "/tutor", "/admin"];

export const isUntracked = (pathname: string) =>
  UNTRACKED.some((section) => pathname === section || pathname.startsWith(`${section}/`));

/**
 * Meta's standard pixel stub, minus the script tag: defines `fbq`, which queues
 * calls until fbevents.js arrives and replays them, then queues init and
 * PageView. Runs inline in <head> so `fbq` exists before any page code. Skips
 * the private sections entirely.
 */
export function metaPixelStub(pixelId: string) {
  const sections = JSON.stringify(UNTRACKED);
  return `(function(w,p){if(${sections}.some(function(s){return p===s||p.indexOf(s+"/")===0}))return;
if(w.fbq)return;var n=w.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!w._fbq)w._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];
n("init",${JSON.stringify(pixelId)});n("track","PageView")})(window,location.pathname)`;
}
