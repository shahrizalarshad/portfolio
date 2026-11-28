// Semua teks website ada dalam fail ni. Tukar kat sini je, tak payah sentuh component.

export const site = {
  name: "Shahrizal Arshad",
  // Email sebenar dibaca dari environment variable NEXT_PUBLIC_CONTACT_EMAIL (set kat Vercel).
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "hello@example.com",
  location: "Petaling Jaya, Malaysia",
};

const rawSiteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://portfolio-silk-ten-bne92xh4xj.vercel.app");

export const siteUrl = rawSiteUrl.replace(/\/$/, "");

// Link yang buka app email terus, dengan subject siap diisi.
export const contactHref = `mailto:${site.email}?subject=${encodeURIComponent("New project")}`;

export const headline = ["I build the", "software your", "business runs on."];

export const intro =
  "ERP systems, websites and landing pages for small businesses that have outgrown spreadsheets and WhatsApp groups.";

// Client dan syarikat yang pernah guna servis. Untuk tunjuk logo sebenar:
// letak fail dalam public/logos/ dan isi "logo", contoh logo: "/logos/geekfix.png".
// Kalau "logo" kosong, nama syarikat ditunjuk sebagai teks. Sengaja takde link ke sistem client.
export type Client = { name: string; logo: string };

export const clients: Client[] = [
  { name: "GeekFix", logo: "/logos/geekfix.png" },
  { name: "Simpul", logo: "/logos/simpul.png" },
  { name: "Ayasha", logo: "/logos/ayasha.png" },
];

// "slug" diisi kalau projek tu ada case study dalam lib/cases.ts. Kalau kosong, row tu tak boleh diklik.
export type Project = {
  title: string;
  what: string;
  kind: string;
  slug?: string;
  image?: string;
  imageAlt?: string;
  meta?: string[];
};

// Tambah projek baru kat sini: satu blok { title, what, kind } untuk setiap projek.
export const projects: Project[] = [
  {
    title: "GeekFix ERP",
    what: "Stock, payroll and accounting in one system for a phone repair business with 26 branches.",
    kind: "ERP system",
    slug: "geekfix-erp",
    image: "/work/geekfix-erp.jpg",
    imageAlt:
      "Monochrome studio flat-lay of smartphone repair components, precision tools, ESD screw tray, and QR stock labels",
    meta: ["26 branches", "~110 staff", "MyInvois ready"],
  },
  {
    title: "Ayasha Blooms",
    what: "Orders, payments and profit in one phone-first system that also feeds the brand website, for a two-person flower bouquet business.",
    kind: "Order & ops system",
    slug: "ayasha-blooms",
    image: "/work/ayasha-blooms.jpg",
    imageAlt:
      "Monochrome studio photograph of a handcrafted modular brick flower bouquet wrapped in matte architectural paper",
    meta: ["Phone-first", "EN & BM", "Live brand site"],
  },
  {
    title: "Simpul",
    what: "Every home on a map, linked to family living away, with phone tools for field teams, for a local representative's office.",
    kind: "Community data platform",
    slug: "simpul",
    image: "/work/simpul.jpg",
    imageAlt:
      "Monochrome top-down photograph of a folded paper village map with white pins on house plots, beside a smartphone and a clipboard",
    meta: ["Map-first", "Works offline", "7 access roles"],
  },
];

export const services = [
  {
    title: "ERP systems",
    body: "Stock, orders, invoices and staff in one system shaped around how your team already works.",
  },
  {
    title: "Websites",
    body: "A fast, clear company site you can update yourself, on any screen size.",
  },
  {
    title: "Landing pages",
    body: "One page with one job: get the visitor to book, buy or send a message.",
  },
];

export const about = [
  "On weekdays I work as an SAP technical consultant, writing ABAP and building Fiori apps for large companies. The same discipline goes into the smaller systems I build on my own time.",
  "Before SAP I shipped full-stack Laravel products and worked on Oracle JD Edwards. I hold a degree in IT from UKM and a CompTIA Cloud+ certification.",
];
