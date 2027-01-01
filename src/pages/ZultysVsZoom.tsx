import { useEffect } from 'react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { CTASection } from '../components/CTASection';
import { ScrollToTop } from '../components/ScrollToTop';
import { useQuote } from '../context/QuoteContext';
import { HashLink as Link } from '../components/HashLink';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { CompetitorComparison } from '../components/CompetitorComparison';
import { CheckCircle, ArrowRight, Shield, Zap, Users, BarChart3, MessageSquare, Phone, Globe, Video } from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { HERO_BACKGROUND, ZULTYS_ZAC_MOBILE_COMBO } from '../constants/images';
import { HERO_IMAGES } from '../constants/heroImages';

export function ZultysVsZoom() {
  const { openQuote } = useQuote();

  useEffect(() => {
    // Page Title
    document.title = 'Zultys vs Zoom Phone | Better Business Voice for DFW | DFW Business Communications';
    
    // Meta Description
    const metaDescription = document.querySelector('meta[name="description"]');
    const description = 'Comparing Zultys vs Zoom Phone for Dallas-Fort Worth businesses. Discover why Zultys offers superior telephony features, reliability, and local DFW support over Zoom.';
    if (metaDescription) {
      metaDescription.setAttribute('content', description);
    } else {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = description;
      document.head.appendChild(meta);
    }

    // Meta Keywords
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (!metaKeywords) {
      metaKeywords = document.createElement('meta');
      metaKeywords.setAttribute('name', 'keywords');
      document.head.appendChild(metaKeywords);
    }
    metaKeywords.setAttribute('content', 'Zultys vs Zoom Phone, Zoom Phone alternative Dallas, Zultys vs Zoom DFW, business VoIP Fort Worth, phone system comparison Dallas');

    // Canonical URL
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', 'https://dallasfortworthzultys.com/zultys-vs-zoom-phone');

    // JSON-LD Schema
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Zultys vs Zoom Phone Comparison',
      description: 'A detailed comparison between Zultys and Zoom Phone systems for DFW organizations.',
      publisher: {
        '@type': 'Organization',
        name: 'DFW Business Communications'
      }
    };

    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.text = JSON.stringify(schema);
    document.head.appendChild(script);

    return () => script.remove();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-0 pb-32 overflow-hidden bg-slate-950">
          <div className="relative w-full h-52 sm:h-64 lg:h-80">
            <img src={HERO_IMAGES.callCenter.src} alt="Zultys vs Zoom comparison - Best business VoIP phone systems for DFW enterprise companies" className="w-full h-full object-cover" />
          </div>
          <div className="relative mx-auto max-w-7xl px-6 lg:px-8 z-10 text-center pt-12">
            <div className="inline-flex items-center gap-2 bg-blue-600/20 backdrop-blur-md px-4 py-2 rounded-full mb-8 border border-blue-500/30">
              <Video className="h-5 w-5 text-blue-400" />
              <span className="text-sm font-bold text-white uppercase tracking-widest">Platform Comparison</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black text-white mb-8 leading-tight">
              Zultys vs. Zoom Phone: <br />
              <span className="text-blue-400">The Definitive VoIP Comparison for DFW Businesses.</span>
            </h1>
            <p className="text-xl text-slate-300 max-w-3xl mx-auto mb-12 leading-relaxed">
              When evaluating Zultys vs. Zoom Phone for your Dallas-Fort Worth organization, it's 
              essential to look beyond the video conferencing brand. While Zoom is a leader in 
              meetings, Zultys offers a more robust, telephony-first platform that is built for 
              reliability, deployment flexibility, and superior local support. This guide explores 
              why DFW businesses that prioritize professional call handling and deep PBX 
              functionality consistently choose Zultys over Zoom Phone.
            </p>
            <div className="flex flex-col sm:flex-row gap-6 justify-center">
              <Button
                size="lg"
                onClick={openQuote}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xl px-10 py-8 font-black rounded-xl shadow-2xl"
              >
                Get a Voice-First Quote
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-white/30 bg-white/5 text-white hover:bg-white/10 text-xl px-10 py-8 font-black rounded-xl backdrop-blur-md"
                asChild
              >
                <a href="tel:817-231-2962">Call 817-231-2962</a>
              </Button>
            </div>
          </div>
        </section>

        {/* Comparison Table Section */}
        <section className="py-24 bg-white">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <CompetitorComparison
              productName="Zultys Unified Communications"
              zultysAdvantages={[
                'Telephony-first architecture (not a video add-on)',
                'Superior local survivability with MX appliances',
                'Integrated Contact Center with advanced reporting',
                'Flexible Cloud, On-Premise, or Hybrid deployment',
                'Local DFW-based installation and 24/7 support',
                'Native SIP stack for better mobile call quality'
              ]}
              competitorDisadvantages={[
                'Primarily a video meeting app with voice added later',
                'Limited local survivability (Cloud-only)',
                'Basic contact center features (often requires 3rd party)',
                'Support is primarily remote and ticket-based',
                'Can be expensive when adding advanced voice features',
                'Proprietary hardware ecosystem can be limiting'
              ]}
              features={[
                { feature: 'Primary Focus', zultys: 'Business Voice', competitor: 'Video Meetings', zultysDetail: 'PBX-first', competitorDetail: 'Video-first' },
                { feature: 'Local Survivability', zultys: 'High (MX Series)', competitor: 'Low (Cloud Only)', zultysDetail: 'Works without internet', competitorDetail: 'Requires internet' },
                { feature: 'Local DFW Support', zultys: true, competitor: false, zultysDetail: 'On-site in DFW', competitorDetail: 'Remote only' },
                { feature: 'Contact Center', zultys: 'Integrated/Advanced', competitor: 'Basic/Add-on', zultysDetail: 'Full feature set', competitorDetail: 'Limited functionality' },
                { feature: 'Deployment Options', zultys: 'Cloud/On-Prem/Hybrid', competitor: 'Cloud Only', zultysDetail: 'Total flexibility', competitorDetail: 'Cloud-locked' },
              ]}
            />
          </div>
        </section>

        {/* Deep Dive Content */}
        <section className="py-24 bg-slate-50">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="max-w-4xl mx-auto">
              <article className="prose prose-lg max-w-none text-slate-700">
                <h2 className="text-4xl font-black text-slate-900 mb-8">Zultys vs. Zoom Phone: Why Voice Quality Matters</h2>
                <p>
                  Zoom became a household name for video meetings, but business voice is a different animal. When comparing <strong>Zultys vs Zoom Phone</strong>, the biggest difference is in the underlying architecture and the focus on telephony features.
                </p>
                
                <h3 className="text-2xl font-bold text-slate-900 mt-12 mb-4">1. Telephony-First vs. Video-First</h3>
                <p>
                  Zoom Phone is an extension of their video platform. <strong>Zultys</strong> was built from day one as an IP-PBX. This means the call handling, complex routing, and advanced queuing features in Zultys are more mature and robust. For a DFW business that relies on high-volume voice traffic, Zultys provides a more reliable foundation.
                </p>

                <h3 className="text-2xl font-bold text-slate-900 mt-12 mb-4">2. Local Survivability in North Texas</h3>
                <p>
                  Zoom Phone is a 100% cloud-based service. If your internet connection in Dallas or Fort Worth goes down, your phones go down. Zultys offers the <strong>MX series of appliances</strong> that provide local survivability. This means your internal extensions and critical call routing continue to function even if your ISP has an outage.
                </p>

                <h3 className="text-2xl font-bold text-slate-900 mt-12 mb-4">3. Personalized Local Support</h3>
                <p>
                  When you have a problem with Zoom, you're dealing with a global tech giant. With <strong>DFW Business Communications</strong>, you have a local partner. We handle the installation, provide on-site training, and are available for 24/7 emergency support right here in the metroplex.
                </p>

                <h3 className="text-2xl font-bold text-slate-900 mt-12 mb-4">4. Advanced Contact Center Integration</h3>
                <p>
                  For DFW businesses that require more than just basic calling, Zultys offers a fully integrated Contact Center solution. Unlike Zoom Phone, which often requires separate licensing or complex integrations for advanced call center features, Zultys provides real-time wallboards, detailed agent reporting, and sophisticated queuing within the same software ecosystem. This ensures your customer service team in Dallas or Fort Worth has the tools they need without the added complexity.
                </p>

                <h3 className="text-2xl font-bold text-slate-900 mt-12 mb-4">5. Predictable Pricing and Lower TCO</h3>
                <p>
                  Zoom Phone's pricing can quickly escalate as you add features like call recording or advanced analytics. Zultys offers a straightforward, all-in-one licensing model that includes enterprise-grade features as standard. Over a 3-5 year period, DFW businesses typically find that Zultys offers a significantly lower Total Cost of Ownership (TCO) compared to the "per-feature" pricing of Zoom Phone.
                </p>

                <div className="mt-16 p-8 bg-white rounded-2xl border border-slate-200 shadow-sm">
                  <h2 className="text-3xl font-black text-slate-900 mb-8">Zultys vs. Zoom Phone FAQs</h2>
                  <div className="space-y-8">
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-2">Is Zultys more reliable than Zoom Phone?</h4>
                      <p className="text-slate-600">While both offer high uptime, Zultys provides local survivability options (MX appliances) that Zoom Phone does not. This ensures your business stays connected even during local internet outages in Dallas or Fort Worth.</p>
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-2">Can I use my existing internet with Zultys?</h4>
                      <p className="text-slate-600">Absolutely. Zultys is designed to work over any high-quality DFW internet connection. Our local team will perform a network audit to ensure your infrastructure is ready for high-quality VoIP traffic.</p>
                    </div>
                    <div>
                      <h4 className="text-lg font-bold text-slate-900 mb-2">How does Zultys handle remote workers in North Texas?</h4>
                      <p className="text-slate-600">The ZAC (Zultys Advanced Communicator) app provides a seamless experience for remote workers, allowing them to use their business extension from home in Plano or a job site in Arlington with full feature parity.</p>
                    </div>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Internal Linking Section */}
        <section className="py-24 bg-white border-t border-slate-100">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <h2 className="text-3xl font-black text-slate-900 mb-12 text-center">Explore More Comparisons</h2>
            <div className="grid md:grid-cols-3 gap-8">
              <Link to="/zultys-vs-ringcentral" className="group">
                <Card className="p-8 hover:shadow-xl transition-all border-slate-100 h-full">
                  <BarChart3 className="h-10 w-10 text-blue-600 mb-4" />
                  <h3 className="text-xl font-bold mb-2 group-hover:text-blue-600 transition-colors">Zultys vs. RingCentral</h3>
                  <p className="text-slate-600">Compare Zultys to the leading cloud PBX provider.</p>
                </Card>
              </Link>
              <Link to="/zultys-vs-microsoft-teams" className="group">
                <Card className="p-8 hover:shadow-xl transition-all border-slate-100 h-full">
                  <Zap className="h-10 w-10 text-blue-600 mb-4" />
                  <h3 className="text-xl font-bold mb-2 group-hover:text-blue-600 transition-colors">Zultys vs. Teams</h3>
                  <p className="text-slate-600">See why Teams Phone might not be enough for your business.</p>
                </Card>
              </Link>
              <Link to="/zultys-faq" className="group">
                <Card className="p-8 hover:shadow-xl transition-all border-slate-100 h-full">
                  <MessageSquare className="h-10 w-10 text-blue-600 mb-4" />
                  <h3 className="text-xl font-bold mb-2 group-hover:text-blue-600 transition-colors">Zultys FAQ</h3>
                  <p className="text-slate-600">Get answers to common questions about Zultys systems.</p>
                </Card>
              </Link>
            </div>
          </div>
        </section>

        <CTASection />
      </main>

      <Footer />
      <ScrollToTop />
    </div>
  );
}
