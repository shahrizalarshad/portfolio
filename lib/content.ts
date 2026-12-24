// Semua teks website ada dalam fail ni. Tukar kat sini je, tak payah sentuh component.

export const site = {
  name: "Shahr Studio",
  // Orang di belakang studio. Ditunjuk sebagai "by ..." selagi kerja solo.
  owner: "Shahrizal Arshad",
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
// "note" ialah label kecil bawah logo, contohnya untuk sistem yang masih prototaip.
export type Client = { name: string; logo: string; note?: string };

export const clients: Client[] = [
  { name: "GeekFix", logo: "/logos/geekfix.png" },
  { name: "Simpul", logo: "/logos/simpul.png", note: "Prototype" },
  { name: "Ayasha", logo: "/logos/ayasha.png" },
];

// "slug" diisi kalau projek tu ada case study dalam lib/cases.ts. Kalau kosong, row tu tak boleh diklik.
export type Project = {
  title: string;
  what: string;
  kind: string;
  slug?: string;
  meta?: string[];
  /** Objek 3D dari blender/work.py: public/3d/<model>.glb dan .webp */
  art?: { model: string; alt: string };
};

// Tambah projek baru kat sini: satu blok { title, what, kind } untuk setiap projek.
export const projects: Project[] = [
  {
    title: "GeekFix ERP",
    what: "Stock, payroll and accounting in one system for a phone repair business with 26 branches.",
    kind: "ERP system",
    slug: "geekfix-erp",
    meta: ["26 branches", "~110 staff", "MyInvois ready"],
    art: {
      model: "phone",
      alt: "A phone taken apart into floating layers, with a bright yellow battery in the middle",
    },
  },
  {
    title: "Ayasha Blooms",
    what: "Orders, payments and profit in one phone-first system that also feeds the brand website, for a two-person flower bouquet business.",
    kind: "Order & ops system",
    slug: "ayasha-blooms",
    meta: ["Phone-first", "EN & BM", "Live brand site"],
    art: {
      model: "bouquet",
      alt: "A bouquet of toy-brick flowers in grey paper, the largest flower with a yellow centre",
    },
  },
  {
    title: "Simpul",
    what: "Every home on a map, linked to family living away, with phone tools for field teams, for a local representative's office.",
    kind: "Community data platform",
    slug: "simpul",
    meta: ["Working prototype", "Map-first", "Works offline", "7 access roles"],
    art: { model: "map", alt: "An unfolded village map with small houses standing on it and one yellow pin" },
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
  `${site.name} is me, ${site.owner}. You deal directly with the person who builds your system.`,
  "On weekdays I work as an SAP technical consultant, writing ABAP and building Fiori apps for large companies. The same discipline goes into every system I build.",
  "Before SAP I shipped full-stack Laravel products and worked on Oracle JD Edwards. I hold a degree in IT from UKM and a CompTIA Cloud+ certification.",
];
