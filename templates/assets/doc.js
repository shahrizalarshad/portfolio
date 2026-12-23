// Enjin kecil untuk semua template: isi ruang, kira jumlah, simpan dan buka data.
// Satu draf dikongsi oleh keempat-empat dokumen, jadi maklumat klien ditaip sekali saja.
(() => {
  const DRAFT = "shah-docs-draft";
  const PROFILE = "shah-docs-profile";
  const type = document.body.dataset.doc;

  const lang = document.documentElement.lang === "ms" ? "ms" : "en";
  const suffix = { en: "", ms: "-bm" };

  // Teks yang dibina oleh skrip ini. Teks lain ada dalam fail .html masing-masing.
  const TEXT = {
    en: {
      description: "Description", qty: "Qty", unit: "Unit price (RM)", amount: "Amount (RM)",
      item: "Item", detail: "What is included",
      subtotal: "Subtotal", discount: "Discount (RM)", total: "Total",
      payment: "Payment", when: "When", share: "Share",
      paymentName: "Payment name", whenDue: "When it is due",
    },
    ms: {
      description: "Keterangan", qty: "Kuantiti", unit: "Harga seunit (RM)", amount: "Amaun (RM)",
      item: "Item", detail: "Apa yang termasuk",
      subtotal: "Jumlah kecil", discount: "Diskaun (RM)", total: "Jumlah",
      payment: "Bayaran", when: "Bila", share: "Bahagian",
      paymentName: "Nama bayaran", whenDue: "Bila perlu dibayar",
    },
  };
  const t = TEXT[lang];

  // Pasangan EN / BM untuk nilai asal dan nama bulan. Ayat yang ditaip sendiri tak diterjemah.
  const PAIRS = [
    ["Deposit", "Deposit"],
    ["Final payment", "Bayaran akhir"],
    ["Before work starts", "Sebelum kerja bermula"],
    ["On handover", "Semasa penyerahan"],
  ];
  const MONTHS = [
    ["January", "Januari"], ["February", "Februari"], ["March", "Mac"], ["May", "Mei"], ["June", "Jun"],
    ["July", "Julai"], ["August", "Ogos"], ["October", "Oktober"], ["December", "Disember"],
  ];
  const DATE_KEYS = [
    "quoteDate", "validUntil", "contractDate", "startDate", "handoverDate", "invoiceDate", "dueDate", "receiptDate",
  ];
  const [from, to] = lang === "ms" ? [0, 1] : [1, 0];
  function localise(d) {
    for (const key of DATE_KEYS) {
      if (!d[key]) continue;
      for (const m of MONTHS) d[key] = d[key].replace(new RegExp(`\\b${m[from]}\\b`, "g"), m[to]);
    }
    for (const s of d.stages) {
      for (const key of ["name", "when"]) s[key] = PAIRS.find((x) => x[from] === s[key])?.[to] ?? s[key];
    }
    return d;
  }

  const DOCS = [
    ["quotation", "Quotation"],
    ["contract", "Kontrak"],
    ["invoice", "Invois"],
    ["receipt", "Resit"],
  ];

  // Terma asal. Tukar di sini kalau nak ubah untuk semua dokumen baru.
  const DEFAULTS = {
    revisions: "2",
    supportDays: "30",
    reviewDays: "7",
    noticeDays: "14",
    discount: "0",
    sst: "0",
    stage: 0,
    items: [{ title: "", detail: "", qty: "1", price: "" }],
    stages: [
      { name: "Deposit", when: "Before work starts", pct: "50" },
      { name: "Final payment", when: "On handover", pct: "50" },
    ],
  };
  const VALID_DAYS = 14; // tempoh sah quotation
  const DUE_DAYS = 7; // tempoh bayar invois

  const PROFILE_DEFAULTS = { "me.name": "Shahrizal Arshad", "me.address": "Petaling Jaya, Malaysia" };

  const inDays = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  };
  // Tarikh hanya diberi kepada dokumen yang sedang dibuka.
  const dates = {
    quotation: { quoteDate: inDays(0), validUntil: inDays(VALID_DAYS) },
    contract: { contractDate: inDays(0) },
    invoice: { invoiceDate: inDays(0), dueDate: inDays(DUE_DAYS) },
    receipt: { receiptDate: inDays(0) },
  }[type];

  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? {};
    } catch {
      return {};
    }
  };
  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      say("Pelayar tak dapat simpan draf. Guna Simpan data.");
    }
  };

  const fresh = () => localise({ ...structuredClone(DEFAULTS), ...dates });
  let data = localise({ ...fresh(), ...read(DRAFT) });
  let profile = { ...PROFILE_DEFAULTS, ...read(PROFILE) };

  const get = (key) => (key.startsWith("me.") ? profile[key] : data[key]) ?? "";
  const set = (key, value) => {
    if (key.startsWith("me.")) profile[key] = value;
    else data[key] = value;
  };
  const persist = () => {
    write(DRAFT, data);
    write(PROFILE, profile);
  };

  // Wang dikira dalam sen supaya tak ada ralat titik perpuluhan.
  const num = (s) => {
    const n = parseFloat(String(s ?? "").replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  };
  const sen = (n) => Math.round(Number((n * 100).toFixed(4)));
  const fmt = (c) => (c / 100).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rm = (c) => `RM ${fmt(c)}`;

  function sums() {
    const lines = data.items.map((i) => sen(num(i.qty) * num(i.price)));
    const subtotal = lines.reduce((a, b) => a + b, 0);
    const discount = sen(num(data.discount));
    const tax = Math.round(((subtotal - discount) * num(data.sst)) / 100);
    const total = subtotal - discount + tax;
    const pct = data.stages.reduce((a, s) => a + num(s.pct), 0);
    const parts = data.stages.map((s) => Math.round((total * num(s.pct)) / 100));
    // Baki sen masuk peringkat akhir supaya jumlah semua peringkat sama dengan total.
    if (pct === 100) parts[parts.length - 1] += total - parts.reduce((a, b) => a + b, 0);
    const now = Math.min(data.stage, parts.length - 1);
    return {
      lines, subtotal, discount, tax, total, pct, parts, now,
      due: parts[now],
      balance: total - parts.slice(0, now + 1).reduce((a, b) => a + b, 0),
    };
  }

  // DOM
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const el = (tag, props = {}, ...kids) => {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...kids);
    return node;
  };
  const editable = (node) => {
    node.contentEditable = "true";
    try {
      node.contentEditable = "plaintext-only";
    } catch {}
    return node;
  };
  const cell = (list, i, key, ph, tag = "span") => {
    const node = editable(el(tag));
    node.dataset.c = `${list}.${i}.${key}`;
    node.dataset.ph = ph;
    node.textContent = data[list][i][key] ?? "";
    return node;
  };
  const removeButton = (list, i) => {
    const b = el("button", { type: "button", textContent: "×", title: "Buang baris" });
    b.setAttribute("aria-label", "Buang baris");
    b.onclick = () => {
      data[list].splice(i, 1);
      persist();
      render();
    };
    return el("span", { className: "rowtools" }, ...(data[list].length > 1 ? [b] : []));
  };
  const addButton = (list, label, row) =>
    el("button", {
      type: "button", className: "add", textContent: label,
      onclick: () => {
        data[list].push(row());
        persist();
        render();
      },
    });
  const thead = (...cols) =>
    el("thead", {}, el("tr", {}, ...cols.map(([label, n]) => el("th", { textContent: label, className: n ? "n" : "" }))));
  const td = (cls, ...kids) => el("td", { className: cls }, ...kids);

  function renderItems(root) {
    const rows = data.items.map((_, i) =>
      el("tr", {},
        td("", cell("items", i, "title", t.item), " ", cell("items", i, "detail", t.detail)),
        td("n", cell("items", i, "qty", "0")),
        td("n", cell("items", i, "price", "0.00")),
        td("n", el("span", { className: "line" }), removeButton("items", i)),
      ),
    );
    rows.forEach((r) => {
      const [title, detail] = r.cells[0].children;
      title.className = "item-title";
      detail.className = "item-detail";
    });
    const line = (label, out, cls = "") =>
      el("div", { className: cls }, el("dt", {}, ...[label].flat()), el("dd", {}, out));
    const out = (key) => {
      const s = el("span");
      s.dataset.o = key;
      return s;
    };
    const field = (key, ph) => {
      const s = editable(el("span"));
      s.dataset.f = key;
      s.dataset.ph = ph;
      return s;
    };
    root.replaceChildren(
      el("table", {},
        thead([t.description], [t.qty, 1], [t.unit, 1], [t.amount, 1]),
        el("tbody", {}, ...rows)),
      addButton("items", "Tambah item", () => ({ title: "", detail: "", qty: "1", price: "" })),
      el("dl", { className: "totals" },
        line(t.subtotal, out("subtotal"), "sub"),
        line(t.discount, field("discount", "0"), "disc"),
        line(["SST (", field("sst", "0"), "%)"], out("tax"), "tax"),
        line(t.total, out("total"), "grand")),
    );
  }

  function renderStages(root) {
    const tag = root.dataset.now;
    root.replaceChildren(
      el("table", {},
        thead([t.payment], [t.when], [t.share, 1], [t.amount, 1]),
        el("tbody", {}, ...data.stages.map((_, i) => {
          const first = td("", cell("stages", i, "name", t.paymentName));
          if (tag) first.dataset.now = tag;
          return el("tr", {}, first,
            td("", cell("stages", i, "when", t.whenDue)),
            td("n", cell("stages", i, "pct", "0"), "%"),
            td("n", el("span", { className: "part" }), removeButton("stages", i)));
        }))),
      addButton("stages", "Tambah peringkat bayaran", () => ({ name: "", when: "", pct: "0" })),
    );
  }

  function renderBar() {
    const nav = DOCS.map(([id, label]) => {
      const a = el("a", { href: `${id}${suffix[lang]}.html`, textContent: label });
      if (id === type) a.setAttribute("aria-current", "page");
      return a;
    });
    const file = el("input", { type: "file", accept: ".json,application/json", hidden: true });
    file.onchange = async () => {
      const f = file.files[0];
      file.value = "";
      if (!f) return;
      try {
        load(JSON.parse(await f.text()));
      } catch {
        say("Fail tu bukan data dokumen yang sah.");
      }
    };
    const button = (textContent, onclick, className = "") => el("button", { type: "button", textContent, onclick, className });
    const langs = [["en", "EN"], ["ms", "BM"]].map(([id, label]) => {
      const a = el("a", { href: `${type}${suffix[id]}.html`, textContent: label });
      if (id === lang) a.setAttribute("aria-current", "true");
      return a;
    });
    const kids = [...nav, el("span", { className: "langs" }, ...langs)];
    if ($("[data-stages][data-now]")) {
      const pick = el("select", { id: "stage" });
      pick.setAttribute("aria-label", "Bayaran untuk dokumen ini");
      pick.onchange = () => {
        data.stage = Number(pick.value);
        persist();
        update();
      };
      kids.push(pick);
    }
    let armed;
    const reset = button("Baru", () => {
      if (!armed) {
        reset.textContent = "Tekan lagi untuk padam draf";
        armed = setTimeout(() => {
          armed = null;
          reset.textContent = "Baru";
        }, 4000);
        return;
      }
      clearTimeout(armed);
      armed = null;
      reset.textContent = "Baru";
      data = fresh();
      persist();
      render();
    });
    kids.push(
      el("span", { className: "status", role: "status" }),
      reset,
      button("Buka data", () => file.click()),
      button("Simpan data", save),
      button("Cetak / PDF", () => print(), "main"),
      file,
    );
    document.body.prepend(el("div", { className: "bar" }, ...kids));
  }

  let sayTimer;
  function say(text) {
    const s = $(".status");
    if (!s) return;
    clearTimeout(sayTimer);
    s.textContent = text;
    sayTimer = setTimeout(update, 5000);
  }

  function save() {
    persist();
    const blob = new Blob([JSON.stringify({ ...data, ...profile }, null, 2)], { type: "application/json" });
    const a = el("a", { href: URL.createObjectURL(blob), download: `${fileName()}.json` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Buka data simpanan. Profil yang dah diisi dalam pelayar ni tak ditimpa.
  function load(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new Error("Data tak sah");
    const next = fresh();
    for (const [k, v] of Object.entries(input)) {
      if (k.startsWith("me.")) profile[k] ||= String(v);
      else if (k === "items" || k === "stages") {
        if (Array.isArray(v) && v.length) next[k] = v.map((row) => ({ ...row }));
      } else if (k === "stage") next.stage = Math.max(0, Number(v) || 0);
      else next[k] = String(v);
    }
    data = localise(next);
    persist();
    render();
  }

  const fileName = () => {
    const no = { quotation: "quoteNo", contract: "contractNo", invoice: "invoiceNo", receipt: "receiptNo" }[type];
    return [get(no) || type, get("clientCompany") || get("clientName")].filter(Boolean).join(" ").replace(/[\\/:*?"<>|\n]+/g, "-");
  };

  // Kemas kini nombor tanpa bina semula baris, supaya kursor tak melompat.
  function update() {
    const s = sums();
    $$(".line").forEach((n, i) => (n.textContent = fmt(s.lines[i])));
    $$(".part").forEach((n, i) => (n.textContent = fmt(s.parts[i])));
    const stage = data.stages[s.now];
    const out = {
      subtotal: fmt(s.subtotal), tax: fmt(s.tax), total: rm(s.total),
      due: rm(s.due), balance: rm(s.balance), stageName: stage.name,
    };
    $$("[data-o]").forEach((n) => (n.textContent = out[n.dataset.o]));
    // Diskaun dan SST kosong tak dicetak.
    $(".disc")?.classList.toggle("zero", !s.discount);
    $(".tax")?.classList.toggle("zero", !num(data.sst));
    $(".sub")?.classList.toggle("zero", !s.discount && !num(data.sst));
    $$("[data-stages][data-now] tbody tr").forEach((r, i) => r.classList.toggle("now", i === s.now));
    const pick = $("#stage");
    if (pick) {
      pick.replaceChildren(...data.stages.map((x, i) => el("option", { value: i, textContent: x.name || `Bayaran ${i + 1}` })));
      pick.value = s.now;
    }
    const empty = $$("[contenteditable]").filter((n) => !n.textContent.trim()).length;
    const notes = [];
    if (s.pct !== 100) notes.push(`Peringkat bayaran berjumlah ${s.pct}%, bukan 100%`);
    if (empty) notes.push(`${empty} ruang belum diisi`);
    $(".status").textContent = notes.join(" · ") || "Lengkap";
    document.title = fileName();
  }

  function render() {
    $$("[data-items]").forEach(renderItems);
    $$("[data-stages]").forEach(renderStages);
    $$("[data-f]").forEach((n) => {
      editable(n);
      n.textContent = get(n.dataset.f);
    });
    update();
  }

  document.addEventListener("input", (e) => {
    const n = e.target.closest?.("[data-f],[data-c]");
    if (!n) return;
    let value = n.innerText.replace(/\n$/, "");
    if (!value.trim()) {
      value = "";
      n.textContent = "";
    }
    if (n.dataset.f) {
      set(n.dataset.f, value);
      $$(`[data-f="${n.dataset.f}"]`).forEach((m) => m !== n && (m.textContent = value));
    } else {
      const [list, i, key] = n.dataset.c.split(".");
      data[list][i][key] = value;
    }
    persist();
    update();
  });
  // Kemaskan harga jadi 1,500.00 bila selesai taip.
  document.addEventListener("focusout", (e) => {
    const n = e.target.closest?.('[data-c$=".price"]');
    if (!n || !n.textContent.trim()) return;
    const [list, i, key] = n.dataset.c.split(".");
    n.textContent = data[list][i][key] = fmt(sen(num(n.textContent)));
    persist();
  });
  addEventListener("beforeprint", persist);

  renderBar();
  $$(".clause").forEach((c, i) => {
    $("h2", c).prepend(`${i + 1}. `);
    $$("p", c).forEach((p, j) => p.prepend(el("i", { textContent: `${i + 1}.${j + 1}` })));
  });
  render();

  window.docs = { load, get data() { return structuredClone({ ...data, ...profile }); } };
})();
