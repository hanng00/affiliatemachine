export { initGA4, type GA4Config } from "./ga4";
export { initGTM, GTMNoScript, type GTMConfig } from "./gtm";
export { initAnalytics } from "./init";
export {
  initConsentDefaults,
  getStoredConsent,
  setConsent,
  type ConsentChoice,
} from "./consent";
export { ConsentBanner } from "./ConsentBanner";
export {
  trackEvent,
  trackAffiliateClick,
  trackActivation,
  trackActivationOnce,
  trackLead,
  buildSubId,
  appendSubId,
  type AnalyticsEvent,
  type AffiliateClickEvent,
  type ActivationEvent,
  type LeadEvent,
} from "./events";
export { useTrackClick } from "./hooks/useTrackClick";
export { useTrackActivation } from "./hooks/useTrackActivation";
