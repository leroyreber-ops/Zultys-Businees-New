import React, { useEffect } from 'react';
import { canonicalMap } from '../canonicalMap';
import { getCityNameFromPath } from '../utils/seoHelpers';

interface LocalBusinessSchemaProps {
  path?: string;
}

/**
 * Unified @graph JSON-LD for DFW Business Communications (Apex Entity Protocol).
 *
 * One connected graph per page: LocalBusiness (#organization) + WebSite +
 * WebPage + BreadcrumbList, plus a Service node (city pages get a localized
 * Service whose areaServed is that city) and an FAQPage node only where the
 * page's visible FAQ content matches.
 *
 * Verified business facts (from the site's own Contact page — do not invent):
 *   DFW Business Communications, 2203 8th Ave, Fort Worth, TX 76110
 *   (817) 231-2962 · info@dallasfortworthzultys.com
 *   Office hours Mon–Fri 8:00 AM–5:00 PM; 24/7 emergency support for clients.
 * The business is service-area based across the DFW metroplex: the single HQ
 * address above is used on every page. Per-city street addresses, per-city
 * geo pins, and the Zultys manufacturer's own social profiles were previously
 * published here as if they were this business's — all removed.
 */

const SITE_URL = 'https://dallasfortworthzultys.com';
const ORG_ID = `${SITE_URL}/#organization`;

const CORE_CITIES = [
  'Fort Worth',
  'Dallas',
  'Arlington',
  'Plano',
  'Irving',
  'Grand Prairie',
  'Frisco',
  'Lewisville',
  'Denton',
  'Garland',
  'Richardson',
  'Carrollton',
  'McKinney',
];

export function LocalBusinessSchema({ path }: LocalBusinessSchemaProps) {
  const currentPathname = path || window.location.pathname;

  const normalized =
    currentPathname.toLowerCase().endsWith('/') && currentPathname.length > 1
      ? currentPathname.toLowerCase().slice(0, -1)
      : currentPathname.toLowerCase();

  const canonicalPath = canonicalMap[normalized] || normalized;
  const canonicalUrl = `${SITE_URL}${canonicalPath === '/' ? '' : canonicalPath}`;

  const rawCity = getCityNameFromPath(currentPathname);
  const isCityPage = CORE_CITIES.includes(rawCity) || /^[A-Z][a-z]+( [A-Z][a-z]+)*$/.test(rawCity) && rawCity !== 'Dallas-Fort Worth' && normalized.length > 1 && !normalized.includes('product') && !normalized.includes('solution') && !normalized.includes('blog');
  const cityName = isCityPage ? rawCity : 'Dallas-Fort Worth';
  const isHome = normalized === '/' || normalized === '' || normalized === '/index.html';

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'LocalBusiness',
      '@id': ORG_ID,
      name: 'DFW Business Communications',
      alternateName: 'Dallas Fort Worth Zultys',
      url: SITE_URL,
      logo: 'https://images.dallasfortworthzultys.com/fort-worth-zultys-logo.jpg',
      image: 'https://images.dallasfortworthzultys.com/fort-worth-zultys-ip-phones-bg.jpg',
      description:
        'Authorized Zultys dealer and VoIP service provider serving Dallas, Fort Worth, and the entire DFW Metroplex. Zultys IP-PBX phone system installation, cloud unified communications, SIP trunking, and local support.',
      telephone: '+1-817-231-2962',
      email: 'info@dallasfortworthzultys.com',
      priceRange: '$$',
      address: {
        '@type': 'PostalAddress',
        streetAddress: '2203 8th Ave',
        addressLocality: 'Fort Worth',
        addressRegion: 'TX',
        postalCode: '76110',
        addressCountry: 'US',
      },
      geo: { '@type': 'GeoCoordinates', latitude: 32.7555, longitude: -97.3308 },
      openingHoursSpecification: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '08:00',
        closes: '17:00',
      },
      areaServed: [
        ...CORE_CITIES.map((name) => ({ '@type': 'City', name })),
        { '@type': 'AdministrativeArea', name: 'Dallas-Fort Worth Metroplex, TX' },
        {
          '@type': 'GeoCircle',
          geoMidpoint: { '@type': 'GeoCoordinates', latitude: 32.7555, longitude: -97.3308 },
          geoRadius: '80000',
        },
      ],
      knowsAbout: [
        { '@type': 'Thing', name: 'Voice over IP', sameAs: 'https://en.wikipedia.org/wiki/Voice_over_IP' },
        { '@type': 'Thing', name: 'IP PBX', sameAs: 'https://en.wikipedia.org/wiki/IP_PBX' },
        { '@type': 'Thing', name: 'Unified communications', sameAs: 'https://en.wikipedia.org/wiki/Unified_communications' },
        { '@type': 'Thing', name: 'SIP trunking', sameAs: 'https://en.wikipedia.org/wiki/SIP_trunking' },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Zultys Business Phone Systems & VoIP Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Zultys Cloud Phone Systems' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'On-Premise IP-PBX Installation' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'SIP Trunking' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Unified Communications (ZAC & MXmobile)' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Contact Center & Call Recording' } },
        ],
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+1-817-231-2962',
        contactType: 'sales and customer support',
        areaServed: 'US',
        availableLanguage: ['English'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: 'DFW Business Communications - Zultys VoIP DFW',
      publisher: { '@id': ORG_ID },
      inLanguage: 'en-US',
    },
    {
      '@type': 'WebPage',
      '@id': `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': ORG_ID },
      breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
      inLanguage: 'en-US',
    },
  ];

  // BreadcrumbList
  const breadcrumbItems: Record<string, unknown>[] = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
  ];
  if (!isHome) {
    let pageName = cityName;
    if (normalized.includes('/products')) pageName = 'Zultys Products';
    else if (normalized.includes('/solutions')) pageName = 'VoIP Solutions';
    else if (normalized.includes('/about')) pageName = 'About Us';
    else if (normalized.includes('/contact')) pageName = 'Contact';
    else if (normalized.includes('/blog')) pageName = 'Expert VoIP Blog';
    else if (normalized.includes('/zultys-faq')) pageName = 'Zultys FAQ';
    else if (normalized.includes('/pricing')) pageName = 'Pricing Plans';
    else if (normalized.includes('/free-voip-site-audit')) pageName = 'Free Audit';
    else if (normalized.includes('/case-studies')) pageName = 'Case Studies';
    else if (normalized.includes('/voip-glossary')) pageName = 'VoIP Glossary';
    breadcrumbItems.push({ '@type': 'ListItem', position: 2, name: pageName, item: canonicalUrl });
  }
  graph.push({
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: breadcrumbItems,
  });

  // Service node — city pages localize areaServed; the provider is always the
  // single HQ entity above (no per-city fake locations).
  if (isCityPage) {
    graph.push({
      '@type': 'Service',
      '@id': `${canonicalUrl}#service`,
      name: `Business VoIP & Zultys Phone Systems in ${cityName}`,
      description: `Enterprise-grade Zultys business phone systems, cloud hosted VoIP, IP-PBX installation, and certified engineering support for companies in ${cityName}, Texas.`,
      serviceType: 'TelecommunicationsService',
      provider: { '@id': ORG_ID },
      areaServed: {
        '@type': 'City',
        name: cityName,
        sameAs: `https://en.wikipedia.org/wiki/${cityName.replace(/\s+/g, '_')},_Texas`,
      },
    });

    // FAQPage — matches the FAQ content rendered on city pages.
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: [
        {
          '@type': 'Question',
          name: `Can we keep our existing ${cityName} phone numbers when migrating to Zultys?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Absolutely! We manage the entire number porting process, coordinating with your current carrier to ensure a seamless transition of all your direct dials, main lines, and toll-free numbers with a planned cutover on migration day.',
          },
        },
        {
          '@type': 'Question',
          name: 'What is the difference between Zultys Cloud and Zultys On-Premise?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Zultys Cloud is hosted in our secure, redundant data centers, offering low upfront costs, automatic software updates, and simple scalability. Zultys On-Premise utilizes a dedicated hardware appliance at your ${cityName} office, providing maximum control and local network survivability independent of internet connectivity.`,
          },
        },
        {
          '@type': 'Question',
          name: `Does Zultys support remote and mobile workers in ${cityName}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes, remote work is a core feature of the Zultys platform. Through the MXmobile app and secure softphone technology, employees can access their full office extensions, chat, and video tools from home or while traveling, with no complex VPN configuration required.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does DFW Business Communications provide local support?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Unlike nationwide providers who rely on remote call centers, we are based locally in the DFW Metroplex. We provide on-site installation, face-to-face staff training, and rapid on-site dispatch of certified technicians if physical support is ever needed at your ${cityName} facility.`,
          },
        },
      ],
    });
  }

  // Remove any rogue non-centralized JSON-LD (duplicates, ratings, reviews).
  useEffect(() => {
    const scriptTags = document.querySelectorAll('head > script[type="application/ld+json"]');
    scriptTags.forEach((tag) => {
      if (!tag.hasAttribute('data-centralized')) {
        try {
          const content = JSON.parse(tag.textContent || '{}');
          if (
            content['@type'] === 'LocalBusiness' ||
            content['@type'] === 'Organization' ||
            content['@type'] === 'WebSite' ||
            content['@type'] === 'Service' ||
            content['@type'] === 'AggregateRating' ||
            content['@type'] === 'Review' ||
            content.aggregateRating ||
            content.review
          ) {
            tag.remove();
          }
        } catch {
          tag.remove();
        }
      }
    });
  }, [currentPathname]);

  return (
    <script type="application/ld+json" data-centralized="true">
      {JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}
    </script>
  );
}
