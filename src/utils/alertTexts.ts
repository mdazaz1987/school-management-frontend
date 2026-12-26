import { AlertChannel, AlertKind } from '../services/alertService';

/** The texts to have approved. {1}, {2} and so on are filled in by the server, in this order. */
const TEXTS: Record<'en' | 'hi', Record<AlertKind, string>> = {
  en: {
    ABSENCE: 'Message from {school}: {1} of class {2} was marked absent on {3}. Please contact the school if this is not correct.',
    FEE: 'Message from {school}: a school fee of {1} is still to be paid. Amount: {2}, due date: {3}. Please ignore this message if you have already paid.',
    RESULT: 'Message from {school}: the results of {1} for {2} are now in the school app. Please sign in to see the marks.',
  },
  hi: {
    ABSENCE: '{school} की ओर से सूचना: {1}, कक्षा {2}, दिनांक {3} को अनुपस्थित रहे। यदि यह सही नहीं है तो कृपया स्कूल से संपर्क करें।',
    FEE: '{school} की ओर से सूचना: {1} की स्कूल फीस अभी बाकी है। राशि: {2}, अंतिम तिथि: {3}। यदि आप भुगतान कर चुके हैं तो कृपया इस संदेश पर ध्यान न दें।',
    RESULT: '{school} की ओर से सूचना: {1} का परिणाम, परीक्षा {2}, अब स्कूल ऐप में उपलब्ध है। अंक देखने के लिए कृपया लॉग इन करें।',
  },
};

export type AlertLanguage = keyof typeof TEXTS;

/** The text the way the provider wants it entered: {{1}} for WhatsApp, ##var1## for MSG91. */
export function alertText(kind: AlertKind, channel: AlertChannel, language: AlertLanguage, school: string): string {
  return TEXTS[language][kind]
    .replace(/\{(\d)\}/g, (_, n) => (channel === 'SMS' ? `##var${n}##` : `{{${n}}}`))
    .replace('{school}', () => school);
}
