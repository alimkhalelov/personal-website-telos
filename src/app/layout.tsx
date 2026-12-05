import type { Metadata } from "next";
import { Outfit, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-context";
import { GoogleSignInModal } from "@/components/google-sign-in-modal";
import { KebabNav } from "@/components/kebab-nav";
import { ScrollController } from "@/components/scroll-controller";
import { Analytics } from "@vercel/analytics/next";
import { JsonLd, getPersonAndWebsiteGraph } from "@/components/seo/json-ld";
import { WebMcpProvider } from "@/components/seo/webmcp-provider";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://alim.dest.page"),
  title: {
    default: "Alim Khalelov | AI-Native Product Manager",
    template: "%s | Alim Khalelov",
  },
  description:
    "Product Manager with 5+ years shipping 0-to-1 products at AI and Web3 startups. I build multi-agent systems, design validation pipelines for LLM outputs, and run rapid prototyping cycles to find product-market fit before scaling.",
  keywords: [
    "Alim Khalelov",
    "Alimzhan Khalelov",
    "AI-Native Product Manager",
    "0-to-1 Product Builder",
    "Multi-Agent Systems",
    "LLM Evaluation Pipelines",
    "Rapid Prototyping",
  ],
  authors: [{ name: "Alim Khalelov", url: "https://alim.dest.page" }],
  creator: "Alim Khalelov",
  publisher: "Alim Khalelov",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://alim.dest.page",
    siteName: "Alim Khalelov",
    title: "Alim Khalelov | AI-Native Product Manager",
    description:
      "Product Manager with 5+ years shipping 0-to-1 products at AI and Web3 startups. Multi-agent systems, LLM validation pipelines, and rapid prototypes.",
    images: [
      {
        url: "/icon.png",
        width: 512,
        height: 512,
        alt: "Alim Khalelov | AI-Native Product Manager",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "Alim Khalelov | AI-Native Product Manager",
    description:
      "Product Manager with 5+ years shipping 0-to-1 products at AI and Web3 startups. Multi-agent systems, LLM evaluation, and rapid prototyping.",
    images: ["/icon.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "512x512", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${outfit.variable} ${geistMono.variable} h-full antialiased`}>
      <head>
        <JsonLd data={getPersonAndWebsiteGraph()} />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){
              try {
                var isDynamic = localStorage.getItem('oneui-dynamic-daytime') !== 'false';
                if (!isDynamic) return;
                var d = document.documentElement;
                d.classList.add('has-dynamic-daytime');
                var now = new Date();
                var h = now.getHours() + now.getMinutes() / 60;
                var kf = [
                  [0, ['#050714','#0C102A','#15173B','#221845','#180D2D'], 50, 15, 'rgba(120,110,200,0.16)', '70%'],
                  [5, ['#0D1230','#1C1D4D','#3E295E','#6B355A','#994754'], 50, 80, 'rgba(220,110,130,0.22)', '75%'],
                  [6.8, ['#171B47','#3B336A','#7E4E7A','#C9636A','#F8A56E'], 50, 85, 'rgba(255,180,100,0.45)', '85%'],
                  [9, ['#0A5BA5','#1577C6','#3CA2E0','#7DC8EE','#BDE4F4'], 50, 35, 'rgba(255,255,255,0.35)', '80%'],
                  [13, ['#0277BD','#0288D1','#29B6F6','#81D4FA','#E1F5FE'], 50, 10, 'rgba(255,255,255,0.42)', '90%'],
                  [16.5, ['#0D5CA8','#245EA5','#625997','#A55B7E','#E27766'], 50, 65, 'rgba(255,210,140,0.35)', '80%'],
                  [18.5, ['#18153A','#431E6E','#882375','#D83A56','#FF764A'], 50, 85, 'rgba(255,120,80,0.52)', '85%'],
                  [21, ['#090D24','#141B49','#28296A','#423778','#5A3F7A'], 50, 50, 'rgba(110,110,230,0.22)', '75%'],
                  [24, ['#050714','#0C102A','#15173B','#221845','#180D2D'], 50, 15, 'rgba(120,110,200,0.16)', '70%']
                ];
                function rgb(x){var n=parseInt(x.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255];}
                for (var i=0;i<kf.length-1;i++){
                  if(h>=kf[i][0]&&h<=kf[i+1][0]){
                    var span=kf[i+1][0]-kf[i][0];
                    var t=span===0?0:(h-kf[i][0])/span;
                    t=t*t*(3-2*t);
                    var stops=[];
                    for(var j=0;j<5;j++){
                      var a=rgb(kf[i][1][j]),b=rgb(kf[i+1][1][j]);
                      stops.push('rgb('+Math.round(a[0]+(b[0]-a[0])*t)+','+Math.round(a[1]+(b[1]-a[1])*t)+','+Math.round(a[2]+(b[2]-a[2])*t)+')');
                    }
                    var rx=Math.round(kf[i][2]+(kf[i+1][2]-kf[i][2])*t);
                    var ry=Math.round(kf[i][3]+(kf[i+1][3]-kf[i][3])*t);
                    d.style.setProperty('--oneui-grad','linear-gradient(175deg,'+stops[0]+' 0%,'+stops[1]+' 26%,'+stops[2]+' 52%,'+stops[3]+' 76%,'+stops[4]+' 100%)');
                    d.style.setProperty('--oneui-radial','radial-gradient(circle at '+rx+'% '+ry+'%,'+kf[i][4]+' 0%,rgba(0,0,0,0) '+kf[i][5]+')');
                    break;
                  }
                }
              } catch(e) {}
            })();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans selection:bg-accent/30 transition-colors duration-300">
        <ScrollController />
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          <AuthProvider>
            <KebabNav />
            <GoogleSignInModal />
            <WebMcpProvider />
            {children}
          </AuthProvider>
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
