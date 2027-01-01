// Hero images — verified Jan 1, 2027 (hero fix batch).
// Every image below was downloaded at the served size (1920px wide) and
// VISUALLY VIEWED to confirm it shows what its key claims. Do not rename a
// key to a different photo without viewing the replacement first — the old
// ZULTYS_FORT_WORTH_BG constant pointed at a Dublin, Ireland street photo
// for years because nobody looked at it.
//
// Sources / credits:
// - fwSkyline: "Downtown Fort Worth" by DerekAyala27, Wikimedia Commons,
//   CC BY — https://commons.wikimedia.org/wiki/File:Downtown_Ft_Worth.jpg
//   (real downtown Fort Worth skyline across the Trinity River, 3591x1922 orig)
// - Pexels photos (free license): callCenter 7682352, callCenterBright 8867473,
//   supportFloor 5453808, patchPanel 4682187, serverEngineer 1181354,
//   serverRack 1148820, deskPhone 7580908
// - Unsplash photos (free license): all others, photo IDs in the URLs.

export interface HeroImage {
  src: string;
  alt: string;
}

const u = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1920&q=80`;
const p = (id: number) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=1920`;

export const HERO_IMAGES = {
  fwSkyline: {
    src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Downtown_Ft_Worth.jpg/1920px-Downtown_Ft_Worth.jpg',
    alt: 'Downtown Fort Worth skyline across the Trinity River',
  },
  callCenter: {
    src: p(7682352),
    alt: 'Contact center agents wearing headsets helping callers at their workstations',
  },
  callCenterBright: {
    src: p(8867473),
    alt: 'Support team wearing headsets at computers in a bright office',
  },
  supportFloor: {
    src: p(5453808),
    alt: 'Customer support representatives wearing headsets at their desks',
  },
  patchPanel: {
    src: p(4682187),
    alt: 'Network patch panel with neatly connected fiber and Ethernet cables',
  },
  serverEngineer: {
    src: p(1181354),
    alt: 'Engineer with a laptop standing in front of server racks',
  },
  serverRack: {
    src: p(1148820),
    alt: 'Close-up of server hardware with status lights in a data center',
  },
  deskPhone: {
    src: p(7580908),
    alt: 'Hand dialing a Zultys-style IP desk phone on an office desk',
  },
  cloudTeam: {
    src: u('photo-1522202176988-66273c2fd55f'),
    alt: 'Colleagues working together on laptops, connected by cloud phone tools',
  },
  devicesDesk: {
    src: u('photo-1519389950473-47ba0277781c'),
    alt: 'Laptops, phones and headsets on a shared office desk',
  },
  meeting: {
    src: u('photo-1542744173-8e7e53415bb0'),
    alt: 'Business team in a meeting around a conference table with laptops',
  },
  consulting: {
    src: u('photo-1454165804606-c3d57bc86b40'),
    alt: 'Consultant reviewing plans and documents with a client on a laptop',
  },
  towers: {
    src: u('photo-1486406146926-c627a92ad1ab'),
    alt: 'Corporate office towers viewed from street level',
  },
  healthcare: {
    src: u('photo-1576091160399-112ba8d25d1d'),
    alt: 'Physician in a white coat holding a phone, with a stethoscope',
  },
  legal: {
    src: u('photo-1589829545856-d10d557cf95f'),
    alt: 'Lady Justice statue holding balanced scales',
  },
  education: {
    src: u('photo-1509062522246-3755977927d7'),
    alt: 'Teacher leading a class of students in a bright classroom',
  },
  hospitality: {
    src: u('photo-1611892440504-42a792e24d32'),
    alt: 'Hotel guest room with a desk and garden view',
  },
  retail: {
    src: u('photo-1441986300917-64674bd600d8'),
    alt: 'Inside a retail clothing store with stocked shelves and racks',
  },
  logistics: {
    src: u('photo-1553413077-190dd305871c'),
    alt: 'Warehouse aisle with tall stocked shelving on both sides',
  },
  realEstate: {
    src: u('photo-1560518883-ce09059eeffa'),
    alt: 'Model house and house keys on a desk at a real estate closing',
  },
  smallBusiness: {
    src: u('photo-1556740738-b6a63e27c4df'),
    alt: 'Small business owner helping a customer at the checkout counter',
  },
  conferenceRoom: {
    src: u('photo-1497366811353-6870744d04b2'),
    alt: 'Bright conference room with a large meeting table and wall screen',
  },
} as const;

export type HeroKey = keyof typeof HERO_IMAGES;

const city = (name: string, key: HeroKey): HeroImage => ({
  src: HERO_IMAGES[key].src,
  alt: `Business phone systems in ${name}, Texas`,
});

// Route-specific heroes for pages that render the shared <Hero> component.
// Pages with their own custom hero markup are handled in their page files.
export const HERO_BY_ROUTE: Record<string, HeroImage> = {
  '/': HERO_IMAGES.fwSkyline,
  '/blog': { src: HERO_IMAGES.devicesDesk.src, alt: 'Zultys VoIP blog and telecom insights' },
  '/zultys-cloud-services': { src: HERO_IMAGES.cloudTeam.src, alt: 'Team using Zultys cloud phone services from laptops and headsets' },
  '/dallas-zultys-cloud-phones': { src: HERO_IMAGES.cloudTeam.src, alt: 'Zultys cloud phone system for Dallas, Texas businesses' },
  '/fort-worth-zultys-cloud-phone-system': { src: HERO_IMAGES.cloudTeam.src, alt: 'Zultys cloud phone system for Fort Worth, Texas businesses' },
  '/fort-worth-zultys-cloud-services': { src: HERO_IMAGES.cloudTeam.src, alt: 'Zultys cloud phone services for Fort Worth, Texas businesses' },
  '/fort-worth-zultys-business-phone-systems': { src: HERO_IMAGES.fwSkyline.src, alt: 'Zultys business phone systems in Fort Worth, Texas' },
  '/fort-worth-zultys-systems': { src: HERO_IMAGES.fwSkyline.src, alt: 'Zultys phone systems in Fort Worth, Texas' },
  '/fort-worth-zultys-voip-phone-system': { src: HERO_IMAGES.fwSkyline.src, alt: 'Zultys VoIP phone system in Fort Worth, Texas' },
  '/fort-worth-zultys-contact-center': { src: HERO_IMAGES.callCenter.src, alt: 'Zultys contact center team wearing headsets in Fort Worth' },
  '/fort-worth-zultys-education': { src: HERO_IMAGES.education.src, alt: 'Zultys phone systems for schools and education in Fort Worth' },
  '/fort-worth-zultys-gateways': { src: HERO_IMAGES.patchPanel.src, alt: 'Zultys VoIP gateways and network patch panel connections' },
  '/fort-worth-zultys-healthcare': { src: HERO_IMAGES.healthcare.src, alt: 'Zultys phone systems for healthcare providers in Fort Worth' },
  '/fort-worth-zultys-mobile-zac': { src: HERO_IMAGES.devicesDesk.src, alt: 'Zultys ZAC mobile app used on phones and laptops at a desk' },
  '/fort-worth-zultys-mx-se': { src: HERO_IMAGES.serverRack.src, alt: 'Zultys MX-SE IP-PBX appliance hardware in a server rack' },
  '/fort-worth-zultys-mx-series': { src: HERO_IMAGES.serverRack.src, alt: 'Zultys MX series phone system hardware in a server rack' },
  '/fort-worth-zultys-mxconference': { src: HERO_IMAGES.conferenceRoom.src, alt: 'Zultys MXconference video and web collaboration in a conference room' },
  '/fort-worth-zultys-mxmobile': { src: HERO_IMAGES.devicesDesk.src, alt: 'Zultys MXmobile app keeping office extensions on mobile devices' },
  '/fort-worth-zultys-phone-system-small-business': { src: HERO_IMAGES.smallBusiness.src, alt: 'Zultys phone systems for small businesses in Fort Worth' },
  '/fort-worth-zultys-professional-services': { src: HERO_IMAGES.consulting.src, alt: 'Zultys phone systems for professional services firms in Fort Worth' },
  '/fort-worth-zultys-small-business': { src: HERO_IMAGES.smallBusiness.src, alt: 'Zultys phone systems for small businesses in Fort Worth' },
  '/fort-worth-zultys-video-conferencing-system': { src: HERO_IMAGES.conferenceRoom.src, alt: 'Zultys video conferencing system in a Fort Worth conference room' },
  '/fort-worth-zultys-z-21i-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys Z-21i wall-mountable IP desk phone' },
  '/fort-worth-zultys-z-22g-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys Z-22G business IP desk phone' },
  '/fort-worth-zultys-z-23ge-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys Z-23GE enterprise IP desk phone' },
  '/fort-worth-zultys-z23g-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys Z23G enterprise IP desk phone' },
  '/fort-worth-zultys-zac': { src: HERO_IMAGES.devicesDesk.src, alt: 'Zultys Advanced Communicator (ZAC) unified client on office devices' },
  '/fort-worth-zultys-zip-43g-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys ZIP 43G entry-level gigabit IP phone' },
  '/fort-worth-zultys-zip-45g-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys ZIP 45G high-performance IP phone' },
  '/fort-worth-zultys-zip-47g-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys ZIP 47G business gigabit IP phone' },
  '/fort-worth-zultys-zip-49g-phone': { src: HERO_IMAGES.deskPhone.src, alt: 'Zultys ZIP 49G executive smart media IP phone' },
  '/zultys-for-financial-services': { src: HERO_IMAGES.consulting.src, alt: 'Zultys phone systems for financial services firms' },
  // City pages (shared Hero) — rotating verified business images, city-specific alt.
  '/allen-tx-zultys-voip': city('Allen', 'meeting'),
  '/arlington-ip-pbx': city('Arlington', 'deskPhone'),
  '/bedford-zultys-solutions': city('Bedford', 'cloudTeam'),
  '/benbrook-phone-systems': city('Benbrook', 'consulting'),
  '/burleson-tx-zultys-phone-systems': city('Burleson', 'meeting'),
  '/carrollton-zultys': city('Carrollton', 'deskPhone'),
  '/colleyville-voip': city('Colleyville', 'cloudTeam'),
  '/dallas-zultys-phones': city('Dallas', 'deskPhone'),
  '/denton-business-phone-systems': city('Denton', 'meeting'),
  '/euless-business-phones': city('Euless', 'consulting'),
  '/flower-mound-business-phones': city('Flower Mound', 'cloudTeam'),
  '/frisco-voip-solutions': city('Frisco', 'deskPhone'),
  '/garland-business-voip': city('Garland', 'meeting'),
  '/grand-prairie-zultys': city('Grand Prairie', 'consulting'),
  '/grapevine-business-voip': city('Grapevine', 'cloudTeam'),
  '/haltom-city-zultys': city('Haltom City', 'deskPhone'),
  '/hurst-ip-pbx': city('Hurst', 'meeting'),
  '/irving-business-phone-systems': city('Irving', 'consulting'),
  '/keller-zultys-dealer': city('Keller', 'cloudTeam'),
  '/lewisville-voip-solutions': city('Lewisville', 'deskPhone'),
  '/mansfield-tx-zultys-phone-systems': city('Mansfield', 'meeting'),
  '/mckinney-zultys-dealer': city('McKinney', 'consulting'),
  '/mesquite-zultys-phone-systems': city('Mesquite', 'cloudTeam'),
  '/north-richland-hills-zultys': city('North Richland Hills', 'deskPhone'),
  '/plano-zultys-dealer': city('Plano', 'meeting'),
  '/richardson-phone-systems': city('Richardson', 'consulting'),
  '/river-oaks-zultys': city('River Oaks', 'cloudTeam'),
  '/saginaw-business-communications': city('Saginaw', 'deskPhone'),
  '/southlake-ip-phones': city('Southlake', 'meeting'),
  '/watauga-voip-solutions': city('Watauga', 'consulting'),
  '/westworth-village-zultys': city('Westworth Village', 'cloudTeam'),
  '/white-settlement-business-phones': city('White Settlement', 'deskPhone'),
};

export function heroForRoute(pathname: string): HeroImage {
  const hit = HERO_BY_ROUTE[pathname];
  if (hit) return hit;
  if (pathname.includes('fort-worth')) return HERO_IMAGES.fwSkyline;
  return HERO_IMAGES.meeting;
}
