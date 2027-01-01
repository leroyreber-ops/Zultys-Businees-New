import { seoOverrides } from './seoOverrides';
export { canonicalMap } from '../canonicalMap';

export interface SEOProps {
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  schemaType?: string;
  productSchema?: {
    name: string;
    description: string;
    brand: string;
    model?: string;
    price?: string;
    priceCurrency?: string;
    availability?: string;
    sku?: string;
    image?: string;
  };
  serviceSchema?: {
    name: string;
    description: string;
    provider: string;
    areaServed: string[];
    serviceType: string;
  };
  faqSchema?: {
    question: string;
    answer: string;
  }[];
  howToSchema?: {
    name: string;
    description: string;
    steps: {
      name: string;
      text: string;
      image?: string;
    }[];
  };
  additionalSchema?: object;
}

export function applySEO(props: SEOProps) {
  // Update Title
  document.title = props.title;

  // Update Meta Tags
  updateMetaTag('name', 'description', props.description);
  updateMetaTag('name', 'keywords', props.keywords);
  updateCanonicalLink(props.canonicalUrl);

  // Technical SEO
  updateMetaTag('name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
  updateMetaTag('name', 'googlebot', 'index, follow');
  updateMetaTag('name', 'author', 'DFW Business Communications');
  updateMetaTag('name', 'geo.region', 'US-TX');
  updateMetaTag('name', 'geo.placename', 'Fort Worth, Dallas');
  updateMetaTag('name', 'geo.position', '32.7555;-97.3308');
  updateMetaTag('name', 'ICBM', '32.7555, -97.3308');

  // Open Graph
  const ogTitle = props.ogTitle || props.title;
  const ogDescription = props.ogDescription || props.description;
  updateMetaTag('property', 'og:title', ogTitle);
  updateMetaTag('property', 'og:description', ogDescription);
  updateMetaTag('property', 'og:url', props.canonicalUrl);
  updateMetaTag('property', 'og:type', 'website');
  updateMetaTag('property', 'og:locale', 'en_US');
  updateMetaTag('property', 'og:site_name', 'DFW Business Communications');
  
  if (props.ogImage) {
    updateMetaTag('property', 'og:image', props.ogImage);
    updateMetaTag('property', 'og:image:width', '1200');
    updateMetaTag('property', 'og:image:height', '630');
  }

  // Twitter
  const twitterTitle = props.twitterTitle || props.title;
  const twitterDescription = props.twitterDescription || props.description;
  updateMetaTag('name', 'twitter:card', 'summary_large_image');
  updateMetaTag('name', 'twitter:title', twitterTitle);
  updateMetaTag('name', 'twitter:description', twitterDescription);
  if (props.ogImage) {
    updateMetaTag('name', 'twitter:image', props.ogImage);
  }

  // Schema.org JSON-LD
  updateSchema(props);
}

function updateMetaTag(attr: string, value: string, content: string) {
  let element = document.querySelector(`meta[${attr}="${value}"]`);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, value);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function updateCanonicalLink(url: string) {
  let element = document.querySelector('link[rel="canonical"]');
  if (!element) {
    element = document.createElement('link');
    element.setAttribute('rel', 'canonical');
    document.head.appendChild(element);
  }
  element.setAttribute('href', url);
}

function updateSchema(props: SEOProps) {
  // Remove existing dynamic schemas
  document.querySelectorAll('script[type="application/ld+json"][data-page-schema="true"]').forEach(el => el.remove());

  const schemas: any[] = [];

  // WebPage Schema
  const webPageSchema = {
    "@context": "https://schema.org",
    "@type": props.schemaType || "WebPage",
    "@id": `${props.canonicalUrl}#webpage`,
    "url": props.canonicalUrl,
    "name": props.title,
    "description": props.description,
    "isPartOf": { "@id": "https://dallasfortworthzultys.com/#website" },
    "about": { "@id": "https://dallasfortworthzultys.com/#organization" },
    "inLanguage": "en-US"
  };
  schemas.push(webPageSchema);

  // Product Schema
  if (props.productSchema) {
    const hasValidPrice = Boolean(
      props.productSchema.price &&
      !['0', '0.00', 'Contact for Quote', 'Call for price', 'Request quote', 'TBD'].includes(String(props.productSchema.price).trim())
    );

    const productSchema = {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${props.canonicalUrl}#product`,
      "name": props.productSchema.name,
      "description": props.productSchema.description,
      "url": props.canonicalUrl,
      "brand": { "@type": "Brand", "name": props.productSchema.brand },
      ...(props.productSchema.model && { "model": props.productSchema.model }),
      ...(props.productSchema.sku && { "sku": props.productSchema.sku }),
      ...(props.productSchema.image && { "image": props.productSchema.image }),
      ...(hasValidPrice && {
        "offers": {
          "@type": "Offer",
          "url": props.canonicalUrl,
          "priceCurrency": props.productSchema.priceCurrency || "USD",
          "price": props.productSchema.price,
          ...(props.productSchema.availability && { "availability": props.productSchema.availability }),
          "seller": {
            "@type": "Organization",
            "name": "DFW Business Communications",
            "url": "https://dallasfortworthzultys.com"
          }
        }
      })
    };
    schemas.push(productSchema);
  }

  // Service Schema
  if (props.serviceSchema) {
    const serviceSchema = {
      "@context": "https://schema.org",
      "@type": "Service",
      "name": props.serviceSchema.name,
      "description": props.serviceSchema.description,
      "serviceType": props.serviceSchema.serviceType,
      "provider": { "@id": "https://dallasfortworthzultys.com/#organization" },
      "areaServed": props.serviceSchema.areaServed.map(city => ({ "@type": "City", "name": city }))
    };
    schemas.push(serviceSchema);
  }

  // FAQ Schema
  if (props.faqSchema) {
    const faqSchema = {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": props.faqSchema.map(item => ({
        "@type": "Question",
        "name": item.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": item.answer
        }
      }))
    };
    schemas.push(faqSchema);
  }

  // HowTo Schema
  if (props.howToSchema) {
    const howToSchema = {
      "@context": "https://schema.org",
      "@type": "HowTo",
      "name": props.howToSchema.name,
      "description": props.howToSchema.description,
      "step": props.howToSchema.steps.map(step => ({
        "@type": "HowToStep",
        "name": step.name,
        "text": step.text,
        ...(step.image && { "image": step.image })
      }))
    };
    schemas.push(howToSchema);
  }

  // Additional Schema
  if (props.additionalSchema) {
    schemas.push(props.additionalSchema);
  }

  // Inject schemas
  schemas.forEach(schema => {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-page-schema', 'true');
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);
  });
}

export function applyProductSEO(name: string, description: string, url: string, keywords: string, extra?: any) {
  applySEO({
    title: `${name} Fort Worth | ${name} Dallas | DFW Business Communications`,
    description,
    keywords,
    canonicalUrl: url,
    schemaType: 'Product',
    productSchema: {
      name,
      description,
      brand: extra?.brand || 'Zultys',
      model: extra?.model,
      price: extra?.price,
      priceCurrency: extra?.price ? (extra?.priceCurrency || 'USD') : undefined,
      availability: extra?.price ? extra?.availability : undefined,
      sku: extra?.sku
    }
  });
}

export function applyServiceSEO(name: string, description: string, url: string, keywords: string, serviceType?: string) {
  applySEO({
    title: `${name} | Fort Worth Dallas DFW | DFW Business Communications`,
    description,
    keywords,
    canonicalUrl: url,
    schemaType: 'Service',
    serviceSchema: {
      name,
      description,
      provider: 'DFW Business Communications',
      areaServed: ['Fort Worth', 'Dallas', 'Arlington', 'Irving', 'Plano', 'Frisco', 'DFW Metroplex'],
      serviceType: serviceType || 'Telecommunications'
    }
  });
}

/**
 * Extracts and capitalizes the city name from a given URL path slug.
 */
export function getCityNameFromPath(path: string): string {
  const cleanPath = path.toLowerCase().replace(/^\//, '').replace(/\.html$/, '');
  if (!cleanPath || cleanPath === 'index' || cleanPath === 'home') return 'Dallas-Fort Worth';
  
  // Custom suffixes to strip from city pages
  const suffixes = [
    '-tx-zultys-phone-systems',
    '-tx-zultys-voip',
    '-tx-zultys-dealer',
    '-zultys-phone-systems',
    '-zultys-systems',
    '-zultys-phones',
    '-zultys-dealer',
    '-ip-pbx',
    '-voip-solutions',
    '-business-phone-systems',
    '-business-voip',
    '-zultys-solutions',
    '-zultys',
    '-phone-systems',
    '-phone-system',
    '-voip',
    '-business-phones',
    '-ip-phones',
    '-business-communications'
  ];
  
  let citySlug = cleanPath;
  let suffixMatched = true;
  while (suffixMatched) {
    suffixMatched = false;
    for (const suffix of suffixes) {
      if (citySlug.endsWith(suffix)) {
        citySlug = citySlug.slice(0, -suffix.length);
        suffixMatched = true;
        break;
      }
    }
  }
  
  // Hardcoded mappings for clean multi-word cities or abbreviations
  const cityMappings: Record<string, string> = {
    'fort-worth': 'Fort Worth',
    'dallas': 'Dallas',
    'grand-prairie': 'Grand Prairie',
    'north-richland-hills': 'North Richland Hills',
    'flower-mound': 'Flower Mound',
    'lake-worth': 'Lake Worth',
    'westworth-village': 'Westworth Village',
    'white-settlement': 'White Settlement',
    'hudson-oaks': 'Hudson Oaks',
    'willow-park': 'Willow Park',
    'dalworthington-gardens': 'Dalworthington Gardens',
    'westover-hills': 'Westover Hills',
    'edgecliff-village': 'Edgecliff Village',
    'richland-hills': 'Richland Hills',
    'sansom-park': 'Sansom Park',
    'van-alstyne': 'Van Alstyne',
    'farmersville': 'Farmersville',
    'blue-ridge': 'Blue Ridge',
    'honey-grove': 'Honey Grove',
    'dodd-city': 'Dodd City',
    'wolfe-city': 'Wolfe City',
    'caddo-mills': 'Caddo Mills',
    'royse-city': 'Royse City',
    'glenn-heights': 'Glenn Heights',
    'balch-springs': 'Balch Springs',
    'pilot-point': 'Pilot Point',
    'trophy-club': 'Trophy Club',
    'forest-hill': 'Forest Hill',
    'blue-mound': 'Blue Mound',
    'bartonville': 'Bartonville',
    'the-colony': 'The Colony',
    'little-elm': 'Little Elm',
    'cedar-hill': 'Cedar Hill',
    'red-oak': 'Red Oak',
    'haltom-city': 'Haltom City',
    'glen-rose': 'Glen Rose',
    'grandview': 'Grandview',
    'maypearl': 'Maypearl'
  };
  
  if (cityMappings[citySlug]) {
    return cityMappings[citySlug];
  }
  
  // Fallback split & capitalize
  return citySlug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Dynamically generates unique, elite, SEO-optimized title, description, and keywords
 * for any given page path, prioritizing search ranking for Zultys phone systems,
 * cloud systems, business connectivity, and VoIP solutions.
 */
export function generateEliteRawMetadata(path: string): { title: string; description: string; keywords: string } {
  const normalized = path.toLowerCase().endsWith('/') && path.length > 1
    ? path.toLowerCase().slice(0, -1)
    : path.toLowerCase();

  // 0. Check for daily Health Check / Automated Calibration overrides first
  if (seoOverrides && seoOverrides[normalized]) {
    return {
      title: seoOverrides[normalized].title || 'DFW Zultys Partner',
      description: seoOverrides[normalized].description || 'Zultys business phone systems and cloud VoIP in Dallas-Fort Worth.',
      keywords: 'Zultys business phone systems, DFW VoIP, Dallas business phones, Fort Worth telecommunications'
    };
  }

  // 1. Home / Root Page
  if (normalized === '' || normalized === '/' || normalized === '/index.html') {
    return {
      title: 'Business Phone Systems Dallas–Fort Worth | Zultys Solutions',
      description: 'Business phone systems and cloud VoIP for Dallas–Fort Worth — installation, number porting, training, and local Zultys support. Call 817-231-2962.',
      keywords: 'Zultys phone systems DFW, cloud phone system Dallas, VoIP solutions Fort Worth, Zultys DFW dealer, DFW business communications, business VoIP Texas'
    };
  }

  // 2. Comparison Pages (Zultys vs competitors)
  if (normalized.includes('-vs-') || normalized.includes('compare')) {
    let competitor = 'Competitors';
    if (normalized.includes('ringcentral')) competitor = 'RingCentral';
    else if (normalized.includes('8x8')) competitor = '8x8';
    else if (normalized.includes('teams')) competitor = 'Microsoft Teams';
    else if (normalized.includes('vonage')) competitor = 'Vonage';
    else if (normalized.includes('avaya')) competitor = 'Avaya';
    else if (normalized.includes('cisco')) competitor = 'Cisco';
    else if (normalized.includes('mitel')) competitor = 'Mitel';
    else if (normalized.includes('zoom')) competitor = 'Zoom Phone';
    else if (normalized.includes('goto')) competitor = 'GoToConnect';
    else if (normalized.includes('nextiva')) competitor = 'Nextiva';
    else if (normalized.includes('dialpad')) competitor = 'Dialpad';
    else if (normalized.includes('intermedia')) competitor = 'Intermedia';
    else if (normalized.includes('comcast')) competitor = 'Comcast Business';
    else if (normalized.includes('spectrum')) competitor = 'Spectrum Business';
    else if (normalized.includes('att')) competitor = 'AT&T Business';
    else if (normalized.includes('ooma')) competitor = 'Ooma';

    return {
      title: `Zultys vs ${competitor} | DFW Business Phone System Comparison`,
      description: `Comparing Zultys vs ${competitor} for Dallas-Fort Worth offices. Compare deployment options, local professional setup and support, and hybrid configurations for Dallas-Fort Worth offices.`,
      keywords: `Zultys vs ${competitor}, DFW business phone comparison, Zultys advantages, cloud VoIP comparison Dallas, ${competitor} alternatives Texas`
    };
  }

  // 3. Products & Hardware Pages
  if (
    normalized === '/products' ||
    normalized.startsWith('/products/') ||
    normalized.includes('zip-') || 
    normalized.includes('z-2') || 
    normalized.includes('gateways') || 
    normalized.includes('mx-series') || 
    normalized.includes('mx-se') || 
    normalized.includes('mxse') || 
    normalized.includes('/zac') || 
    normalized.includes('mxmobile') || 
    normalized.includes('mxconference')
  ) {
    let productName = 'Zultys IP Phones';
    if (normalized.includes('zip-49g')) productName = 'Zultys ZIP 49G Executive Smart Media IP Phone';
    else if (normalized.includes('zip-47g')) productName = 'Zultys ZIP 47G Business Gigabit IP Phone';
    else if (normalized.includes('zip-45g')) productName = 'Zultys ZIP 45G High-Performance IP Phone';
    else if (normalized.includes('zip-43g')) productName = 'Zultys ZIP 43G Entry-Level Gigabit IP Phone';
    else if (normalized.includes('z-23ge') || normalized.includes('z23g')) productName = 'Zultys Z-23GE Enterprise IP Phone';
    else if (normalized.includes('z-22g')) productName = 'Zultys Z-22G Business IP Phone';
    else if (normalized.includes('z-21i')) productName = 'Zultys Z-21i Wall-Mountable IP Phone';
    else if (normalized.includes('gateways')) productName = 'Zultys MXvirtual & Enterprise VoIP Gateways';
    else if (normalized.includes('mx-series') || normalized.includes('mx-series')) productName = 'Zultys MX Series Unified Communications Systems';
    else if (normalized.includes('mx-se') || normalized.includes('mxse')) productName = 'Zultys MXSE IP-PBX Hardware Appliance';
    else if (normalized.includes('zac')) productName = 'Zultys Advanced Communicator (ZAC) Unified Client';
    else if (normalized.includes('mxmobile') || normalized.includes('mobile-zac')) productName = 'Zultys MXmobile Unified Communications Smartphone App';
    else if (normalized.includes('mxconference')) productName = 'Zultys MXconference Multi-Party Video & Web Collaboration';

    return {
      title: `${productName} | DFW Zultys Dealer`,
      description: `Explore the elite features, data sheets, and local pricing for ${productName}. DFW Business Communications is your authorized DFW Zultys provider offering customized integration and on-site training.`,
      keywords: `${productName}, Zultys hardware Dallas, business IP phones DFW, Zultys SIP phones Fort Worth, office phone hardware Texas`
    };
  }

  // 4. Industry Verticals & Solutions
  if (
    normalized.includes('healthcare') ||
    normalized.includes('education') ||
    normalized.includes('professional-services') ||
    normalized.includes('real-estate') ||
    normalized.includes('retail-automotive') ||
    normalized.includes('multi-location') ||
    normalized.includes('enterprise') ||
    normalized.includes('small-business') ||
    normalized.includes('legal-firms') ||
    normalized.includes('financial-services') ||
    normalized.includes('manufacturing-logistics') ||
    normalized.includes('hospitality') ||
    normalized.includes('non-profit') ||
    normalized.includes('solutions')
  ) {
    let sector = 'Businesses';
    if (normalized.includes('healthcare')) sector = 'Healthcare Providers & Medical Clinics';
    else if (normalized.includes('education')) sector = 'Schools & K-12/Higher Education';
    else if (normalized.includes('professional-services')) sector = 'Professional Services & Consulting';
    else if (normalized.includes('real-estate')) sector = 'Real Estate Agencies & Brokerages';
    else if (normalized.includes('retail-automotive')) sector = 'Retailers & Automotive Dealerships';
    else if (normalized.includes('multi-location')) sector = 'Multi-Location Operations';
    else if (normalized.includes('enterprise')) sector = 'Large Enterprise Operations';
    else if (normalized.includes('small-business')) sector = 'Small to Medium Businesses (SMBs)';
    else if (normalized.includes('legal-firms')) sector = 'Law Firms & Legal Practices';
    else if (normalized.includes('financial-services')) sector = 'Financial Services & Investment Firms';
    else if (normalized.includes('manufacturing-logistics')) sector = 'Manufacturing, Warehousing & Logistics';
    else if (normalized.includes('hospitality')) sector = 'Hotels, Lodging & Hospitality';
    else if (normalized.includes('non-profit')) sector = 'Non-Profit Organizations';

    return {
      title: `Zultys VoIP Solutions for ${sector} | DFW Telecom`,
      description: `Incredibly secure, compliant, and features-rich Zultys VoIP phone systems designed specifically for ${sector} in Dallas-Fort Worth. Complete compliance support, CRM integration, and local engineers.`,
      keywords: `Zultys ${sector}, DFW business VoIP, cloud communications, HIPAA compliant phones, multi-location VoIP Texas, commercial phone systems`
    };
  }

  // 5. Utility / Core Pages
  if (normalized === '/about') {
    return {
      title: 'About DFW Business Communications | Certified Zultys Partner',
      description: 'We are an authorized Zultys partner serving Dallas-Fort Worth. Our certified on-site engineers, system architects, and support personnel design, install, and service business VoIP networks across DFW.',
      keywords: 'Zultys partner Dallas, VoIP provider Fort Worth, DFW Business Communications, certified Zultys technicians Texas'
    };
  }
  if (normalized === '/contact') {
    return {
      title: 'Contact Local DFW Zultys Phone Experts | Support & Custom Quotes',
      description: 'Get in touch with local certified Zultys engineers. Contact us for a free consultation, phone system design, custom VoIP pricing, rapid on-site troubleshooting, or hands-on training in DFW.',
      keywords: 'contact Zultys DFW, business phone support Dallas, VoIP quotes Fort Worth, local telecom help Texas'
    };
  }
  if (normalized === '/pricing' || normalized === '/zultys-pricing') {
    return {
      title: 'Zultys VoIP & Cloud Phone System Pricing | DFW Business Telecom',
      description: 'See what affects Zultys phone system pricing — phones, users, licenses, installation, and services — and request an itemized quote. Call 817-231-2962.',
      keywords: 'Zultys pricing, business phone system cost, VoIP subscription rates Dallas, cloud PBX price Fort Worth'
    };
  }
  if (normalized === '/cloud-services' || normalized === '/zultys-cloud-services') {
    return {
      title: 'Zultys Hosted Cloud Phone System & PBX | Dallas-Fort Worth VoIP',
      description: 'Enterprise-grade Zultys cloud-hosted phone systems for Dallas-Fort Worth businesses. Enjoy high-availability design, unified mobility, HD voice, and full local support without on-premise PBX maintenance.',
      keywords: 'Zultys cloud PBX, hosted business VoIP Dallas, cloud phone system Fort Worth, UCaaS Texas'
    };
  }
  if (normalized === '/products' || normalized === '/zultys-ip-phones') {
    return {
      title: 'Zultys IP Phones & Unified Communications Hardware | DFW Dealer',
      description: 'Explore our complete catalog of Zultys Gigabit desktop IP phones, touchscreens, wireless mobility handsets, and MX appliances engineered for maximum clarity and durability.',
      keywords: 'Zultys IP phones, ZIP 49G, ZIP 47G, enterprise desk phones, Zultys hardware Dallas Fort Worth'
    };
  }
  if (normalized === '/solutions') {
    return {
      title: 'Zultys Unified Communications & Business VoIP Solutions | DFW',
      description: 'Tailored enterprise VoIP solutions including contact centers, CRM integration, mobile office apps, Microsoft Teams calling, and hybrid telecommunications for North Texas.',
      keywords: 'Zultys solutions, unified communications DFW, contact center VoIP, Microsoft Teams integration Texas'
    };
  }
  if (normalized === '/free-audit') {
    return {
      title: 'Free VoIP & Telecom Network Readiness Audit | Dallas-Fort Worth',
      description: 'Apply for a free, comprehensive telecom and network audit. Our local certified engineers analyze your bandwidth, call flow, equipment, and current carrier bills to find major cost savings.',
      keywords: 'free VoIP audit, business phone check DFW, network readiness assessment Dallas, telecom audit Fort Worth'
    };
  }
  if (normalized === '/case-studies') {
    return {
      title: 'Zultys Client Case Studies & DFW VoIP Success Stories',
      description: 'Read real success stories of Dallas-Fort Worth businesses, healthcare centers, law offices, and educators that upgraded to Zultys VoIP. See how they improved reliability and cut costs.',
      keywords: 'Zultys success stories, business phone case studies DFW, VoIP implementation, telecom reviews Texas'
    };
  }
  if (normalized === '/voip-glossary') {
    return {
      title: 'Business VoIP, Cloud Phone & IP-PBX Glossary of Terms',
      description: 'Understand unified communications terminology. A complete glossary explaining SIP trunking, IP-PBX, hosted VoIP, latency, QoS, WebRTC, and specialized Zultys platform concepts.',
      keywords: 'VoIP glossary, telecom dictionary, SIP trunking definition, what is IP-PBX, cloud communications terms'
    };
  }
  if (normalized === '/our-team') {
    return {
      title: 'Meet Our Local DFW Certified Zultys Engineers & Tech Team',
      description: 'Say hello to the elite telecommunication professionals at DFW Business Communications. Meet our certified on-site support techs, VoIP architects, and deployment coordinators.',
      keywords: 'telecom engineers Dallas, VoIP technicians Fort Worth, Zultys support team, DFW Business Communications staff'
    };
  }
  if (normalized === '/certifications-awards') {
    return {
      title: 'Top Zultys Certified Partner Credentials & Telecom Awards',
      description: 'Review our advanced technical certifications, dealer honors, and industry awards. We maintain elite engineering credentials to deliver pristine-quality Zultys setups across DFW.',
      keywords: 'Zultys authorized dealer, certified telecom partner, award winning VoIP Dallas, IP-PBX credentials Fort Worth'
    };
  }
  if (normalized === '/user-guides') {
    return {
      title: 'Zultys Quick User Guides, Manuals & App Video Tutorials',
      description: 'Download official Zultys user guides, setup manuals, and video walkthroughs. Access training materials for Zultys ZIP IP phones, ZAC desktop applications, and MXmobile apps.',
      keywords: 'Zultys user guides, ZIP phone manuals, ZAC training video, MXmobile documentation download'
    };
  }
  if (normalized === '/privacy-policy') {
    return {
      title: 'Privacy Policy | DFW Business Communications',
      description: 'Review the privacy guidelines of DFW Business Communications. We are committed to protecting our clients\' data, communications information, and digital privacy.',
      keywords: 'privacy policy, business communications data privacy, security protocols'
    };
  }
  if (normalized === '/terms-of-service') {
    return {
      title: 'Terms of Service | DFW Business Communications',
      description: 'Read the official terms and service conditions of DFW Business Communications for the deployment, installation, and engineering support of Zultys IP systems.',
      keywords: 'terms of service, telecom agreement, service level terms'
    };
  }
  if (normalized.includes('blog')) {
    let postTitle = 'VoIP Insights & Telecom Blog';
    if (normalized.includes('best-choice')) {
      postTitle = 'Why Zultys is the Best VoIP Choice for DFW Businesses';
    } else if (normalized.includes('cloud-vs-on-premise')) {
      postTitle = 'Zultys Cloud vs. On-Premise IP-PBX: DFW Office Guide';
    } else if (normalized.includes('network-optimization')) {
      postTitle = 'How to Optimize Your Local Network for Perfect VoIP Voice Quality';
    }
    return {
      title: `${postTitle} | DFW Zultys Blog`,
      description: `Read our certified telecom expert analysis on: ${postTitle}. Learn practical advice to maximize network performance and reduce business communication costs.`,
      keywords: 'VoIP blog, business telecom tips Dallas, Zultys news, cloud communications guides Fort Worth'
    };
  }
  if (
    normalized.includes('support') ||
    normalized.includes('on-premise') ||
    normalized.includes('hybrid') ||
    normalized.includes('contact-center') ||
    normalized.includes('installation') ||
    normalized.includes('training') ||
    normalized.includes('migration') ||
    normalized.includes('crm') ||
    normalized.includes('remote') ||
    normalized.includes('security')
  ) {
    let topic = 'Business Communications';
    if (normalized.includes('support')) topic = 'Zultys Support & Maintenance';
    else if (normalized.includes('on-premise')) topic = 'On-Premise Zultys IP-PBX Servers & Hardware Appliances';
    else if (normalized.includes('hybrid')) topic = 'Flexible Hybrid Zultys Phone Systems';
    else if (normalized.includes('contact-center')) topic = 'Enterprise Omnichannel Zultys Contact Center Call Routing';
    else if (normalized.includes('installation')) topic = 'Professional On-Site VoIP Installation & Cabling';
    else if (normalized.includes('training')) topic = 'Custom Hands-on Staff & Administrator Zultys Training';
    else if (normalized.includes('migration')) topic = 'Seamless Legacy System to Zultys Migration Guide';
    else if (normalized.includes('crm')) topic = 'Salesforce, Hubspot & Custom CRM Zultys Telephony Integration';
    else if (normalized.includes('remote')) topic = 'Remote & Hybrid Worker Secure VoIP Communications';
    else if (normalized.includes('security')) topic = 'Zultys VoIP Cybersecurity, Encryption & HIPAA Standards';

    return {
      title: `${topic} | Dallas-Fort Worth`,
      description: `${topic} for Dallas-Fort Worth businesses from DFW Business Communications — local design, installation, training, and support. Call 817-231-2962.`,
      keywords: `${topic}, Zultys services Dallas, VoIP support Fort Worth, business communications help Texas, unified communications setup`
    };
  }

  // 6. City Service Pages (Fallback dynamic generator for over 100+ cities!)
  const cityName = getCityNameFromPath(normalized);
  return {
    title: `Zultys Business Phone Systems ${cityName} TX | Cloud VoIP & IP PBX`,
    description: `Expert ${cityName}, TX Zultys business phone systems and cloud VoIP solutions. DFW Business Communications is your authorized local Zultys partner providing expert on-site setup, number porting, and 24/7 technical support.`,
    keywords: `Zultys ${cityName} TX, business phone systems ${cityName} TX, VoIP solutions ${cityName} Texas, office phone systems ${cityName}, ${cityName} Zultys dealer, cloud phone system ${cityName} TX, DFW VoIP`
  };
}

/**
 * Helper to dynamically append/prefix focus keywords to document titles
 * based on slug/category, keeping them strictly under 60 characters for SEO.
 */
function enhanceTitleWithFocusKeywords(title: string, path: string): string {
  const lp = path.toLowerCase();

  // If path is root, return a highly optimized home page title under 60 characters
  if (lp === '/' || lp === '/index.html' || lp === '') {
    return 'Business Phone Systems Dallas–Fort Worth | Zultys Solutions';
  }

  let cleanTitle = title
    .replace(/\s*\|\s*DFW Zultys Dealer/gi, '')
    .replace(/\s*\|\s*Dallas-Fort Worth/gi, '')
    .replace(/\s*\|\s*Dallas Fort Worth Zultys/gi, '')
    .replace(/\s*\|\s*DFW Telecom/gi, '')
    .replace(/\s*\|\s*Cloud VoIP & IP PBX/gi, '')
    .replace(/\s*\|\s*VoIP & IP PBX Solutions/gi, '')
    .replace(/\s*\|\s*DFW Zultys Blog/gi, '')
    .trim();

  let enhanced = cleanTitle;

  // 1. Hardware/Device/Phone specific paths (prioritize over city prefix)
  if (
    lp.includes('zip-') || 
    lp.includes('z-2') || 
    lp.includes('gateways') || 
    lp.includes('mx-series') || 
    lp.includes('mxse') || 
    lp.includes('mx-se') ||
    lp.includes('zac') || 
    lp.includes('mxmobile') || 
    lp.includes('mxconference')
  ) {
    if (cleanTitle.length > 35) {
      enhanced = `${cleanTitle.split('|')[0].trim()} | Zultys Phones`;
    } else {
      enhanced = `${cleanTitle} | Zultys VoIP Phones`;
    }
  }
  // 2. Pricing specific paths
  else if (lp.includes('pricing')) {
    enhanced = 'Zultys Phone System Pricing | DFW VoIP Plans';
  }
  // 3. Cloud specific paths
  else if (lp.includes('cloud')) {
    enhanced = `Zultys Cloud Phone System | Hosted Business VoIP`;
  }
  // 4. Dallas specific paths
  else if (lp.includes('dallas') && !lp.includes('fort-worth')) {
    enhanced = `Zultys Phone Systems Dallas | VoIP Provider`;
  }
  // 5. Fort Worth specific paths
  else if (lp.includes('fort-worth') && !lp.includes('dallas')) {
    enhanced = cleanTitle.length >= 15 ? cleanTitle : `Zultys Phone Systems Fort Worth | Business VoIP`;
  }
  // 5. Solution/vertical paths
  else if (
    lp.includes('healthcare') ||
    lp.includes('education') ||
    lp.includes('professional-services') ||
    lp.includes('real-estate') ||
    lp.includes('retail-automotive') ||
    lp.includes('multi-location') ||
    lp.includes('enterprise') ||
    lp.includes('small-business') ||
    lp.includes('legal-firms') ||
    lp.includes('financial-services') ||
    lp.includes('manufacturing-logistics') ||
    lp.includes('hospitality') ||
    lp.includes('non-profit') ||
    lp.includes('solutions')
  ) {
    const serviceName = cleanTitle.replace(/^Zultys VoIP Solutions for\s+/gi, '').split('|')[0].trim();
    enhanced = `Zultys VoIP for ${serviceName} | DFW Phone Systems`;
  }
  // 6. Compare/VS paths
  else if (lp.includes('-vs-') || lp.includes('compare')) {
    const vsName = cleanTitle.replace(/^Best Business Phone Systems\s*\|\s*/gi, '').split('|')[0].trim();
    enhanced = `${vsName} | DFW Business VoIP Comparison`;
  }
  // 7. General City Page fallback
  else {
    const cityName = getCityNameFromPath(lp);
    if (cityName && cityName !== 'Dallas-Fort Worth') {
      enhanced = `Zultys Phone Systems ${cityName} TX | VoIP & Cloud PBX`;
    } else {
      enhanced = `${cleanTitle} | DFW Zultys Partner`;
    }
  }

  // Double check length. If still over 60 characters, aggressively truncate and add clean branding.
  if (enhanced.length > 60) {
    const parts = enhanced.split('|');
    const primaryPart = parts[0].trim();
    if (primaryPart.length <= 50) {
      enhanced = `${primaryPart} | Zultys DFW`;
    } else {
      enhanced = primaryPart.slice(0, 57) + '...';
    }
  }

  return enhanced;
}

/**
 * Batch 1 (2026-12-31 indexing diagnosis): exact title overrides for the 20 URLs
 * that shared 6 duplicate titles. Each URL below gets a unique title reflecting
 * its distinct angle; the designated primary page of each group keeps its
 * existing title (not listed here). Descriptions/keywords stay generated.
 */
const PAGE_TITLE_OVERRIDES: Record<string, string> = {
  // Group: "Zultys VoIP for Businesses | DFW Phone Systems" x6
  '/solutions': 'Zultys Unified Communications & VoIP Solutions | DFW',
  '/remote-work-solutions': 'Remote & Hybrid Work VoIP Solutions | Zultys DFW',
  '/bedford-zultys-solutions': 'Zultys Phone Systems Bedford TX | VoIP & Cloud PBX',
  '/frisco-voip-solutions': 'Zultys Phone Systems Frisco TX | VoIP & Cloud PBX',
  '/lewisville-voip-solutions': 'Zultys Phone Systems Lewisville TX | VoIP & Cloud PBX',
  '/watauga-voip-solutions': 'Zultys Phone Systems Watauga TX | VoIP & Cloud PBX',
  // Group: "Zultys Cloud Phone System | Hosted Business VoIP" x5
  // (primary /zultys-cloud-services keeps that title)
  '/fort-worth-zultys-cloud-services': 'Zultys Cloud Phone Services in Fort Worth, TX | Hosted VoIP',
  '/fort-worth-zultys-cloud-phone-system': 'Fort Worth Zultys Cloud Phone System | DFW VoIP',
  '/dallas-zultys-cloud-phones': 'Zultys Cloud Phone System in Dallas, TX | Hosted VoIP',
  '/blog/on-premise-vs-cloud-which-zultys-deployment-is-right-for-you': 'On-Premise vs. Cloud: Which Zultys Deployment Is Right for You?',
  // Group: "Zultys Business Phone Systems Fort Worth TX" x3
  // (primary /fort-worth-zultys-business-phone-systems keeps that title)
  '/fort-worth-zultys-systems': 'Fort Worth Zultys Phone Systems | Cloud, Hybrid & On-Premise',
  '/fort-worth-zultys-voip-phone-system': 'Zultys VoIP Phone System in Fort Worth, TX | DFW',
  // Group: "Zultys Phone Systems Dallas | VoIP Provider" x2
  // (primary /dallas-zultys-phones keeps that title)
  '/case-studies/healthcare-zultys-migration-dallas': 'Healthcare Zultys Migration in Dallas | Case Study',
  // Group: "Zultys VoIP Solutions for Small to Medium Businesses (SMBs)" x2
  // (primary /fort-worth-zultys-small-business keeps that title)
  '/fort-worth-zultys-phone-system-small-business': 'Zultys Phone Systems for Fort Worth Small Businesses',
  // Group: "Zultys vs Competitors | DFW Business VoIP Comparison" x2
  // (primary /zultys-vs-competitors keeps that title)
  '/zultys-vs-dfw-local-telecoms': 'Zultys vs DFW Local Telecom Providers | Comparison'
};


/**
 * Sweep (2027-01-01): unique meta descriptions for the 25 URLs that shared
 * 9 duplicate descriptions. Each is page-specific and uses only documented
 * facts (services, local design/installation/training/support, porting,
 * 817-231-2962). Titles unchanged.
 */
const PAGE_DESCRIPTION_OVERRIDES: Record<string, string> = {
  '/bedford-zultys-solutions': 'Zultys business phone systems for Bedford, TX offices — cloud, hybrid, and on-premise VoIP with local design, installation, number porting, training, and support from DFW Business Communications.',
  '/frisco-voip-solutions': 'Zultys VoIP and cloud phone systems for Frisco, TX businesses, with local system design, professional installation, number porting, staff training, and ongoing support. Call 817-231-2962.',
  '/lewisville-voip-solutions': 'Zultys phone systems and hosted VoIP for Lewisville, TX offices — design, installation, porting, and training handled locally by DFW Business Communications.',
  '/remote-work-solutions': 'Zultys remote and hybrid work phone solutions for DFW teams: ZAC desktop and MXmobile apps keep office extensions, video, and chat working from anywhere, with local setup and support.',
  '/solutions': 'Zultys unified communications solutions for Dallas-Fort Worth businesses — cloud, hybrid, and on-premise phone systems, contact center, Microsoft Teams calling, and CRM integration with local support.',
  '/watauga-voip-solutions': 'Zultys VoIP phone systems for Watauga, TX businesses, installed and supported locally — cloud or on-premise options, number porting, and hands-on staff training.',
  '/blog': 'VoIP and business phone system articles from DFW Business Communications — Zultys cloud vs on-premise guidance, network optimization tips, and DFW small-business phone advice.',
  '/blog/how-to-optimize-your-office-network-for-voip-performance': 'How to optimize your office network for VoIP performance: bandwidth, QoS, switching, and cabling steps that keep Zultys calls clear, from DFW Business Communications.',
  '/blog/on-premise-vs-cloud-which-zultys-deployment-is-right-for-you': 'On-premise vs cloud Zultys deployment compared for DFW offices — control, cost structure, survivability, and growth factors, plus when a hybrid design fits best.',
  '/zultys-vs-competitors': 'Compare Zultys with national VoIP competitors for Dallas-Fort Worth offices: deployment options, local installation and support, and total cost factors explained by DFW Business Communications.',
  '/zultys-vs-dfw-local-telecoms': 'Zultys vs DFW local telecom providers — how a national platform with a local Fort Worth dealer compares on features, installation, training, and ongoing support.',
  '/blog/why-zultys-is-the-best-choice-for-dfw-small-businesses': 'Why DFW small businesses choose Zultys phone systems: one platform for voice, mobile, and video, with local Fort Worth design, installation, and support.',
  '/fort-worth-zultys-phone-system-small-business': 'Zultys phone systems sized for Fort Worth small businesses — right-sized lines and phones, local installation, number porting, and training from DFW Business Communications.',
  '/fort-worth-zultys-small-business': 'Small-business Zultys VoIP in Fort Worth, TX: cloud and on-premise options that grow with your team, installed and supported by local engineers. Call 817-231-2962.',
  '/case-studies/healthcare-zultys-migration-dallas': 'Case study: a Dallas healthcare provider migrated to Zultys VoIP — the deployment approach, HIPAA-focused configuration, and local support model from DFW Business Communications.',
  '/fort-worth-zultys-healthcare': 'Zultys VoIP for Fort Worth healthcare providers and medical clinics — HIPAA-focused phone systems with local design, installation, training, and support.',
  '/fort-worth-zultys-business-phone-systems': 'Business phone systems in Fort Worth, TX from DFW Business Communications — Zultys cloud, hybrid, and on-premise VoIP with on-site setup, number porting, and 24/7 emergency support for existing clients.',
  '/fort-worth-zultys-systems': 'Fort Worth Zultys systems explained: MX on-premise appliances, cloud hosting, and hybrid designs compared, with local installation and support from DFW Business Communications.',
  '/fort-worth-zultys-voip-phone-system': 'Zultys VoIP phone systems in Fort Worth, TX — HD voice desk phones, ZAC and mobile apps, and local design, installation, and support. Call 817-231-2962 for an itemized quote.',
  '/fort-worth-zultys-education': 'Zultys phone systems for Fort Worth schools and education campuses — campus-wide calling, safety-focused configuration, and local installation, training, and support.',
  '/zultys-for-education': 'Zultys VoIP solutions for schools, K-12 districts, and higher education in Dallas-Fort Worth, with local system design, installation, and support from DFW Business Communications.',
  '/fort-worth-zultys-real-estate': 'Zultys VoIP for Fort Worth real estate agencies and brokerages — mobile apps that keep agents reachable on their office number, with local setup and support.',
  '/zultys-for-real-estate': 'Zultys phone systems for Dallas-Fort Worth real estate teams: desk phones, mobile and desktop apps, and multi-office options, installed and supported locally.',
  '/fort-worth-zultys-support': 'Zultys support and maintenance in Fort Worth, TX — local technicians, system changes, training, and 24/7 emergency support for existing clients. Call 817-231-2962.',
  '/zultys-support': 'Zultys support for Dallas-Fort Worth businesses from DFW Business Communications — local design, installation, training, and maintenance help. Call 817-231-2962.'
};

export function generateEliteMetadata(path: string): { title: string; description: string; keywords: string } {
  const metadata = generateEliteRawMetadata(path);
  const normalized = path.toLowerCase().endsWith('/') && path.length > 1
    ? path.toLowerCase().slice(0, -1)
    : path.toLowerCase();
  const titleOverride = PAGE_TITLE_OVERRIDES[normalized];
  const descriptionOverride = PAGE_DESCRIPTION_OVERRIDES[normalized];
  return {
    title: titleOverride || enhanceTitleWithFocusKeywords(metadata.title, path),
    description: descriptionOverride || metadata.description,
    keywords: metadata.keywords
  };
}

/**
 * Generates standard robots.txt content with clear crawling directives and sitemap reference.
 * Disallows /admin/ and /seo-dashboard paths for all crawlers to protect management portals.
 */
export function generateRobotsTxt(siteUrl: string = "https://dallasfortworthzultys.com"): string {
  const cleanSiteUrl = siteUrl.replace(/\/$/, "");
  return `# ===================================================
# ROBOTS.TXT FOR DALLAS FORT WORTH ZULTYS VoIP
# Optimized for maximum organic crawl efficiency
# ===================================================

User-agent: *
Allow: /
Disallow: /admin/
Disallow: /seo-dashboard
Disallow: /citation-health
Disallow: /seo-admin

# ---------------------------------------------------
# AI Search Crawlers (Agency Standard: explicitly allowed, never blocked)
# ChatGPT, Perplexity, Claude, Google AI, Apple Intelligence / Siri
# ---------------------------------------------------
User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Perplexity-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: Claude-User
Allow: /

User-agent: Google-Extended
Allow: /

User-agent: Applebot
Allow: /

User-agent: Applebot-Extended
Allow: /

User-agent: meta-externalagent
Allow: /

User-agent: Amazonbot
Allow: /

User-agent: DuckAssistBot
Allow: /

# Sitemap link to facilitate rapid URL discovery and indexation
Sitemap: ${cleanSiteUrl}/sitemap.xml
`;
}


