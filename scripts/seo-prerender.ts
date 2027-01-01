import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { VALID_PATHS } from "../src/routes";
import { generateEliteMetadata, canonicalMap, getCityNameFromPath } from "../src/utils/seoHelpers";
import { heroForRoute } from "../src/constants/heroImages";

console.log("\n==================================================");
console.log("🚀 STARTING STATIC SEO PRE-RENDERING ENGINE (PHASE C)");
console.log("==================================================");

const currentFilename = typeof import.meta !== "undefined" && import.meta.url
  ? fileURLToPath(import.meta.url)
  : (typeof __filename !== "undefined" ? __filename : "");

const currentDirname = typeof import.meta !== "undefined" && import.meta.url
  ? path.dirname(currentFilename)
  : (typeof __dirname !== "undefined" ? __dirname : "");

const distPath = path.join(process.cwd(), "dist");
const templatePath = path.join(distPath, "index.html");

if (!fs.existsSync(templatePath)) {
  console.error("❌ ERROR: dist/index.html not found! Please run 'vite build' before running pre-renderer.");
  process.exit(1);
}

const template = fs.readFileSync(templatePath, "utf8");

// DFW Coordinates Mapping
const serverCityCoordinates: Record<string, { lat: number; lng: number; zip: string }> = {
  'Dallas': { lat: 32.7767, lng: -96.7970, zip: '75201' },
  'Fort Worth': { lat: 32.7555, lng: -97.3308, zip: '76102' },
  'Arlington': { lat: 32.7357, lng: -97.1081, zip: '76010' },
  'Plano': { lat: 33.0198, lng: -96.6989, zip: '75074' },
  'Garland': { lat: 32.9126, lng: -96.6389, zip: '75040' },
  'Irving': { lat: 32.8140, lng: -96.9489, zip: '75060' },
  'Grand Prairie': { lat: 32.7460, lng: -96.9978, zip: '75050' },
  'McKinney': { lat: 33.1972, lng: -96.6398, zip: '75069' },
  'Frisco': { lat: 33.1507, lng: -96.8236, zip: '75034' },
  'Carrollton': { lat: 32.9746, lng: -96.8903, zip: '75006' },
  'Denton': { lat: 33.2148, lng: -97.1331, zip: '76201' },
  'Richardson': { lat: 32.9483, lng: -96.7299, zip: '75080' },
  'Lewisville': { lat: 33.0462, lng: -96.9942, zip: '75057' },
  'Allen': { lat: 33.1032, lng: -96.6706, zip: '75002' },
  'Mesquite': { lat: 32.7668, lng: -96.5992, zip: '75149' },
  'Flower Mound': { lat: 33.0146, lng: -97.0970, zip: '75028' },
  'North Richland Hills': { lat: 32.8343, lng: -97.2292, zip: '76180' },
  'Mansfield': { lat: 32.5632, lng: -97.1417, zip: '76063' },
  'Rowlett': { lat: 32.9029, lng: -96.5358, zip: '75088' },
  'Southlake': { lat: 32.9412, lng: -97.1342, zip: '76092' },
  'Grapevine': { lat: 32.9343, lng: -97.0781, zip: '76051' },
  'Bedford': { lat: 32.8440, lng: -97.1431, zip: '76021' },
  'Euless': { lat: 32.8371, lng: -97.0820, zip: '76039' },
  'Hurst': { lat: 32.8235, lng: -97.1706, zip: '76053' },
  'Burleson': { lat: 32.5421, lng: -97.3208, zip: '76028' },
  'Weatherford': { lat: 32.7593, lng: -97.7972, zip: '76086' },
  'Cleburne': { lat: 32.3476, lng: -97.3867, zip: '76031' },
  'Waxahachie': { lat: 32.3865, lng: -96.8483, zip: '75165' }
};

// Sitemap routes (125 indexable URLs) — used to build the HTML-sitemap
// prerender directory so every indexable page is reachable by internal links.
let SITEMAP_ROUTES: string[] = [];
try {
  SITEMAP_ROUTES = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'known-routes.json'), 'utf8'));
} catch { SITEMAP_ROUTES = []; }

function getServerCityName(pathStr: string): string {
  return getCityNameFromPath(pathStr);
}

/**
 * Batch 1 (2026-12-31 indexing diagnosis): page-specific H1 overrides for every
 * page whose H1 was produced by the slug-template fallback (81 URLs), plus the
 * duplicate-H1 groups (cloud cluster x5, /products vs /zultys-ip-phones,
 * /zultys-vs-competitors vs /zultys-vs-dfw-local-telecoms, Fort Worth trio).
 * Real city pages keep their sensible service + city H1 from the city branch
 * (unique per city, no artifact). Every H1 across the sitemap is unique after
 * these overrides; none contains a template artifact (non-city slug + ", TX",
 * doubled brand phrase, or truncation).
 */
const ROUTE_H1_OVERRIDES: Record<string, string> = {
  // Pattern A — garbled "Fort Worth Zultys <Topic>, TX" pages
  '/fort-worth-zultys-contact-center': 'Zultys Contact Center Solutions for DFW Businesses',
  '/fort-worth-zultys-education': 'Zultys Phone Systems for Education in Fort Worth',
  '/fort-worth-zultys-enterprise': 'Zultys Phone Systems for Enterprise Businesses in Fort Worth',
  '/fort-worth-zultys-healthcare': 'Zultys Phone Systems for Healthcare in Fort Worth',
  '/fort-worth-zultys-hybrid': 'Zultys Hybrid Phone Systems for DFW Businesses',
  '/fort-worth-zultys-mobile-zac': 'Zultys Advanced Communicator (ZAC) Mobile App',
  '/fort-worth-zultys-multi-location': 'Zultys Phone Systems for Multi-Location Businesses in Fort Worth',
  '/fort-worth-zultys-mxconference': 'Zultys MXconference Multi-Party Video & Web Collaboration',
  '/fort-worth-zultys-mxmobile': 'Zultys MXmobile Unified Communications Smartphone App',
  '/fort-worth-zultys-on-premise': 'Zultys On-Premise Phone Systems for DFW Businesses',
  '/fort-worth-zultys-phone-system-small-business': 'Zultys Small Business Phone Systems in Fort Worth',
  '/fort-worth-zultys-professional-services': 'Zultys Phone Systems for Professional Services in Fort Worth',
  '/fort-worth-zultys-real-estate': 'Zultys Phone Systems for Real Estate in Fort Worth',
  '/fort-worth-zultys-retail-automotive': 'Zultys Phone Systems for Retail & Automotive in Fort Worth',
  '/fort-worth-zultys-small-business': 'Zultys Phone Systems for Small Businesses in Fort Worth',
  '/fort-worth-zultys-training': 'Zultys Staff & Administrator Training in Fort Worth',
  '/fort-worth-zultys-video-conferencing-system': 'Zultys Video Conferencing Systems for DFW Businesses',
  '/fort-worth-zultys-z23g-phone': 'Zultys Z23G Enterprise IP Phone',
  '/fort-worth-zultys-zac': 'Zultys Advanced Communicator (ZAC) Unified Client',
  // Pattern B — non-city pages that wore a slug as a "city"
  '/blog': 'Zultys VoIP Blog & Telecom Insights',
  '/blog/how-to-optimize-your-office-network-for-voip-performance': 'How to Optimize Your Office Network for VoIP Performance',
  '/blog/why-zultys-is-the-best-choice-for-dfw-small-businesses': 'Why Zultys Is the Best Choice for DFW Small Businesses',
  '/blog/on-premise-vs-cloud-which-zultys-deployment-is-right-for-you': 'On-Premise vs. Cloud: Which Zultys Deployment Is Right for You?',
  '/case-studies': 'Zultys Case Studies & Client Success Stories',
  '/case-studies/healthcare-zultys-migration-dallas': 'Healthcare Zultys Migration in Dallas — Case Study',
  '/certifications-awards': 'Zultys Partner Certifications & Awards',
  '/collin-county-voip-systems': 'Zultys VoIP Phone Systems in Collin County, TX',
  '/hipaa-compliant-voip': 'HIPAA-Compliant VoIP Phone Systems',
  '/our-team': 'Meet the DFW Business Communications Team',
  '/privacy': 'Privacy Policy',
  '/remote-work-solutions': 'Zultys Remote & Hybrid Work Phone Solutions',
  '/sitemap.html': 'Dallas Fort Worth Zultys Sitemap',
  '/terms': 'Terms of Service',
  '/voip-glossary': 'VoIP & Business Phone Glossary',
  '/voip-security-encryption': 'VoIP Security & Encryption for Business Phone Systems',
  '/zultys-crm-integration-guide': 'Zultys CRM Integration Guide',
  '/zultys-for-education': 'Zultys Phone Systems for Education',
  '/zultys-for-financial-services': 'Zultys Phone Systems for Financial Services',
  '/zultys-for-hospitality': 'Zultys Phone Systems for Hospitality',
  '/zultys-for-legal-firms': 'Zultys Phone Systems for Legal Firms',
  '/zultys-for-manufacturing-logistics': 'Zultys Phone Systems for Manufacturing & Logistics',
  '/zultys-for-non-profits': 'Zultys Phone Systems for Non-Profits',
  '/zultys-for-real-estate': 'Zultys Phone Systems for Real Estate',
  '/zultys-for-retail': 'Zultys Phone Systems for Retail',
  '/zultys-migration-guide-dfw': 'Zultys Migration Guide for DFW Businesses',
  '/zultys-support': 'Zultys Support & Troubleshooting in DFW',
  '/zultys-user-guides': 'Zultys User Guides & Manuals',
  // Fort Worth trio — differentiate the two that shared the keeper's H1
  // (/fort-worth-zultys-business-phone-systems keeps "Zultys Business Phone Systems in Fort Worth, TX")
  '/fort-worth-zultys-systems': 'Zultys Phone Systems in Fort Worth, TX',
  '/fort-worth-zultys-voip-phone-system': 'Zultys VoIP Phone System in Fort Worth, TX',
  // Cloud cluster — differentiate from /zultys-cloud-services' H1
  '/fort-worth-zultys-cloud-services': 'Zultys Cloud Phone Services in Fort Worth, TX',
  '/fort-worth-zultys-cloud-phone-system': 'Zultys Cloud Phone System in Fort Worth, TX',
  '/dallas-zultys-cloud-phones': 'Zultys Cloud Phone System in Dallas, TX',
  // /products keeps "Zultys IP Phones & Communications Hardware"
  '/zultys-ip-phones': 'Zultys IP Phones for DFW Businesses',
  // /zultys-vs-competitors keeps "Zultys vs Competitors"
  '/zultys-vs-dfw-local-telecoms': 'Zultys vs DFW Local Telecom Providers'
};

/**
 * Content-depth batch (2027-01-01): Read more / Read less folding for the four
 * long core pages (Leroy's standing rule, Dec 31, 2026 — all sites).
 *
 * Visual collapse ONLY: folded sections stay in the initial HTML byte-for-byte
 * as served before this batch; nothing is removed from the DOM, truncated, or
 * loaded on click, so Google/AI crawlers receive the complete text. The value
 * is how many leading deep-content blocks (each starts with an <h2>) stay
 * fully visible before the folded ones: hero, intro, key offer and CTAs are
 * always outside the deep content and always visible; on /zultys-pricing the
 * cost-factor block (block 2) also stays visible per the rule's
 * meat-and-potatoes clause.
 */
const FOLD_TARGET_ROUTES: Record<string, number> = {
  '/zultys-cloud-services': 1,
  '/fort-worth-zultys-cloud-services': 1,
  '/fort-worth-zultys-installation': 1,
  '/zultys-pricing': 2,
  '/fort-worth-zultys-support': 1,
  '/zultys-support': 1,
};

/**
 * Page-specific FAQs for the same four pages, rendered ahead of the shared
 * generic FAQ set (which is unchanged). Every answer restates facts already
 * published on that same page in the Dec 30 pass — no new claims, numbers,
 * or promises were introduced.
 */
const PAGE_SPECIFIC_FAQS: Record<string, { q: string; a: string }[]> = {
  '/zultys-cloud-services': [
    {
      q: 'What happens to our calls if our office internet goes down?',
      a: 'A Zultys cloud system is designed with native survivability and automatic carrier failover. If local internet service is interrupted, calls automatically reroute to cellular endpoints, remote sites, or backup trunk lines, and staff stay reachable on the MXmobile app — which is why we check your bandwidth, router, switching, and voice prioritization (QoS) before any migration.',
    },
    {
      q: 'Can our staff work from home on the same phone system?',
      a: 'Yes. Your desk phones, the ZAC desktop application, and the MXmobile smartphone app all connect to the same cloud system over the internet, so an employee at a desk in Fort Worth, a second office, or a home office works from the same extension list, the same auto-attendant, and the same voicemail.',
    },
  ],
  '/fort-worth-zultys-installation': [
    {
      q: 'Will our phones be down while you switch us to the new system?',
      a: 'No. Your existing numbers are ported on a planned schedule coordinated with your current carrier, the cutover is scheduled around your business hours, and the new system is built and tested in parallel — your team is never left without working phones while we switch over.',
    },
    {
      q: 'Is staff training included with installation?',
      a: 'Yes. We train your staff on transferring, conferencing, voicemail, and the ZAC and MXmobile apps before we leave, and we stay available after go-live for the adjustments every office needs in the first weeks — a ring group changed, an auto-attendant greeting re-recorded, a new hire added.',
    },
  ],
  '/zultys-pricing': [
    {
      q: 'Why is there no flat price listed for a Zultys phone system?',
      a: 'Two businesses with the same headcount can need very different systems — one needs basic desk phones and a single auto-attendant, the other needs call recording, a contact center, and phones in three locations. Publishing a single price for both would mislead one of them, so this page explains exactly what a quote is built from instead.',
    },
    {
      q: 'Is the quote itemized, and are one-time and monthly costs separated?',
      a: 'Yes. Every quote lists your users and extensions, the deployment model, every phone and piece of hardware by model, licensing and features selected, installation and porting scope, training, and the support arrangement — each as its own line, with one-time and recurring amounts separated. If something is not included, the quote says so.',
    },
  ],
  '/fort-worth-zultys-support': [
    {
      q: 'Can you support a Zultys system that another company installed?',
      a: 'Yes. DFW Business Communications supports the Zultys systems we install — and Zultys systems installed by others — for businesses across Dallas-Fort Worth. If your system was installed by another provider and you are not getting answers, we can evaluate it, starting with a free VoIP site audit.',
    },
    {
      q: 'How do we reach support outside office hours?',
      a: 'Our office hours are Monday–Friday, 8 AM–5 PM, and existing clients have 24/7 emergency support for system-down problems. During office hours, call (817) 231-2962, email info@dallasfortworthzultys.com, or send the form on our contact page — telling us your system model, how many users are affected, and when the problem started helps us resolve most issues on the first contact.',
    },
  ],
};

// Route twins that render the same React page get the same page FAQs.
PAGE_SPECIFIC_FAQS['/fort-worth-zultys-cloud-services'] = PAGE_SPECIFIC_FAQS['/zultys-cloud-services'];
PAGE_SPECIFIC_FAQS['/zultys-support'] = PAGE_SPECIFIC_FAQS['/fort-worth-zultys-support'];

/**
 * Wraps each deep-content block after the first `visibleBlocks` blocks in a
 * Read more / Read less fold: the block's <h2> title stays visible in a
 * header row next to the toggle button; the block body goes into a `hidden`
 * container (still fully present in the served HTML). Pure string surgery —
 * the wrapped text is identical to the unfolded version.
 */
function foldDeepContent(html: string, route: string, visibleBlocks: number): string {
  const slug = route.replace(/^\//, '').replace(/[^a-z0-9]+/g, '-');
  const parts = html.split(/(?=<h2>)/).map((s) => s.trim()).filter(Boolean);
  return parts
    .map((part, i) => {
      if (i < visibleBlocks) return part;
      const m = part.match(/^<h2>([\s\S]*?)<\/h2>([\s\S]*)$/);
      if (!m) return part;
      const id = `${slug}-fold-${i}`;
      return `<div class="rm-fold">
          <div class="rm-fold-head">
            <h2>${m[1]}</h2>
            <button type="button" class="rm-toggle" aria-expanded="false" aria-controls="${id}">Read more</button>
          </div>
          <div class="rm-fold-body" id="${id}" hidden>
            ${m[2].trim()}
          </div>
        </div>`;
    })
    .join('\n      ');
}

/** Toggle styles + behavior for the prerendered folds (fold-target pages only). */
const FOLD_ASSETS = `<style>
        .rm-fold { margin: 0 0 10px 0; }
        .rm-fold-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
        .rm-fold-head h2 { margin: 0; flex: 1 1 260px; }
        .rm-toggle { background: #00a82d; color: #ffffff; border: none; padding: 9px 20px; border-radius: 6px; font-weight: 700; font-size: 14px; cursor: pointer; white-space: nowrap; font-family: inherit; }
        .rm-toggle:hover { background: #008724; }
        .rm-toggle:focus-visible { outline: 3px solid #2563eb; outline-offset: 2px; }
        .rm-toggle::after { content: "\\25BE"; margin-left: 8px; }
        .rm-toggle[aria-expanded="true"]::after { content: "\\25B4"; }
        .rm-fold-body { margin-top: 6px; }
      </style>
      <script>
        document.addEventListener('click', function (e) {
          var b = e.target && e.target.closest ? e.target.closest('.rm-toggle') : null;
          if (!b) return;
          var body = document.getElementById(b.getAttribute('aria-controls'));
          if (!body) return;
          var open = b.getAttribute('aria-expanded') === 'true';
          b.setAttribute('aria-expanded', open ? 'false' : 'true');
          b.firstChild.textContent = open ? 'Read more' : 'Read less';
          if (open) { body.setAttribute('hidden', ''); } else { body.removeAttribute('hidden'); }
        });
      </script>
`;

/**
 * Generates rich, semantic, crawlable HTML inside <div id="root">
 * so every page has an accessible H1, main content, breadcrumbs, nav,
 * internal links, FAQs, and conversion CTAs.
 */
function generatePrerenderBody(route: string, title: string, description: string, cityName: string): string {
  const norm = route.toLowerCase();
  const isHome = norm === '/' || norm === '' || norm === '/index.html';
  
  // 1. Determine exact H1
  let h1 = title.split('|')[0].trim();
  if (ROUTE_H1_OVERRIDES[norm]) {
    h1 = ROUTE_H1_OVERRIDES[norm];
  } else
  if (isHome) {
    h1 = "Business Phone Systems for Dallas–Fort Worth Businesses";
  } else if (norm.includes('pricing')) {
    h1 = "Zultys VoIP & Cloud Phone System Pricing";
  } else if (norm.includes('cloud')) {
    h1 = "Zultys Hosted Cloud Phone System & PBX";
  } else if (norm === '/products' || norm === '/zultys-ip-phones') {
    h1 = "Zultys IP Phones & Communications Hardware";
  } else if (norm === '/solutions') {
    h1 = "Zultys Unified Communications & VoIP Solutions";
  } else if (norm === '/about') {
    h1 = "About DFW Business Communications";
  } else if (norm === '/contact') {
    h1 = "Contact DFW Zultys Phone Experts";
  } else if (norm === '/fort-worth-zultys-installation') {
    h1 = "Zultys Installation & Setup for DFW Businesses";
  } else if (norm === '/fort-worth-zultys-support') {
    h1 = "Zultys Support & Maintenance for DFW Businesses";
  } else if (norm.includes('audit')) {
    h1 = "Free VoIP & Telecom Network Readiness Audit";
  } else if (norm.includes('faq')) {
    h1 = "Frequently Asked Questions About Zultys";
  } else if (norm.includes('-vs-') || norm.includes('compare')) {
    h1 = title.split('|')[0].trim();
  } else if (norm.includes('zip-') || norm.includes('z-2') || norm.includes('mx-') || norm.includes('gateways') || norm.includes('zac')) {
    h1 = title.split('|')[0].trim();
  } else if (cityName && cityName !== 'Dallas-Fort Worth') {
    h1 = `Zultys Business Phone Systems in ${cityName}, TX`;
  }

  // 2. Determine breadcrumbs
  const breadcrumbItems = [
    { label: 'Home', href: '/' }
  ];
  if (!isHome) {
    if (norm.includes('product') || norm.includes('zip-') || norm.includes('z-2') || norm.includes('mx-') || norm.includes('gateways')) {
      breadcrumbItems.push({ label: 'Products & Hardware', href: '/products' });
    } else if (norm.includes('solution') || norm.includes('healthcare') || norm.includes('education') || norm.includes('legal') || norm.includes('financial')) {
      breadcrumbItems.push({ label: 'VoIP Solutions', href: '/solutions' });
    } else if (norm.includes('cloud')) {
      breadcrumbItems.push({ label: 'Cloud Services', href: '/zultys-cloud-services' });
    } else if (cityName !== 'Dallas-Fort Worth') {
      breadcrumbItems.push({ label: 'DFW Service Areas', href: '/solutions' });
    }
    breadcrumbItems.push({ label: h1, href: route });
  }

  // 3. Category contextual text
  let deepContent = '';
  let relatedLinks: { label: string; href: string }[] = [];

  if (isHome) {
    deepContent = `
      <h2>How much does a Zultys business phone system cost in Dallas-Fort Worth?</h2>
      <p><strong>DFW Business Communications designs Zultys cloud, on-premise, and hybrid phone systems for Dallas-Fort Worth businesses of every size. Cloud seats run on a predictable monthly subscription, on-premise MX systems are a one-time hardware investment, and every quote starts with a free on-site network assessment and number-porting plan — call (817) 231-2962.</strong></p>
      <table>
        <thead><tr><th>Decision</th><th>Zultys Cloud</th><th>On-Premise MX / MXvirtual</th><th>Hybrid</th></tr></thead>
        <tbody>
          <tr><td>Where the system runs</td><td>Hosted data centers</td><td>Appliance or virtual server in your office</td><td>On-site system with cloud backup</td></tr>
          <tr><td>Upfront cost</td><td>Lowest — phones and setup</td><td>Higher — hardware purchase</td><td>Hardware plus failover service</td></tr>
          <tr><td>Maintenance</td><td>Included, automatic updates</td><td>Your team or our local engineers</td><td>Shared</td></tr>
          <tr><td>Internet outage</td><td>Calls reroute to mobile apps</td><td>Local calls, intercom and paging keep working</td><td>Automatic failover keeps calls flowing</td></tr>
          <tr><td>Best for</td><td>Remote teams and fast growth</td><td>Control, ownership and survivability</td><td>Mission-critical multi-site offices</td></tr>
        </tbody>
      </table>
      <p>DFW Business Communications is a local Zultys partner and telecom provider serving businesses across Dallas, Fort Worth, Arlington, Plano, Frisco, Irving, and the surrounding North Texas metroplex. We specialize in designing, deploying, and maintaining resilient all-in-one unified communications (UCaaS), hybrid IP-PBX systems, SIP trunking, and cloud-hosted telecommunications architectures tailored specifically for demanding business environments.</p>
      <p>Modern organizations need communications systems that combine high-fidelity HD voice, enterprise call routing, integrated video conferencing, contact center reporting, and robust mobility through Zultys Advanced Communicator (ZAC) and MXmobile smartphone applications. Whether you operate a single corporate headquarters or manage a decentralized workforce across multiple commercial facilities, our local engineers handle planned number porting, carrier coordination, custom dial plan programming, and on-site staff training.</p>
      <p>Unlike national VoIP aggregators who route support calls to remote call centers, DFW Business Communications delivers local, on-site technician support across Dallas-Fort Worth. Every installation is backed by comprehensive network readiness testing, QoS voice packet prioritization, carrier failover redundancy, and redundant, high-availability system design.</p>
    `;
    relatedLinks = [
      { label: 'Zultys Cloud Services', href: '/zultys-cloud-services' },
      { label: 'Professional Installation', href: '/fort-worth-zultys-installation' },
      { label: 'Zultys Pricing & Quotes', href: '/zultys-pricing' },
      { label: 'Zultys Support & Maintenance', href: '/fort-worth-zultys-support' },
      { label: 'ZIP 49G Smart Media Phone', href: '/fort-worth-zultys-zip-49g-phone' },
      { label: 'ZIP 47G Executive Gigabit Phone', href: '/fort-worth-zultys-zip-47g-phone' },
      { label: 'Zultys MX-SE Hardware Appliance', href: '/fort-worth-zultys-mx-se' },
      { label: 'Fort Worth Zultys Systems', href: '/fort-worth-zultys-systems' },
      { label: 'Dallas Zultys Phones', href: '/dallas-zultys-phones' },
      { label: 'Arlington IP-PBX Solutions', href: '/arlington-ip-pbx' },
      { label: 'Plano Zultys Dealer', href: '/plano-zultys-dealer' },
      { label: 'Frisco VoIP Solutions', href: '/frisco-voip-solutions' },
      { label: 'Free VoIP Site Audit', href: '/free-voip-site-audit' }
    ];
  } else if (norm === '/zultys-cloud-services' || norm === '/fort-worth-zultys-cloud-services') {
    deepContent = `
      <h2>What a Zultys cloud phone system actually is</h2>
      <p>A Zultys cloud phone system moves your business calling to a hosted platform instead of a phone-system box in your office closet. Your desk phones, the ZAC desktop application, and the MXmobile smartphone app all connect to the same system over your internet connection, so an employee at a desk in Fort Worth, a second office, or a home office works from the same extension list, the same auto-attendant, and the same voicemail. DFW Business Communications designs, deploys, and supports Zultys cloud systems for Dallas-Fort Worth businesses from our office at 2203 8th Ave, Fort Worth, TX 76110.</p>
      <h2>Who cloud fits — and who it may not</h2>
      <p>Cloud is usually the right fit when your team is spread across locations or works remotely, when you want to add users without buying server hardware, or when you do not want to maintain an on-premise appliance. If your building has unreliable internet, or you need calling to keep working on-site during an internet outage, compare the <a href="/fort-worth-zultys-hybrid">hybrid</a> and <a href="/fort-worth-zultys-on-premise">on-premise</a> deployments before deciding — we will tell you honestly which model matches your building and your call volume.</p>
      <h2>Call handling your team uses every day</h2>
      <p>Cloud deployments include the call-handling tools documented across this site: multi-level auto-attendants (IVR), ring and hunt groups, call queues, voicemail-to-email, call recording options, presence and secure chat in ZAC, and mobile calling through MXmobile. For teams that answer high call volumes, the same platform extends to <a href="/fort-worth-zultys-contact-center">contact center</a> queues and reporting.</p>
      <h2>What your internet connection must handle</h2>
      <p>Cloud calling is only as good as the connection underneath it. Before any migration we check your bandwidth, your router and switching, Power over Ethernet for desk phones, and voice prioritization (QoS) on your network. If the network is not ready, we scope the fixes first — that assessment is part of our <a href="/fort-worth-zultys-installation">installation</a> process, and a <a href="/free-voip-site-audit">free VoIP site audit</a> is the easiest way to start.</p>
      <h2>How a cloud migration runs</h2>
      <p>We document your current numbers and call flow, plan the porting of your existing telephone numbers so nothing is lost in the move, provision accounts and phones, program the auto-attendant and ring groups with you, schedule the cutover, and train your staff on the phones, ZAC, and MXmobile. Your old system stays live until the new one is verified.</p>
      <h2>Who handles what</h2>
      <p>The Zultys cloud platform hosts the system software and calling infrastructure. DFW Business Communications handles everything local: system design, number porting, network readiness, phone provisioning, on-site setup when needed, staff training, and ongoing support. Our office hours are Monday–Friday, 8 AM–5 PM, and existing clients have 24/7 emergency support. When something goes wrong you call (817) 231-2962 and talk to the team that installed your system — see how ongoing <a href="/fort-worth-zultys-support">support and maintenance</a> works.</p>
      <h2>What we need to quote cloud service</h2>
      <p>The number of users and locations, how many of them work remotely, the desk phones or apps each person needs, and any call-recording or contact-center requirements. Cost factors are explained on our <a href="/zultys-pricing">pricing page</a>; every quote is itemized before you sign anything. Call (817) 231-2962 or use the <a href="/contact">contact page</a> to start.</p>
    `;
    relatedLinks = [
      { label: 'Professional Installation', href: '/fort-worth-zultys-installation' },
      { label: 'Zultys Pricing & Quotes', href: '/zultys-pricing' },
      { label: 'Support & Maintenance', href: '/fort-worth-zultys-support' },
      { label: 'Hybrid Phone Systems', href: '/fort-worth-zultys-hybrid' },
      { label: 'On-Premise Phone Systems', href: '/fort-worth-zultys-on-premise' },
      { label: 'Contact Center Systems', href: '/fort-worth-zultys-contact-center' },
      { label: 'Free VoIP Site Audit', href: '/free-voip-site-audit' },
      { label: 'Contact Us', href: '/contact' }
    ];
  } else if (norm === '/fort-worth-zultys-installation') {
    deepContent = `
      <h2>Installation is where phone systems succeed or fail</h2>
      <p>The same Zultys system can feel flawless or frustrating depending on how it was installed. DFW Business Communications installs Zultys cloud, hybrid, and on-premise systems for Dallas-Fort Worth businesses from 2203 8th Ave, Fort Worth, TX 76110 — and the installation work below is handled by our own local team, not subcontracted to a national dispatch pool.</p>
      <h2>Step 1: Site assessment</h2>
      <p>We walk your facility, count and place every phone, document your current numbers, carriers, and call flow, and note paging, door-phone, fax, and alarm-line requirements. The assessment produces the written scope your quote is built from, so there are no surprises mid-project. A <a href="/free-voip-site-audit">free VoIP site audit</a> covers the same ground if you are still deciding.</p>
      <h2>Step 2: Network readiness</h2>
      <p>Voice quality problems are usually network problems. We verify internet bandwidth, switch capacity and Power over Ethernet for the phones, cabling condition at each drop, and router/firewall settings for voice prioritization (QoS). Anything that needs correcting — a switch, a cabling run, a router setting — is identified and priced in the quote before installation day, not discovered during it.</p>
      <h2>Step 3: Number porting and cutover planning</h2>
      <p>Your existing telephone numbers are ported to the new system on a planned schedule coordinated with your current carrier, so customers keep dialing the numbers they know. The cutover itself is scheduled around your business hours, the new system is built and tested in parallel, and your team is never left without working phones while we switch over.</p>
      <h2>Step 4: Equipment setup and programming</h2>
      <p>We install and provision the Zultys MX appliance for on-premise and <a href="/fort-worth-zultys-hybrid">hybrid</a> systems, or provision your <a href="/zultys-cloud-services">cloud</a> service, then place and test every desk phone, program extensions, ring groups, auto-attendants, and voicemail, and set up the ZAC desktop and MXmobile apps for the people who need them.</p>
      <h2>Step 5: Training and post-installation assistance</h2>
      <p>We train your staff on transferring, conferencing, voicemail, and the apps before we leave, and we stay available after go-live for the adjustments every office needs in the first weeks — a ring group changed, an auto-attendant greeting re-recorded, a new hire added. Ongoing help after that is covered on our <a href="/fort-worth-zultys-support">support and maintenance</a> page. Office hours are Monday–Friday, 8 AM–5 PM, with 24/7 emergency support for existing clients.</p>
      <h2>What is included, and what is scoped separately</h2>
      <p>System programming, phone provisioning, number-porting coordination, cutover management, and user training are part of a standard installation. New cabling runs, additional network hardware, and multi-site rollouts are scoped and priced in writing after the assessment, before work begins. <a href="/zultys-pricing">Pricing factors</a> are explained openly, and the fastest way to start is a call to (817) 231-2962 or the <a href="/contact">contact page</a>.</p>
    `;
    relatedLinks = [
      { label: 'Zultys Cloud Services', href: '/zultys-cloud-services' },
      { label: 'Zultys Pricing & Quotes', href: '/zultys-pricing' },
      { label: 'Support & Maintenance', href: '/fort-worth-zultys-support' },
      { label: 'Hybrid Phone Systems', href: '/fort-worth-zultys-hybrid' },
      { label: 'Free VoIP Site Audit', href: '/free-voip-site-audit' },
      { label: 'Contact Us', href: '/contact' }
    ];
  } else if (norm === '/zultys-pricing') {
    deepContent = `
      <h2>Why there is no honest flat price for a business phone system</h2>
      <p>Two businesses with the same headcount can need very different systems. One needs basic desk phones and a single auto-attendant; the other needs call recording, a <a href="/fort-worth-zultys-contact-center">contact center</a>, and phones in three locations. Publishing a single price for both would mislead one of them, so this page explains exactly what your Zultys quote is built from — and every quote we write is itemized, so you can see what each part costs before you commit.</p>
      <h2>The factors that determine your price</h2>
      <p><strong>Users and calling needs.</strong> How many people need extensions, how many are remote or mobile-only, and how your calls are answered — a simple ring group costs less to build than multi-level auto-attendants and queues.</p>
      <p><strong>Deployment model.</strong> A <a href="/zultys-cloud-services">cloud</a> system is a monthly subscription per user with little upfront hardware. An <a href="/fort-worth-zultys-on-premise">on-premise</a> MX system is primarily a one-time hardware investment that you own. A <a href="/fort-worth-zultys-hybrid">hybrid</a> system combines on-site equipment with cloud services. The right model depends on your building, your internet connection, and how you prefer to pay — we quote the model that fits, and we will show you the comparison.</p>
      <p><strong>Equipment.</strong> Desk phones (such as the Zultys ZIP series), conference phones, headsets, and any switches or cabling your network needs, confirmed during the site assessment.</p>
      <p><strong>Licensing and features.</strong> The Zultys features you actually use — ZAC desktop and MXmobile apps, call recording, contact-center seats, fax services — rather than a bundle priced for features you never touch.</p>
      <p><strong>Installation scope.</strong> Number porting, programming, cutover, and training are part of a standard <a href="/fort-worth-zultys-installation">installation</a>; new cabling runs or multi-site work are scoped separately and quoted in writing first.</p>
      <p><strong>Support and term.</strong> The level of ongoing <a href="/fort-worth-zultys-support">support and maintenance</a> you choose, and the contract term for subscription services.</p>
      <h2>What an itemized quote from us includes</h2>
      <p>Your users and extensions, the deployment model, every phone and piece of hardware by model, licensing and features selected, installation and porting scope, training, and the support arrangement — each as its own line, with one-time and recurring amounts separated. If something is not included, the quote says so.</p>
      <h2>What we need from you to quote accurately</h2>
      <p>Your number of users and locations, the phones or apps each person needs, whether staff work remotely, the features you rely on today, and your current contract situation if you have one. A <a href="/free-voip-site-audit">free VoIP site audit</a> gathers most of this for you. Then call (817) 231-2962, email info@dallasfortworthzultys.com, or use the <a href="/contact">contact page</a> — DFW Business Communications, 2203 8th Ave, Fort Worth, TX 76110, Monday–Friday 8 AM–5 PM.</p>
    `;
    relatedLinks = [
      { label: 'Zultys Cloud Services', href: '/zultys-cloud-services' },
      { label: 'Professional Installation', href: '/fort-worth-zultys-installation' },
      { label: 'Support & Maintenance', href: '/fort-worth-zultys-support' },
      { label: 'On-Premise Phone Systems', href: '/fort-worth-zultys-on-premise' },
      { label: 'Hybrid Phone Systems', href: '/fort-worth-zultys-hybrid' },
      { label: 'Free VoIP Site Audit', href: '/free-voip-site-audit' },
      { label: 'Contact Us', href: '/contact' }
    ];
  } else if (norm === '/fort-worth-zultys-support' || norm === '/zultys-support') {
    deepContent = `
      <h2>Local Zultys support from the team that knows your system</h2>
      <p>DFW Business Communications supports the Zultys systems we install — and Zultys systems installed by others — for businesses across Dallas-Fort Worth. Support is handled from our Fort Worth office at 2203 8th Ave, Fort Worth, TX 76110. Office hours are Monday–Friday, 8 AM–5 PM, and existing clients have 24/7 emergency support for system-down problems.</p>
      <h2>What support covers</h2>
      <p>Troubleshooting call-quality and connectivity problems, phone and extension changes (moves, adds, and changes), auto-attendant and ring-group updates, voicemail issues, ZAC and MXmobile app help, user training for new staff, and on-site technician visits anywhere in the DFW area when a problem cannot be fixed remotely. If your system was installed by another provider and you are not getting answers, we can evaluate it — start with a <a href="/free-voip-site-audit">free VoIP site audit</a>.</p>
      <h2>How to request support</h2>
      <p>Call (817) 231-2962 during office hours, email info@dallasfortworthzultys.com, or send the form on our <a href="/contact">contact page</a>. Telling us your system model (for example, which MX appliance or cloud service you run), how many users are affected, and when the problem started helps us resolve most issues on the first contact.</p>
      <h2>Support, maintenance, and new work — what is what</h2>
      <p>Keeping your existing system running — fixes, changes, and guidance — is support and maintenance work. Expanding the system, adding a location, or replacing it is project work, quoted separately and in writing before it begins; see <a href="/zultys-pricing">how pricing works</a> and what a new <a href="/fort-worth-zultys-installation">installation</a> involves. Thinking about moving an aging on-premise system to the <a href="/zultys-cloud-services">cloud</a> or a <a href="/fort-worth-zultys-hybrid">hybrid</a> deployment? We will assess what you have and tell you plainly whether a move is worth it.</p>
    `;
    relatedLinks = [
      { label: 'Zultys Cloud Services', href: '/zultys-cloud-services' },
      { label: 'Professional Installation', href: '/fort-worth-zultys-installation' },
      { label: 'Zultys Pricing & Quotes', href: '/zultys-pricing' },
      { label: 'Free VoIP Site Audit', href: '/free-voip-site-audit' },
      { label: 'Contact Us', href: '/contact' }
    ];
  } else if (norm.includes('product') || norm.includes('zip-') || norm.includes('z-2') || norm.includes('mx-') || norm.includes('gateways') || norm.includes('zac')) {
    deepContent = `
      <p>The ${h1} is enterprise communication hardware built for voice clarity, reliable hardware longevity, and straightforward day-to-day usability. Engineered specifically to interface natively with the Zultys MXvirtual, cloud-hosted, and on-premise IP-PBX platforms, this solution eliminates the interoperability issues and voice latency typical of generic third-party SIP hardware.</p>
      <p>Key architectural highlights include dual auto-sensing Gigabit Ethernet ports with integrated Power over Ethernet (PoE), dedicated hardware acoustic echo cancellation, wideband HD audio codecs (including G.722 and Opus), and full cryptographic support via TLS and SRTP. Users benefit from programmable multi-function keys for one-touch speed dialing, busy lamp fields (BLF), park slots, call recording triggers, and intercom paging.</p>
      <p>When you purchase or lease your Zultys communication hardware through DFW Business Communications, our local technical team provisions every phone with zero-touch automated configuration, executes rigorous on-site switch and cabling audits, and provides hands-on executive training for your entire team across Dallas and Fort Worth.</p>
    `;
    relatedLinks = [
      { label: 'All Zultys Products', href: '/products' },
      { label: 'ZIP 49G Smart Phone', href: '/fort-worth-zultys-zip-49g-phone' },
      { label: 'ZIP 47G Business Phone', href: '/fort-worth-zultys-zip-47g-phone' },
      { label: 'ZIP 45G High Performance', href: '/fort-worth-zultys-zip-45g-phone' },
      { label: 'ZIP 43G Entry Gigabit', href: '/fort-worth-zultys-zip-43g-phone' },
      { label: 'MX-SE Appliance', href: '/fort-worth-zultys-mx-se' },
      { label: 'Zultys IP Phones', href: '/zultys-ip-phones' },
      { label: 'Professional Installation', href: '/fort-worth-zultys-installation' },
      { label: 'VoIP Pricing Plans', href: '/zultys-pricing' },
      { label: 'Contact Hardware Sales', href: '/contact' }
    ];
  } else if (norm.includes('-vs-') || norm.includes('compare')) {
    deepContent = `
      <p>Selecting the right enterprise telecommunications platform for your North Texas business is a mission-critical decision. While national public-cloud providers rely heavily on standardized self-service portals, shared public cloud tenants, and remote offshore support desks, Zultys delivered by DFW Business Communications gives you a dedicated local partner, tailored hybrid architectures, and configured voice QoS.</p>
      <p>Unlike competitors that force organizations into rigid multi-year cloud contracts with recurring monthly per-seat licensing fees that escalate over time, Zultys provides unmatched deployment flexibility: deploy 100% in the cloud, on dedicated on-premise hardware appliances, or in a hybrid survivable configuration. If your external internet connection ever suffers an outage, your internal office intercom, paging, emergency 911 dispatch, and local line connectivity continue operating uninterrupted.</p>
      <p>Furthermore, DFW Business Communications provides local on-site technicians dispatched from within the Dallas-Fort Worth Metroplex. We personally audit your cabling, configure your PoE switches and firewall voice VLANs, and existing clients have 24/7 emergency support.</p>
    `;
    relatedLinks = [
      { label: 'Zultys vs RingCentral', href: '/zultys-vs-ringcentral' },
      { label: 'Zultys vs 8x8', href: '/zultys-vs-8x8' },
      { label: 'Zultys vs Microsoft Teams', href: '/zultys-vs-microsoft-teams' },
      { label: 'Zultys vs Cisco', href: '/zultys-vs-cisco-webex' },
      { label: 'Zultys vs Nextiva', href: '/zultys-vs-nextiva' },
      { label: 'Zultys vs Zoom Phone', href: '/zultys-vs-zoom-phone' },
      { label: 'Free VoIP Site Audit', href: '/free-voip-site-audit' },
      { label: 'Zultys FAQ', href: '/zultys-faq' },
      { label: 'Cloud VoIP Services', href: '/zultys-cloud-services' }
    ];
  } else if (norm.includes('healthcare') || norm.includes('education') || norm.includes('legal') || norm.includes('financial') || norm.includes('solution')) {
    deepContent = `
      <p>Specialized industries require communication platforms designed to meet strict regulatory compliance mandates, stringent client confidentiality rules, and demanding workflow efficiencies. DFW Business Communications engineers custom Zultys telecommunication solutions architected specifically to solve the unique voice, messaging, and data challenges of commercial enterprises in Dallas-Fort Worth.</p>
      <p>For healthcare clinics, dental networks, and hospitals, Zultys supports HIPAA-focused deployments with encryption for voice calls, encrypted voicemail-to-email delivery, and secure multi-tier user authentication. For legal practices, accounting firms, and financial institutions, built-in cradle-to-grave call recording, automatic billing matter code entry, and CRM integration allow billable client calls to be logged and archived automatically.</p>
      <p>Every industry deployment is planned around your operations and schedule. Our local technical specialists coordinate number porting with existing carriers, program custom after-hours auto-attendants, configure hunt groups and ring groups, and provide staff training tailored to your exact operational requirements.</p>
    `;
    relatedLinks = [
      { label: 'Healthcare VoIP Solutions', href: '/fort-worth-zultys-healthcare' },
      { label: 'Financial Services VoIP', href: '/zultys-for-financial-services' },
      { label: 'Legal Firm Communications', href: '/zultys-for-legal-firms' },
      { label: 'HIPAA Compliant VoIP', href: '/hipaa-compliant-voip' },
      { label: 'Contact Center Systems', href: '/fort-worth-zultys-contact-center' },
      { label: 'Remote Work VoIP', href: '/remote-work-solutions' },
      { label: 'VoIP Security & Encryption', href: '/voip-security-encryption' },
      { label: 'Request Industry Quote', href: '/contact' }
    ];
  } else {
    // City or Local Page
    const activeCity = cityName && cityName !== 'Dallas-Fort Worth' ? cityName : 'Dallas-Fort Worth';
    deepContent = `
      <p>Businesses throughout ${activeCity}, Texas rely on dependable, crystal-clear business telephone systems to drive daily commerce, support customer inquiries, and coordinate multi-site operations. As an authorized Zultys dealer serving ${activeCity} and the broader North Texas commercial corridor, DFW Business Communications delivers enterprise-grade VoIP phone systems, hosted PBX cloud calling, and unified communications platforms tailored to your company’s exact size and budget.</p>
      <p>Whether your ${activeCity} facility requires modern desktop Gigabit IP phones (such as the Zultys ZIP 49G and ZIP 47G), smartphone mobility via MXmobile, automated multi-level interactive voice response (IVR) auto-attendants, or Microsoft Teams direct voice integration, our local telecom engineers build a unified ecosystem that optimizes your team's workflow. We manage the entire lifecycle of your telecommunications infrastructure—from carrier coordination and planned telephone number porting to structured voice cabling and switch QoS optimization.</p>
      <p>Unlike national telecommunications resellers with distant call centers, DFW Business Communications is located right here in the DFW Metroplex. If your ${activeCity} office requires hands-on troubleshooting, hardware expansion, or personalized staff training, our local engineers provide on-site support, and existing clients have 24/7 emergency support.</p>
    `;
    relatedLinks = [
      { label: 'Zultys Cloud VoIP Services', href: '/zultys-cloud-services' },
      { label: 'Zultys Hardware & IP Phones', href: '/products' },
      { label: 'ZIP 49G Touchscreen Phone', href: '/fort-worth-zultys-zip-49g-phone' },
      { label: 'ZIP 47G Gigabit Business Phone', href: '/fort-worth-zultys-zip-47g-phone' },
      { label: 'MX-SE Enterprise Appliance', href: '/fort-worth-zultys-mx-se' },
      { label: 'Fort Worth Phone Systems', href: '/fort-worth-zultys-systems' },
      { label: 'Dallas Business Phones', href: '/dallas-zultys-phones' },
      { label: 'Arlington IP-PBX', href: '/arlington-ip-pbx' },
      { label: 'Plano Zultys Dealer', href: '/plano-zultys-dealer' },
      { label: 'Frisco VoIP Solutions', href: '/frisco-voip-solutions' },
      { label: 'Free VoIP Site Survey', href: '/free-voip-site-audit' },
      { label: 'Contact Local Support', href: '/contact' }
    ];
  }

  if (norm === '/sitemap.html' && SITEMAP_ROUTES.length) {
    const dirLinks = SITEMAP_ROUTES.map((r) => {
      const meta = generateEliteMetadata(r);
      const label = meta.title.split('|')[0].trim();
      return `<li><a href="${r}">${label}</a></li>`;
    }).join('\n              ');
    deepContent = `<h2>All Pages on DallasFortWorthZultys.com</h2><p>Every service, product, industry, city, and resource page published by DFW Business Communications, linked for easy navigation:</p><ul>\n              ${dirLinks}\n            </ul>` + deepContent;
  }

  // Sweep (2027-01-01): page-specific lead for the templated families.
  // Built only from this page's own H1, meta description, and documented
  // facts — no new claims. The five hand-written core routes keep their
  // existing deep content untouched.
  const RICH_ROUTES = new Set(['/', '/zultys-cloud-services', '/fort-worth-zultys-cloud-services', '/fort-worth-zultys-installation', '/zultys-pricing', '/fort-worth-zultys-support', '/zultys-support']);
  if (!RICH_ROUTES.has(norm)) {
    let leadExtra = '';
    if (norm.includes('-vs-') || norm.includes('compare')) {
      const compMatch = title.match(/^Zultys vs (.+?) \|/) || title.match(/^Zultys vs (.+)$/);
      const compName = compMatch ? compMatch[1].trim() : 'National Competitors';
      leadExtra = `<p>This comparison looks at Zultys and ${compName} through the questions Dallas-Fort Worth offices actually ask us: how each system is deployed (cloud, on-premise appliance, or hybrid), who installs and supports it locally, what happens to office calling during an internet outage, and which cost factors belong in an itemized quote. DFW Business Communications installs and supports Zultys systems from 2203 8th Ave, Fort Worth, TX 76110 — call (817) 231-2962 or see <a href="/zultys-pricing">how Zultys pricing works</a> for the cost side of the ${compName} comparison.</p>`;
    } else if (norm.includes('zip-') || norm.includes('z-2') || norm.includes('mx-') || norm.includes('gateways') || norm.includes('zac') || norm === '/products' || norm === '/zultys-ip-phones') {
      leadExtra = `<p>DFW Business Communications provisions, installs, and supports the ${h1} for Dallas-Fort Worth businesses: every unit is configured for your Zultys system before it reaches your office, programmed with your extensions and call handling, and covered by local training and support from our Fort Worth team. To confirm compatibility with your MX appliance or cloud service, call (817) 231-2962 or request an itemized quote through the <a href="/contact">contact page</a>.</p>`;
    }
    deepContent = `<h2>${h1}: What This Page Covers</h2><p>${description}</p>${leadExtra}` + deepContent;
  }

  // Batch 1: contact-center / hybrid / on-premise link back to installation + support
  if (
    norm === '/fort-worth-zultys-contact-center' ||
    norm === '/fort-worth-zultys-hybrid' ||
    norm === '/fort-worth-zultys-on-premise'
  ) {
    const backLinks = [
      { label: 'Professional Installation', href: '/fort-worth-zultys-installation' },
      { label: 'Zultys Support & Maintenance', href: '/fort-worth-zultys-support' }
    ];
    for (const link of backLinks) {
      if (!relatedLinks.some(existing => existing.href === link.href)) {
        relatedLinks.push(link);
      }
    }
  }

  // 4. Content-depth batch (2027-01-01): apply Read more / Read less folding
  // on the four long core pages and prepare their page-specific FAQ cards.
  // Every other route renders exactly as before.
  const foldVisibleBlocks = FOLD_TARGET_ROUTES[norm];
  const isFoldTarget = foldVisibleBlocks !== undefined;
  if (isFoldTarget) {
    deepContent = foldDeepContent(deepContent, norm, foldVisibleBlocks);
  }
  const faqSlug = norm.replace(/^\//, '').replace(/[^a-z0-9]+/g, '-');
  const faqBodyId = `${faqSlug}-faq`;
  const pageSpecificFaqCards = (PAGE_SPECIFIC_FAQS[norm] || [])
    .map(
      (f) => `<div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px;">${f.q}</h3>
              <p style="color: #475569; font-size: 15px; margin: 0;">${f.a}</p>
            </div>`
    )
    .join('\n            ');
  // Sweep (2027-01-01): the four generic FAQ cards were identical on all 125
  // pages. They now render only on /zultys-faq (whose subject is FAQs);
  // other pages show only their page-specific FAQ cards, and pages with no
  // page-specific FAQs render no FAQ section in the prerendered body.
  const genericFaqCards = norm === '/zultys-faq' ? `
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px;">Can we port our existing phone numbers to the new Zultys system?</h3>
              <p style="color: #475569; font-size: 15px; margin: 0;">Yes. DFW Business Communications manages the entire telephone number porting process with your existing telecom carrier. We coordinate all main billing numbers, direct inward dial (DID) lines, and toll-free numbers for a seamless, planned cutover.</p>
            </div>
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px;">How does Zultys support remote and hybrid employees?</h3>
              <p style="color: #475569; font-size: 15px; margin: 0;">The Zultys Advanced Communicator (ZAC) desktop app and MXmobile iOS/Android applications allow team members to make and receive business calls using their office caller ID, access extension dialing, check corporate voicemails, and participate in video meetings from any location without requiring complex VPN setups.</p>
            </div>
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px;">What is the difference between Zultys Cloud and an On-Premise appliance?</h3>
              <p style="color: #475569; font-size: 15px; margin: 0;">Zultys Cloud is hosted in redundant, secure data centers with zero server maintenance and low upfront costs. The on-premise MX-SE and MXvirtual appliances reside within your physical data closet, giving organizations absolute local control, local survivability during internet outages, and long-term hardware ownership.</p>
            </div>
            <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 24px;">
              <h3 style="font-size: 18px; font-weight: 700; color: #0f172a; margin-top: 0; margin-bottom: 8px;">How quickly can local technicians be dispatched in Dallas-Fort Worth?</h3>
              <p style="color: #475569; font-size: 15px; margin: 0;">Our technicians are based in Fort Worth and serve the Dallas-Fort Worth Metroplex. Existing clients have 24/7 emergency support for system-down problems; call (817) 231-2962 for current availability.</p>
            </div>` : '';
  const allFaqCards = [pageSpecificFaqCards, genericFaqCards].filter(Boolean).join('\n            ');
  const faqSectionOpen = allFaqCards
    ? `<section style="margin-bottom: 56px;">
          <h2 style="font-size: 26px; font-weight: 800; color: #0f172a; margin-bottom: 24px; text-align: center;">
            Frequently Asked Questions
          </h2>`
    : '<section style="display:none;">';
  const faqListOpenTag = isFoldTarget
    ? `<div id="${faqBodyId}" hidden style="display: flex; flex-direction: column; gap: 16px; max-width: 900px; margin: 0 auto;">`
    : `<div style="display: flex; flex-direction: column; gap: 16px; max-width: 900px; margin: 0 auto;">`;
  const faqToggleHtml = isFoldTarget
    ? `<div style="text-align: center; margin-bottom: 20px;">
            <button type="button" class="rm-toggle" aria-expanded="false" aria-controls="${faqBodyId}">Read more</button>
          </div>`
    : '';
  const foldAssets = isFoldTarget ? FOLD_ASSETS : '';

  // 5. Build standard HTML string for inside #root
  return `
    <div class="prerender-wrapper" style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #0f172a; line-height: 1.6; background-color: #f8fafc; margin: 0; padding: 0;">
      
      <!-- Top Utility Header -->
      <header class="site-header" style="background: #020617; color: #ffffff; padding: 16px 24px; border-bottom: 1px solid #1e293b;">
        <div style="max-width: 1200px; margin: 0 auto; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px;">
          <a href="/" style="color: #ffffff; text-decoration: none; font-size: 20px; font-weight: 800; display: flex; align-items: center; gap: 8px;">
            <span style="color: #00a82d;">ZULTYS</span> DFW Business Communications
          </a>
          <nav aria-label="Primary Navigation" style="display: flex; flex-wrap: wrap; align-items: center; gap: 20px; font-size: 15px; font-weight: 600;">
            <a href="/products" style="color: #cbd5e1; text-decoration: none;">Products & Hardware</a>
            <a href="/solutions" style="color: #cbd5e1; text-decoration: none;">VoIP Solutions</a>
            <a href="/zultys-cloud-services" style="color: #cbd5e1; text-decoration: none;">Cloud Services</a>
            <a href="/zultys-pricing" style="color: #cbd5e1; text-decoration: none;">Pricing</a>
            <a href="/about" style="color: #cbd5e1; text-decoration: none;">About Us</a>
            <a href="/contact" style="color: #cbd5e1; text-decoration: none;">Contact</a>
            <a href="tel:8172312962" style="background: #00a82d; color: #ffffff; padding: 8px 16px; border-radius: 6px; text-decoration: none; font-weight: 700;">(817) 231-2962</a>
          </nav>
        </div>
      </header>

      <!-- Breadcrumbs -->
      <div style="background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 12px 24px;">
        <div style="max-width: 1200px; margin: 0 auto;">
          <nav aria-label="Breadcrumb" style="font-size: 14px; color: #64748b;">
            ${breadcrumbItems.map((item, idx) => {
              const isLast = idx === breadcrumbItems.length - 1;
              if (isLast) {
                return `<span style="color: #0f172a; font-weight: 600;">${item.label}</span>`;
              }
              return `<a href="${item.href}" style="color: #2563eb; text-decoration: none;">${item.label}</a> <span style="margin: 0 8px;">/</span>`;
            }).join('')}
          </nav>
        </div>
      </div>

      <!-- Hero Banner -->
      <section style="background: linear-gradient(135deg, #020617 0%, #0f172a 100%); color: #ffffff; padding: 64px 24px; text-align: center;">
        <div style="max-width: 900px; margin: 0 auto;">
          <span style="display: inline-block; background: rgba(0, 168, 45, 0.2); border: 1px solid rgba(0, 168, 45, 0.4); color: #4ade80; padding: 6px 16px; border-radius: 9999px; font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 20px;">
            Authorized Zultys Partner Dallas-Fort Worth
          </span>
          <h1 style="font-size: 38px; line-height: 1.2; font-weight: 900; margin: 0 0 20px 0; color: #ffffff; letter-spacing: -0.5px;">
            ${h1}
          </h1>
          <p style="font-size: 19px; line-height: 1.6; color: #cbd5e1; margin: 0 0 32px 0; font-weight: 400;">
            ${description}
          </p>
          <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 16px;">
            <a href="/contact" style="background: #d4a017; color: #020617; padding: 14px 32px; border-radius: 8px; font-weight: 800; text-decoration: none; font-size: 16px; text-transform: uppercase; letter-spacing: 0.5px;">
              Request Free Consultation
            </a>
            <a href="tel:8172312962" style="background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.3); color: #ffffff; padding: 14px 28px; border-radius: 8px; font-weight: 700; text-decoration: none; font-size: 16px;">
              Call (817) 231-2962
            </a>
          </div>
        </div>
      </section>

      <!-- Main Content Container -->
      <main style="max-width: 1200px; margin: 48px auto; padding: 0 24px;">
        
        <!-- Deep Context Section -->
        <section style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 40px; margin-bottom: 56px; box-shadow: 0 2px 4px rgba(0,0,0,0.04);">
          <h2 style="font-size: 26px; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 20px;">
            Comprehensive Telecommunications Overview
          </h2>
          <div style="font-size: 16px; line-height: 1.8; color: #334155;">
            ${deepContent}
          </div>
        </section>

        <!-- Frequently Asked Questions -->
        ${faqSectionOpen}
          ${faqToggleHtml}
          ${faqListOpenTag}
            ${allFaqCards}
          </div>
        </section>

        <!-- Internal Links & Context Matrix -->
        <section style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; margin-bottom: 56px;">
          <h2 style="font-size: 22px; font-weight: 800; color: #0f172a; margin-top: 0; margin-bottom: 16px;">
            Related Zultys Telecommunications Resources
          </h2>
          <div style="display: flex; flex-wrap: wrap; gap: 12px;">
            ${relatedLinks.map(link => `
              <a href="${link.href}" style="background: #f1f5f9; color: #1e293b; border: 1px solid #cbd5e1; padding: 8px 14px; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: 600;">
                ${link.label}
              </a>
            `).join('')}
          </div>
        </section>

        <!-- Bottom CTA -->
        <section style="background: linear-gradient(135deg, #00a82d 0%, #008724 100%); color: #ffffff; border-radius: 16px; padding: 48px; text-align: center; margin-bottom: 48px;">
          <h2 style="font-size: 30px; font-weight: 900; margin-top: 0; margin-bottom: 16px; color: #ffffff;">
            Ready to Upgrade Your Dallas-Fort Worth Business Phone System?
          </h2>
          <p style="font-size: 18px; max-width: 700px; margin: 0 auto 32px auto; color: #e2fbe8;">
            Schedule a free on-site VoIP network assessment or request a tailored system quote. Speak with our local certified Zultys engineers today.
          </p>
          <div style="display: flex; justify-content: center; flex-wrap: wrap; gap: 16px;">
            <a href="/free-voip-site-audit" style="background: #020617; color: #ffffff; padding: 14px 32px; border-radius: 8px; font-weight: 800; text-decoration: none; font-size: 16px;">
              Request Free Site Audit
            </a>
            <a href="tel:8172312962" style="background: #ffffff; color: #008724; padding: 14px 28px; border-radius: 8px; font-weight: 800; text-decoration: none; font-size: 16px;">
              Call (817) 231-2962
            </a>
          </div>
        </section>

      </main>

      <!-- Footer -->
      <footer class="site-footer" style="background: #020617; color: #94a3b8; padding: 48px 24px; border-top: 1px solid #1e293b; font-size: 14px;">
        <div style="max-width: 1200px; margin: 0 auto; display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 32px; margin-bottom: 40px;">
          <div>
            <h3 style="color: #ffffff; font-size: 16px; font-weight: 700; margin-top: 0; margin-bottom: 16px;">DFW Business Communications</h3>
            <p style="margin: 0 0 12px 0; color: #94a3b8;">Authorized Zultys Partner serving Dallas, Fort Worth, and the entire North Texas Metroplex.</p>
            <p style="margin: 0; color: #ffffff; font-weight: 600;">Phone: <a href="tel:8172312962" style="color: #4ade80; text-decoration: none;">(817) 231-2962</a></p>
            <p style="margin: 4px 0 0 0; color: #94a3b8;">Dispatch: Fort Worth & Dallas, TX</p>
          </div>
          <div>
            <h3 style="color: #ffffff; font-size: 16px; font-weight: 700; margin-top: 0; margin-bottom: 16px;">Core Solutions</h3>
            <ul style="list-style: none; padding: 0; margin: 0; line-height: 2;">
              <li><a href="/products" style="color: #cbd5e1; text-decoration: none;">Zultys IP Phones</a></li>
              <li><a href="/solutions" style="color: #cbd5e1; text-decoration: none;">VoIP Solutions</a></li>
              <li><a href="/zultys-cloud-services" style="color: #cbd5e1; text-decoration: none;">Hosted Cloud PBX</a></li>
              <li><a href="/fort-worth-zultys-hybrid" style="color: #cbd5e1; text-decoration: none;">Hybrid PBX Deployments</a></li>
              <li><a href="/zultys-pricing" style="color: #cbd5e1; text-decoration: none;">Pricing Plans</a></li>
            </ul>
          </div>
          <div>
            <h3 style="color: #ffffff; font-size: 16px; font-weight: 700; margin-top: 0; margin-bottom: 16px;">Top Service Areas</h3>
            <ul style="list-style: none; padding: 0; margin: 0; line-height: 2;">
              <li><a href="/fort-worth-zultys-systems" style="color: #cbd5e1; text-decoration: none;">Fort Worth Systems</a></li>
              <li><a href="/dallas-zultys-phones" style="color: #cbd5e1; text-decoration: none;">Dallas Zultys Phones</a></li>
              <li><a href="/arlington-ip-pbx" style="color: #cbd5e1; text-decoration: none;">Arlington IP-PBX</a></li>
              <li><a href="/plano-zultys-dealer" style="color: #cbd5e1; text-decoration: none;">Plano Zultys Dealer</a></li>
              <li><a href="/frisco-voip-solutions" style="color: #cbd5e1; text-decoration: none;">Frisco VoIP Solutions</a></li>
            </ul>
          </div>
          <div>
            <h3 style="color: #ffffff; font-size: 16px; font-weight: 700; margin-top: 0; margin-bottom: 16px;">Company & Support</h3>
            <ul style="list-style: none; padding: 0; margin: 0; line-height: 2;">
              <li><a href="/about" style="color: #cbd5e1; text-decoration: none;">About Us</a></li>
              <li><a href="/contact" style="color: #cbd5e1; text-decoration: none;">Contact & Support</a></li>
              <li><a href="/free-voip-site-audit" style="color: #cbd5e1; text-decoration: none;">Free Site Audit</a></li>
              <li><a href="/zultys-faq" style="color: #cbd5e1; text-decoration: none;">Knowledgebase FAQ</a></li>
              <li><a href="/privacy" style="color: #cbd5e1; text-decoration: none;">Privacy Policy</a></li>
              <li><a href="/sitemap.html" style="color: #cbd5e1; text-decoration: none;">HTML Sitemap</a></li>
            </ul>
          </div>
        </div>
        <div style="max-width: 1200px; margin: 0 auto; padding-top: 24px; border-top: 1px solid #1e293b; text-align: center; color: #64748b; font-size: 13px;">
          &copy; ${new Date().getFullYear()} DFW Business Communications. All rights reserved. Authorized independent Zultys partner serving the Dallas-Fort Worth Metroplex.
        </div>
      </footer>
${foldAssets}
    </div>
  `;
}

function injectSEOMetadataAndBody(html: string, urlPath: string): string {
  // Normalize path
  let normPath = urlPath.split('?')[0].split('#')[0];
  if (normPath === '/index.html') {
    normPath = '/';
  } else if (normPath.endsWith('/') && normPath.length > 1) {
    normPath = normPath.slice(0, -1);
  }

  // 1. Get the elite metadata for this path
  const { title, description, keywords } = generateEliteMetadata(normPath);
  
  // 2. Build the canonical URL
  const siteUrl = "https://dallasfortworthzultys.com";
  const canonicalPath = canonicalMap[normPath] || normPath;
  const canonicalUrl = `${siteUrl}${canonicalPath === '/' ? '' : canonicalPath}`;

  // 3. Determine if this page should be noindexed
  // Templated city landing pages (/<city>-tx-zultys-*) are thin, city-name-swap
  // pages. Per the Agency standard, only the strongest DFW market cities stay
  // indexable; the rest are noindexed (pages still work for visitors/ads) and
  // excluded from the sitemap (see src/utils/sitemapGenerator.ts).
  const STRONG_CITY_KEYS = [
    'fort-worth', 'dallas', 'arlington', 'plano', 'irving', 'frisco',
    'mckinney', 'denton', 'garland', 'richardson', 'carrollton', 'lewisville',
    'grand-prairie', 'mesquite', 'allen', 'mansfield', 'burleson', 'grapevine',
    'southlake', 'keller',
  ];
  const templatedCityMatch = normPath.match(/^\/([a-z-]+)-tx-zultys-(phone-systems|voip|dealer)$/);
  const isWeakTemplatedCityPage = !!templatedCityMatch && !STRONG_CITY_KEYS.includes(templatedCityMatch[1]);

  const isNoIndex = 
    normPath === '/seo-dashboard' || 
    normPath === '/admin/search-console' || 
    normPath === '/citation-health' || 
    normPath === '/admin/citations' ||
    normPath === '/seo-admin' ||
    normPath.startsWith('/admin/') ||
    isWeakTemplatedCityPage;

  const robotsDirective = isWeakTemplatedCityPage
    ? "noindex, follow"
    : isNoIndex 
    ? "noindex, nofollow, noarchive" 
    : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

  const googlebotDirective = isWeakTemplatedCityPage
    ? "noindex, follow"
    : isNoIndex 
    ? "noindex, nofollow" 
    : "index, follow";

  // Page-specific OG image: the page's verified hero photo (sweep 2027-01-01),
  // falling back to the brand IP-phones image for pages without a hero.
  const ogImage = heroForRoute(normPath)?.src || 'https://images.dallasfortworthzultys.com/fort-worth-zultys-ip-phones-bg.jpg';

  // 4. Generate clean, unified @graph JSON-LD structured schema
  const isHome = normPath === '/' || normPath === '';
  const cityName = getServerCityName(normPath);
  
  const graphNodes: any[] = [];

  // Node 1: Organization
  graphNodes.push({
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: 'DFW Business Communications',
    url: siteUrl,
    logo: `${siteUrl}/zultys-logo.png`,
    description: 'Authorized Zultys dealer, partner, and VoIP service provider serving Dallas, Fort Worth, and the entire DFW Metroplex.',
    email: 'info@dallasfortworthzultys.com',
    telephone: '+1-817-231-2962',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+1-817-231-2962',
      contactType: 'sales and customer support',
      areaServed: 'US',
      availableLanguage: 'en'
    },
    address: {
      '@type': 'PostalAddress',
      streetAddress: '2203 8th Ave',
      addressLocality: 'Fort Worth',
      addressRegion: 'TX',
      postalCode: '76110',
      addressCountry: 'US'
    },
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '08:00',
      closes: '17:00'
    },
    knowsAbout: [
      { '@type': 'Thing', name: 'Voice over IP', sameAs: 'https://en.wikipedia.org/wiki/Voice_over_IP' },
      { '@type': 'Thing', name: 'IP PBX', sameAs: 'https://en.wikipedia.org/wiki/IP_PBX' },
      { '@type': 'Thing', name: 'Unified communications', sameAs: 'https://en.wikipedia.org/wiki/Unified_communications' },
      { '@type': 'Thing', name: 'SIP trunking', sameAs: 'https://en.wikipedia.org/wiki/SIP_trunking' }
    ],
    areaServed: [
      { '@type': 'City', name: 'Fort Worth' },
      { '@type': 'City', name: 'Dallas' },
      { '@type': 'City', name: 'Arlington' },
      { '@type': 'AdministrativeArea', name: 'Dallas-Fort Worth Metroplex, TX' }
    ]
  });

  // Node 2: WebSite
  graphNodes.push({
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: siteUrl,
    name: 'DFW Business Communications - Zultys VoIP DFW',
    publisher: {
      '@id': `${siteUrl}/#organization`
    }
  });

  // Node 3: BreadcrumbList
  const breadcrumbElements = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${siteUrl}/`
    }
  ];

  if (!isHome) {
    let crumbName = cityName;
    if (normPath.includes('/products')) crumbName = 'Zultys Products';
    else if (normPath.includes('/solutions')) crumbName = 'VoIP Solutions';
    else if (normPath.includes('/about')) crumbName = 'About Us';
    else if (normPath.includes('/contact')) crumbName = 'Contact';
    else if (normPath.includes('/blog')) crumbName = 'VoIP Blog';
    else if (normPath.includes('/zultys-faq')) crumbName = 'FAQ';
    else if (normPath.includes('/pricing')) crumbName = 'Pricing';
    else if (normPath.includes('/free-voip-site-audit')) crumbName = 'Free Audit';
    
    breadcrumbElements.push({
      '@type': 'ListItem',
      position: 2,
      name: crumbName,
      item: canonicalUrl
    });
  }

  graphNodes.push({
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: breadcrumbElements
  });

  // Node 4: WebPage
  graphNodes.push({
    '@type': 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: title,
    description: description,
    isPartOf: { '@id': `${siteUrl}/#website` },
    breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
    inLanguage: 'en-US'
  });

  // Node 5: Route-specific Entity (LocalBusiness, Product, Service, BlogPosting)
  const isSpecificHardware = 
    normPath.includes('zip-49g') ||
    normPath.includes('zip-47g') ||
    normPath.includes('zip-45g') ||
    normPath.includes('zip-43g') ||
    normPath.includes('z-23ge') ||
    normPath.includes('z23g') ||
    normPath.includes('z-22g') ||
    normPath.includes('z-21i') ||
    normPath.includes('mx-series') ||
    normPath.includes('mx-se');

  if (isSpecificHardware) {
    // Only actual hardware products receive Product schema
    let prodName = 'Zultys IP Phone';
    let prodImage: string | undefined;
    if (normPath.includes('zip-49g')) {
      prodName = 'Zultys ZIP 49G Smart Media Phone';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-zip-49g-ip-phone.jpg';
    } else if (normPath.includes('zip-47g')) {
      prodName = 'Zultys ZIP 47G Business Gigabit Phone';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-zip-47g-ip-phone.jpg';
    } else if (normPath.includes('zip-45g')) {
      prodName = 'Zultys ZIP 45G High-Performance Phone';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-zip-45g-ip-phone.jpg';
    } else if (normPath.includes('zip-43g')) {
      prodName = 'Zultys ZIP 43G Entry Gigabit Phone';
    } else if (normPath.includes('z-23ge') || normPath.includes('z23g')) {
      prodName = 'Zultys Z 23GE IP Phone';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-Z-23GE-ip-phone.jpg';
    } else if (normPath.includes('z-22g')) {
      prodName = 'Zultys Z 22G IP Phone';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-Z-22G-ip-phone.jpg';
    } else if (normPath.includes('z-21i')) {
      prodName = 'Zultys Z 21i IP Phone';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-Z-21i-ip-phone.jpg';
    } else if (normPath.includes('mx-series')) {
      prodName = 'Zultys MX Series IP PBX';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-mx250-phone-system.jpg';
    } else if (normPath.includes('mx-se')) {
      prodName = 'Zultys MX-SE IP-PBX Appliance';
      prodImage = 'https://images.dallasfortworthzultys.com/dallas-fort-worth-zultys-mx-se-phone-system.jpg';
    }

    const productNode: Record<string, any> = {
      '@type': 'Product',
      '@id': `${canonicalUrl}#product`,
      name: prodName,
      description: description,
      url: canonicalUrl,
      brand: {
        '@type': 'Brand',
        name: 'Zultys'
      }
    };
    if (prodImage) {
      productNode.image = prodImage;
    }

    graphNodes.push(productNode);
  } else if ((normPath.startsWith('/blog/')) || normPath.includes('blog-') || normPath.includes('-blog')) {
    // Blog Posting Schema
    graphNodes.push({
      '@type': 'BlogPosting',
      '@id': `${canonicalUrl}#blogpost`,
      headline: title,
      description: description,
      image: ogImage,
      author: {
        '@id': `${siteUrl}/#organization`
      },
      publisher: {
        '@id': `${siteUrl}/#organization`
      },
      mainEntityOfPage: {
        '@id': `${canonicalUrl}#webpage`
      },
      inLanguage: 'en-US'
    });
  } else if (cityName && cityName !== 'Dallas-Fort Worth') {
    // LocalBusiness / ProfessionalService schema for local service area routes
    const coords = serverCityCoordinates[cityName] || { lat: 32.7555, lng: -97.3308, zip: '76102' };
    graphNodes.push({
      '@type': 'ProfessionalService',
      '@id': `${canonicalUrl}#localbusiness`,
      name: `DFW Business Communications - ${cityName} Zultys Partner`,
      url: canonicalUrl,
      image: ogImage,
      telephone: '+1-817-231-2962',
      parentOrganization: {
        '@id': `${siteUrl}/#organization`
      },
      areaServed: {
        '@type': 'City',
        name: cityName,
        sameAs: `https://en.wikipedia.org/wiki/${cityName.replace(/\s+/g, '_')},_Texas`
      }
    });

    // Service node for local route
    graphNodes.push({
      '@type': 'Service',
      '@id': `${canonicalUrl}#service`,
      name: `Business Phone Systems & VoIP in ${cityName}`,
      serviceType: 'TelecommunicationsService',
      provider: {
        '@id': `${siteUrl}/#organization`
      },
      areaServed: {
        '@type': 'City',
        name: cityName
      }
    });
  } else {
    // General Services/Solutions
    graphNodes.push({
      '@type': 'Service',
      '@id': `${canonicalUrl}#service`,
      name: title.split('|')[0].trim(),
      serviceType: 'TelecommunicationsService',
      provider: {
        '@id': `${siteUrl}/#organization`
      },
      areaServed: {
        '@type': 'AdministrativeArea',
        name: 'Dallas-Fort Worth Metroplex, TX'
      }
    });
  }

  // FAQ Schema only on pages that visibly publish these FAQs (FAQ page + the
  // cloud / installation / pricing / support pages given page FAQs in PR #9).
  const FAQ_ROUTES = new Set(['/zultys-faq','/zultys-cloud-services','/fort-worth-zultys-cloud-services','/fort-worth-zultys-cloud-phone-system','/fort-worth-zultys-installation','/zultys-pricing','/zultys-support','/fort-worth-zultys-support']);
  if (FAQ_ROUTES.has(normPath)) graphNodes.push({
    '@type': 'FAQPage',
    '@id': `${canonicalUrl}#faq`,
    mainEntity: [
      {
        '@type': 'Question',
        name: `Can we port our existing phone numbers to Zultys?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. DFW Business Communications manages the entire telephone number porting process with your current carrier to ensure a seamless, planned cutover.`
        }
      },
      {
        '@type': 'Question',
        name: `Does Zultys support mobile and remote employees?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Yes. The Zultys Advanced Communicator (ZAC) desktop client and MXmobile iOS/Android applications provide full access to office extensions, video meetings, and chat from anywhere.`
        }
      },
      {
        '@type': 'Question',
        name: `How quickly can local technicians respond in Dallas-Fort Worth?`,
        acceptedAnswer: {
          '@type': 'Answer',
          text: `Our engineers are based in Fort Worth and serve the Dallas-Fort Worth Metroplex, with 24/7 emergency support for existing clients. Call 817-231-2962 for current availability.`
        }
      }
    ]
  });

  const singleJsonLdScript = `<script type="application/ld+json">
${JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': graphNodes
}, null, 2)}
</script>`;

  // 5. Build our clean set of SEO head tags
  const seoHeadTags = [
    `<!-- Dynamic SEO Injection -->`,
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="keywords" content="${keywords}" />`,
    `<link rel="canonical" href="${canonicalUrl}" />`,
    `<meta name="robots" content="${robotsDirective}" />`,
    `<meta name="googlebot" content="${googlebotDirective}" />`,
    `<meta name="author" content="DFW Business Communications" />`,
    `<meta name="geo.region" content="US-TX" />`,
    `<meta name="geo.placename" content="${cityName === 'Dallas-Fort Worth' ? 'Fort Worth, Dallas' : cityName + ', TX'}" />`,
    `<meta name="geo.position" content="32.7555;-97.3308" />`,
    `<meta name="ICBM" content="32.7555, -97.3308" />`,
    `<!-- Open Graph -->`,
    `<meta property="og:type" content="${normPath.startsWith('/blog/') ? 'article' : 'website'}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${canonicalUrl}" />`,
    `<meta property="og:site_name" content="DFW Business Communications" />`,
    `<meta property="og:image" content="${ogImage}" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<!-- Twitter -->`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${ogImage}" />`,
    `<meta name="twitter:url" content="${canonicalUrl}" />`,
    `<!-- Unified Schema.org Graph -->`,
    singleJsonLdScript,
    `<!-- End Dynamic SEO Injection -->`
  ].join('\n    ');

  // 6. Clean up the existing template
  let cleanedHtml = html;
  cleanedHtml = cleanedHtml.replace(/<title>[\s\S]*?<\/title>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+content="[^"]*"\s+name="description"\s*\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+name="keywords"\s+content="[^"]*"\s*\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+content="[^"]*"\s+name="keywords"\s*\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<link\s+href="[^"]*"\s+rel="canonical"\s*\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+(name|property)="robots"[\s\S]*?\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+(name|property)="googlebot"[\s\S]*?\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+(name|property)="og:[\s\S]*?\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<meta\s+(name|property)="twitter:[\s\S]*?\/?>/gi, '');
  cleanedHtml = cleanedHtml.replace(/<script\s+type="application\/ld\+json"[\s\S]*?<\/script>/gi, '');

  // 7. Inject our clean set right after <head>
  cleanedHtml = cleanedHtml.replace(/<head>/i, `<head>\n    ${seoHeadTags}`);

  // 8. CRITICAL: Inject the crawlable, meaningful HTML body into <div id="root">
  const prerenderBody = generatePrerenderBody(normPath, title, description, cityName);
  cleanedHtml = cleanedHtml.replace(
    /<div id="root">([\s\S]*?)<\/div>/i,
    `<div id="root">\n${prerenderBody}\n</div>`
  );

  return cleanedHtml;
}

/**
 * Creates an HTML redirect document for alias/non-canonical routes
 */
function generateRedirectHtml(targetCanonicalPath: string): string {
  const fullUrl = `https://dallasfortworthzultys.com${targetCanonicalPath === '/' ? '' : targetCanonicalPath}`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0;url=${fullUrl}">
  <link rel="canonical" href="${fullUrl}">
  <meta name="robots" content="noindex, follow">
  <title>Redirecting...</title>
</head>
<body style="font-family: sans-serif; padding: 40px; text-align: center;">
  <p>This page has permanently moved. Redirecting to <a href="${fullUrl}">${fullUrl}</a>...</p>
</body>
</html>`;
}

// Perform Pre-rendering for each valid route
let successCount = 0;
let redirectCount = 0;
let errorCount = 0;

VALID_PATHS.forEach((route) => {
  try {
    let normPath = route.toLowerCase().split('?')[0].split('#')[0];
    if (normPath.endsWith('/') && normPath.length > 1) {
      normPath = normPath.slice(0, -1);
    }
    if (normPath === "") normPath = "/";

    const isRedirect = canonicalMap[normPath] && canonicalMap[normPath] !== normPath;
    const finalHtml = isRedirect 
      ? generateRedirectHtml(canonicalMap[normPath])
      : injectSEOMetadataAndBody(template, route);

    if (isRedirect) {
      redirectCount++;
    }

    if (route === "/" || route === "") {
      fs.writeFileSync(templatePath, finalHtml, "utf8");
      successCount++;
    } else {
      const relativeDirPath = route.startsWith("/") ? route.slice(1) : route;
      const targetPath = path.join(distPath, relativeDirPath);

      if (relativeDirPath.endsWith(".html") || relativeDirPath.includes(".")) {
        fs.mkdirSync(path.dirname(targetPath), { recursive: true });
        fs.writeFileSync(targetPath, finalHtml, "utf8");
      } else {
        fs.mkdirSync(targetPath, { recursive: true });
        fs.writeFileSync(path.join(targetPath, "index.html"), finalHtml, "utf8");
      }
      successCount++;
    }
  } catch (err) {
    console.error(`❌ FAILED to pre-render route: ${route}`, err);
    errorCount++;
  }
});

console.log(`\n🎉 STATIC PRE-RENDERING COMPLETED SUCCESSFULLY!`);
console.log(`✅ Processed ${successCount} total routes in 'dist/'.`);
console.log(`   - Fully Pre-rendered HTML Pages (indexable + intentionally noindex): ${successCount - redirectCount}`);
console.log(`   - 301 Meta-Redirect Alias Stubs: ${redirectCount}`);
if (errorCount > 0) {
  console.warn(`⚠️ Encountered errors on ${errorCount} pages.`);
}
console.log("==================================================\n");
