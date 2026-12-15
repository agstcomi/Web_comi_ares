const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const GENERATED_IMG_DIR = path.join(PUBLIC_DIR, 'img', 'generated');

function externalizeBase64Uri(uri, prefix) {
  if (!uri || typeof uri !== 'string' || !uri.startsWith('data:image/')) return uri;
  const match = uri.match(/^data:image\/([a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return uri;
  let ext = match[1].toLowerCase().replace('jpeg', 'jpg').replace('svg+xml', 'svg');
  if (!/^[a-z0-9]{2,5}$/.test(ext)) ext = 'jpg';
  const buf = Buffer.from(match[2], 'base64');
  const hash = crypto.createHash('md5').update(buf).digest('hex').slice(0, 12);
  if (!fs.existsSync(GENERATED_IMG_DIR)) {
    fs.mkdirSync(GENERATED_IMG_DIR, { recursive: true });
  }
  const filename = `${prefix}-${hash}.${ext}`;
  const outPath = path.join(GENERATED_IMG_DIR, filename);
  if (!fs.existsSync(outPath)) {
    fs.writeFileSync(outPath, buf);
  }
  return `/img/generated/${filename}`;
}

function externalizeItemsBase64(items, prefix) {
  if (!Array.isArray(items)) return { items, extractedCount: 0 };
  let extractedCount = 0;
  const out = items.map(orig => {
    if (!orig || typeof orig !== 'object') return orig;
    const item = { ...orig };
    if (typeof item.image_url === 'string' && item.image_url.startsWith('data:image/')) {
      item.image_url = externalizeBase64Uri(item.image_url, prefix);
      extractedCount++;
    }
    if (Array.isArray(item.additional_images)) {
      item.additional_images = item.additional_images.map(entry => {
        if (typeof entry === 'string') {
          if (entry.startsWith('data:image/')) {
            extractedCount++;
            return externalizeBase64Uri(entry, prefix);
          }
          if (entry.trim().startsWith('{')) {
            try {
              const parsed = JSON.parse(entry);
              if (parsed && typeof parsed.url === 'string' && parsed.url.startsWith('data:image/')) {
                parsed.url = externalizeBase64Uri(parsed.url, prefix);
                extractedCount++;
                return JSON.stringify(parsed);
              }
            } catch (_) {}
          }
        } else if (entry && typeof entry === 'object' && typeof entry.url === 'string' && entry.url.startsWith('data:image/')) {
          extractedCount++;
          return { ...entry, url: externalizeBase64Uri(entry.url, prefix) };
        }
        return entry;
      });
    }
    if (Array.isArray(item.images)) {
      item.images = item.images.map(img => {
        if (typeof img === 'string' && img.startsWith('data:image/')) {
          extractedCount++;
          return externalizeBase64Uri(img, prefix);
        }
        return img;
      });
    }
    return item;
  });
  return { items: out, extractedCount };
}
// Les credencials es llegeixen de variables d'entorn injectades per GitHub Actions Secrets o .env local.
if ((!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) && fs.existsSync(path.join(__dirname, '..', '.env'))) {
  const envContent = fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf-8');
  envContent.split('\n').forEach(line => {
    const match = line.match(/^\s*([\w_]+)\s*=\s*(.*)?\s*$/);
    if (match && !process.env[match[1]]) {
      process.env[match[1]] = match[2].trim().replace(/^['"]|['"]$/g, '');
    }
  });
}

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn("Aviso: SUPABASE_URL i SUPABASE_ANON_KEY no estan definides. Executant en mode local amb /data/.");
}


function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function removeElementById(html, id) {
  const regex = new RegExp('<([a-zA-Z0-9]+)[^>]*\\bid=["\']' + id + '["\'][^>]*>', 'i');
  const match = regex.exec(html);
  if (!match) return html;

  const start = match.index;
  const tagName = match[1].toLowerCase();
  const openTagPrefix = '<' + tagName;
  const closeTagStr = '</' + tagName + '>';

  let depth = 0;
  let pos = start;

  while (pos < html.length) {
    if (html.slice(pos, pos + openTagPrefix.length).toLowerCase() === openTagPrefix) {
      const nextChar = html[pos + openTagPrefix.length];
      if (nextChar === ' ' || nextChar === '>' || nextChar === '/' || nextChar === '\n' || nextChar === '\t') {
        const tagEnd = html.indexOf('>', pos);
        if (tagEnd !== -1) {
          if (html[tagEnd - 1] === '/') {
            pos = tagEnd + 1;
            continue;
          }
          depth++;
          pos = tagEnd + 1;
          continue;
        }
      }
    } else if (html.slice(pos, pos + closeTagStr.length).toLowerCase() === closeTagStr) {
      depth--;
      pos += closeTagStr.length;
      if (depth === 0) {
        let finalStart = start;
        const commentMatch = html.slice(0, start).match(/(<!--[\s\S]*?-->\s*)$/);
        if (commentMatch && commentMatch[1].toLowerCase().includes(id.toLowerCase())) {
          finalStart = start - commentMatch[1].length;
        }
        return html.slice(0, finalStart) + html.slice(pos);
      }
      continue;
    }
    pos++;
  }
  return html;
}


function getAbsoluteImageUrl(url) {
  if (!url) return "";
  if (url.startsWith("data:image")) return "";
  
  let resolvedUrl = url;
  if (url.startsWith("http://") || url.startsWith("https://")) {
    resolvedUrl = url;
  } else {
    const cleanUrl = url.startsWith("/") ? url.slice(1) : url;
    resolvedUrl = `https://www.comiares.es/${cleanUrl}`;
  }

  // Convert to WebP if local image format
  const isLocal = resolvedUrl.startsWith("https://www.comiares.es/");
  if (isLocal) {
    const lastDot = resolvedUrl.lastIndexOf('.');
    if (lastDot !== -1) {
      const ext = resolvedUrl.substring(lastDot).toLowerCase();
      if (ext === '.jpg' || ext === '.jpeg' || ext === '.png') {
        resolvedUrl = resolvedUrl.substring(0, lastDot) + '.webp';
      }
    }
  }
  return resolvedUrl;
}

const DEFAULT_PRODUCTS = [
  {
    id: "prod-dinar-abrasam-2026",
    name: "Dinar Jornades Gastronòmiques «Abrasa'm»",
    name_es: "Comida Jornadas Gastronómicas «Abrasa'm»",
    slug: "dinar-abrasam",
    category: "Menjars · Jornades Gastronòmiques 2026",
    category_es: "Comidas · Jornadas Gastronómicas 2026",
    price: 15.00,
    status: "open",
    description: "Reserva del dinar de les Jornades Gastronòmiques a la Brasa «Abrasa'm» (5 de desembre a Ares del Maestrat).\n\nMenús a triar:\n• Menú A: 1 llonganissa, 1 xoriç, 2 panxeta.\n• Menú B: 1/4 de conill, 2 panxeta.\n• Menú C (vegetarià): Filet melena de lleó.\n\nAcompanyament: 1/2 creïlla, 1 carxofa.\nS'inclou allioli, pa, vi en llimonà, aigua i cremaet.\nPostre: mandarines.\n\n🍽️ Recorda dur els teus coberts, plats i gots.\n\n⚠️ Inscripcions: Data límit per apuntar-se dia 2 de desembre.\n\n⚠️ Pagament: El pagament de 15€ es realitzarà el mateix dia (5 de desembre) pel matí mentre s'estiguen preparant les brases.",
    description_es: "Reserva de la comida de las Jornadas Gastronómicas a la Brasa «Abrasa'm» (5 de diciembre en Ares del Maestrat).\n\nMenús a elegir:\n• Menú A: 1 longaniza, 1 chorizo, 2 panceta.\n• Menú B: 1/4 de conejo, 2 panceta.\n• Menú C (vegetariano): Filete melena de león.\n\nAcompañamiento: 1/2 patata, 1 alcachofa.\nSe incluye alioli, pan, vino con limonada/gaseosa, agua y cremaet.\nPostre: mandarinas.\n\n🍽️ Recuerda llevar tus cubiertos, platos y vasos.\n\n⚠️ Inscripciones: Fecha límite para apuntarse el 2 de diciembre.\n\n⚠️ Pago: El pago de 15€ se realizará el mismo día (5 de diciembre) por la mañana mientras se estén preparando las brasas.",
    image_url: "/img/dinar-abrasam-1.webp",
    images: ["/img/dinar-abrasam-1.webp"],
    sizes: [
      "Menú A: 1 llonganissa, 1 xoriç, 2 panxeta",
      "Menú B: 1/4 de conill, 2 panxeta",
      "Menú C (vegetarià): Filet melena de lleó"
    ],
    sizes_es: [
      "Menú A: 1 longaniza, 1 chorizo, 2 panceta",
      "Menú B: 1/4 de conejo, 2 panceta",
      "Menú C (vegetariano): Filete melena de león"
    ],
    is_food: true,
    payment_method: "on_site",
    payment_notice: "El pagament es farà el mateix dia (5 de desembre) pel matí mentre s'estiguen preparant les brases.",
    payment_notice_es: "El pago se realizará el mismo día (5 de diciembre) por la mañana mientras se estén preparando las brasas.",
    created_at: "2026-11-23T19:00:00.000000+00:00",
    updated_at: "2026-11-25T10:00:00.000000+00:00",
    active: true
  },
  {
    id: "prod-camiseta-ares-sd-2026",
    name: "Samarreta homenatge Ares SD",
    name_es: "Camiseta homenaje Ares SD",
    slug: "samarreta-ares-sd",
    category: "Roba · Edició Limitada 2026",
    category_es: "Ropa · Edición Limitada 2026",
    price: 35.00,
    status: "closed",
    description: "Commemora la història de l'Ares SD amb esta samarreta d'edició limitada. Un homenatge de la Comissió de Festes d'Ares al primer equip de futbol del poble, nascut l'any 1980 de l'entusiasme d'un grup de joves d'Ares.",
    description_es: "Conmemora la historia del Ares SD con esta camiseta de edición limitada. Un homenaje de la Comisión de Fiestas de Ares al primer equipo de fútbol del pueblo, nacido en 1980 gracias al entusiasmo de un grupo de jóvenes de Ares.",
    image_url: "/img/camiseta-1.webp",
    images: ["/img/camiseta-1.webp", "/img/camiseta-2.webp", "/img/camiseta-3.webp", "/img/camiseta-4.webp"],
    sizes: ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL", "7XL"]
  },
  {
    id: "prod-tote-bag-mirador-2026",
    name: "Tote Bag El Mirador del Maestrat",
    name_es: "Tote Bag El Mirador del Maestrat",
    slug: "tote-bag",
    category: "Complements · Edició Limitada 2026",
    category_es: "Complementos · Edición Limitada 2026",
    price: 6.00,
    status: "closed",
    description: "Bossa de tela de color negre amb la il·lustració guanyadora del Concurs de Disseny per a Festes de l'any 2026. Bossa ideal per al dia a dia.",
    description_es: "Bolsa de tela de color negro con la ilustración ganadora del Concurso de Diseño para Fiestas del año 2026. Bolsa ideal para el día a día.",
    image_url: "/img/tote-bag-1.jpg",
    images: ["/img/tote-bag-1.jpg"],
    sizes: ["Talla Única"]
  },
  {
    id: "prod-samarreta-mirador-2026",
    name: "Samarreta «El mirador del Maestrat»",
    name_es: "Camiseta «El mirador del Maestrat»",
    slug: "samarreta-mirador-maestrat",
    category: "Roba · Edició Limitada 2026",
    category_es: "Ropa · Edición Limitada 2026",
    price: 12.00,
    status: "closed",
    description: "Samarreta de color negre amb la il·lustració topogràfica «El mirador del Maestrat» de la Comissió de Festes d'Ares del Maestrat.",
    description_es: "Camiseta de color negro con la ilustración topográfica «El mirador del Maestrat» de la Comisión de Fiestas de Ares del Maestrat.",
    image_url: "/img/samarreta-mirador-1.jpg",
    images: ["/img/samarreta-mirador-1.jpg"],
    sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"]
  },
  {
    id: "prod-rinyonera-mirador-2026",
    name: "Rinyonera «El mirador del Maestrat»",
    name_es: "Riñonera «El mirador del Maestrat»",
    slug: "rinyonera-mirador-maestrat",
    category: "Complements · Edició Limitada 2026",
    category_es: "Complementos · Edición Limitada 2026",
    price: 12.00,
    status: "closed",
    description: "Rinyonera de color negre amb cinta ajustable i la il·lustració topogràfica «El mirador del Maestrat» de la Comissió de Festes d'Ares del Maestrat.",
    description_es: "Riñonera de color negro con cinta ajustable y la ilustración topográfica «El mirador del Maestrat» de la Comisión de Fiestas de Ares del Maestrat.",
    image_url: "/img/rinyonera-mirador-1.jpg",
    images: ["/img/rinyonera-mirador-1.jpg"],
    sizes: ["Talla Única"]
  }
];

const DEFAULT_STATIC_NEWS = [
  {
    id: "news-abrasam-2026",
    title: "Abrasa'm 2026 a Ares del Maestrat: programació, menús i reserves de les Jornades Gastronòmiques a la Brasa",
    title_es: "Abrasa'm 2026 en Ares del Maestrat: programación, menús y reservas de las Jornadas Gastronómicas a la Brasa",
    subtitle: "Ares del Maestrat celebra el dissabte 5 de desembre les Jornades Gastronòmiques a la Brasa «Abrasa'm» 2026: vermutada, dinar popular per 15€, tardeo, taller infantil, sopar i Discocomi. Reserves fins al 2 de desembre.",
    subtitle_es: "Ares del Maestrat celebra el sábado 5 de diciembre las Jornadas Gastronómicas a la Brasa «Abrasa'm» 2026: vermutada, comida popular por 15€, tardeo, taller infantil, cena y Discocomi. Reservas hasta el 2 de diciembre.",
    slug: "abrasam-2026-ares-del-maestrat-jornades-gastronomiques-brasa-programacio-reserves",
    slug_es: "abrasam-2026-ares-del-maestrat-jornadas-gastronomicas-brasa-programacion-reservas",
    image_url: "/img/cartell-abrasam-2026.jpg",
    image_alt: "Cartell oficial de les Jornades Gastronòmiques a la Brasa Abrasa'm 2026 a Ares del Maestrat",
    image_alt_es: "Cartel oficial de las Jornadas Gastronómicas a la Brasa Abrasa'm 2026 en Ares del Maestrat",
    additional_images: [],
    tags: ["Abrasa'm", "Gastronomia", "Ares del Maestrat", "2026"],
    author: "Comissió de Festes",
    status: "published",
    created_at: "2026-11-25",
    updated_at: "2026-11-25",
    content: `<p>Ares del Maestrat ja escalfa les brases per a celebrar una nova edició de l'<strong>Abrasa'm, les Jornades Gastronòmiques a la Brasa</strong>, que tindran lloc el <strong>dissabte 5 de desembre de 2026</strong>. Una cita imprescindible del pont de desembre a l'Alt Maestrat organitzada per la <strong>Comissió de Festes d'Ares del Maestrat</strong>, amb una jornada completa que combina gastronomia tradicional a la brasa, música, activitats infantils i festa fins a la matinada.</p>
<h2>Programació completa de l'Abrasa'm 2026 (5 de desembre)</h2>
<p>La jornada començarà al matí a la plaça del poble i s'allargarà durant tot el dia i la nit amb propostes per a tots els públics:</p>
<ul>
<li><strong>11:30 h — Vermutada a la Plaça:</strong> Inici de la jornada festiva amb ambient de poble i vermut per a obrir gana mentre s'encenen les brases.</li>
<li><strong>14:00 h — Dinar de les Jornades Gastronòmiques a la brasa «Abrasa'm»:</strong> El plat fort del dia, amb carn i opcions a la brasa cuinades a foc lent.</li>
<li><strong>En acabar el dinar — Tardeo a la Plaça:</strong> Música i bon ambient a la plaça per a allargar la sobretaula.</li>
<li><strong>16:00 h — Taller infantil al Telecentre · LA LLUM:</strong> Activitat pensada per als més menuts, organitzada per l'Ajuntament d'Ares del Maestrat.</li>
<li><strong>21:30 h — Sopar de pa i porta al local multiús:</strong> Punt de trobada nocturn per a sopar en germanor.</li>
<li><strong>23:30 h — Discocomi al local multiús:</strong> Festa i música per a tancar la jornada de l'Abrasa'm.</li>
</ul>
<h2>Menús i preu del dinar a la brasa «Abrasa'm»</h2>
<p>El preu del dinar és de <strong>15 €</strong> i inclou tres opcions de menú a triar (amb alternativa vegetariana):</p>
<ul>
<li><strong>Menú A:</strong> 1 llonganissa, 1 xoriç i 2 panxeta.</li>
<li><strong>Menú B:</strong> 1/4 de conill i 2 panxeta.</li>
<li><strong>Menú C (vegetarià):</strong> Filet melena de lleó.</li>
</ul>
<h3>Acompanyament, begudes i postre inclosos</h3>
<ul>
<li><strong>Acompanyament:</strong> 1/2 creïlla i 1 carxofa a la brasa.</li>
<li><strong>S'inclou:</strong> allioli, pa, vi en llimonà, aigua i <strong>cremaet</strong>.</li>
<li><strong>Postre:</strong> mandarines.</li>
</ul>
<p><strong>Important:</strong> Per a assistir al dinar caldrà <strong>portar de casa plats, coberts i gots</strong>.</p>
<h2>Com i fins quan reservar plaça per al dinar?</h2>
<p>Les reserves per al dinar de l'Abrasa'm estan obertes <strong>fins al 2 de desembre de 2026</strong> (data límit d'inscripció). Pots apuntar-te de dues maneres:</p>
<ol>
<li><strong>En línia a través de la web oficial:</strong> Reservar directament a la tenda de la Comissió a <a href="https://www.comiares.es/tenda/dinar-abrasam/" title="Reservar dinar Abrasa'm 2026 a Ares del Maestrat">www.comiares.es/tenda/dinar-abrasam/</a>.</li>
<li><strong>Presencialment al poble:</strong> Apuntant-te als llistats disponibles a <strong>l'Hotel</strong> i a <strong>la Tenda</strong> d'Ares del Maestrat.</li>
</ol>
<p>El pagament dels <strong>15 €</strong> es realitzarà de manera presencial <strong>el mateix dissabte 5 de desembre pel matí</strong>, mentre s'estiguen preparant les brases a la plaça.</p>
<h2>Informació pràctica per a visitar Ares del Maestrat</h2>
<ul>
<li><strong>Data:</strong> Dissabte 5 de desembre de 2026.</li>
<li><strong>Lloc:</strong> Plaça, Telecentre i local multiús d'Ares del Maestrat (Castelló).</li>
<li><strong>Preu del dinar:</strong> 15 € (pagament presencial el mateix dia al matí).</li>
<li><strong>Data límit de reserva:</strong> 2 de desembre de 2026.</li>
<li><strong>Més actes:</strong> Consulta tota l'agenda del poble a la <a href="https://www.comiares.es/programacio" title="Programació de Festes d'Ares del Maestrat">programació oficial</a>.</li>
</ul>
<p>No et quedes sense plaça i vine a gaudir de la brasa, el bon ambient i la gastronomia d'Ares del Maestrat!</p>`,
    content_es: `<p>Ares del Maestrat ya prepara las brasas para celebrar una nueva edición de <strong>Abrasa'm, las Jornadas Gastronómicas a la Brasa</strong>, que tendrán lugar el <strong>sábado 5 de diciembre de 2026</strong>. Una cita imprescindible del puente de diciembre en el Alt Maestrat (Castellón), organizada por la <strong>Comisión de Fiestas de Ares del Maestrat</strong>, con un día completo de gastronomía tradicional a la brasa, música, actividades infantiles y fiesta nocturna.</p>
<h2>Programación completa del Abrasa'm 2026 (5 de diciembre)</h2>
<p>Las actividades arrancarán por la mañana en la plaza del pueblo y continuarán durante toda la jornada:</p>
<ul>
<li><strong>11:30 h — Vermutada en la Plaza:</strong> Inicio de la jornada con buen ambiente y vermut para abrir apetito mientras se preparan las brasas.</li>
<li><strong>14:00 h — Comida de las Jornadas Gastronómicas a la brasa «Abrasa'm»:</strong> El acto central del día, con menús a la brasa recién hechos.</li>
<li><strong>Al finalizar la comida — Tardeo en la Plaza:</strong> Música y sobremesa festiva al aire libre.</li>
<li><strong>16:00 h — Taller infantil en el Telecentro · LA LLUM:</strong> Actividad dirigida a los más pequeños, organizada por el Ayuntamiento de Ares del Maestrat.</li>
<li><strong>21:30 h — Cena de sobaquillo (pa i porta) en el local multiusos:</strong> Encuentro nocturno para cenar en grupo.</li>
<li><strong>23:30 h — Discocomi en el local multiusos:</strong> Música y fiesta para despedir el día por todo lo alto.</li>
</ul>
<h2>Menús y precio de la comida a la brasa «Abrasa'm»</h2>
<p>El precio de la comida es de <strong>15 €</strong> e incluye tres opciones de menú a elegir (con opción vegetariana):</p>
<ul>
<li><strong>Menú A:</strong> 1 longaniza, 1 chorizo y 2 panceta.</li>
<li><strong>Menú B:</strong> 1/4 de conejo y 2 panceta.</li>
<li><strong>Menú C (vegetariano):</strong> Filete melena de león.</li>
</ul>
<h3>Acompañamiento, bebidas y postre incluidos</h3>
<ul>
<li><strong>Acompañamiento:</strong> 1/2 patata y 1 alcachofa a la brasa.</li>
<li><strong>Se incluye:</strong> alioli, pan, vino con limonada/gaseosa, agua y <strong>cremaet</strong>.</li>
<li><strong>Postre:</strong> mandarinas.</li>
</ul>
<p><strong>Importante:</strong> Cada asistente deberá <strong>llevar de casa platos, cubiertos y vasos</strong>.</p>
<h2>Cómo y hasta cuándo reservar plaza para la comida</h2>
<p>El plazo de inscripción para la comida del Abrasa'm permanece abierto <strong>hasta el 2 de diciembre de 2026</strong>. Puedes reservar tu plaza de dos formas:</p>
<ol>
<li><strong>Online en la web oficial:</strong> Reservando directamente en la tienda de la Comisión en <a href="https://www.comiares.es/es/tenda/dinar-abrasam/" title="Reservar comida Abrasa'm 2026 en Ares del Maestrat">www.comiares.es/es/tenda/dinar-abrasam/</a>.</li>
<li><strong>Presencialmente en Ares del Maestrat:</strong> Apuntándote en las listas habilitadas en <strong>el Hotel</strong> y en <strong>la Tienda</strong>.</li>
</ol>
<p>El pago de los <strong>15 €</strong> se efectuará <strong>el mismo sábado 5 de diciembre por la mañana</strong>, de forma presencial mientras se estén preparando las brasas en la plaza.</p>
<h2>Información práctica para visitar Ares del Maestrat</h2>
<ul>
<li><strong>Fecha:</strong> Sábado 5 de diciembre de 2026.</li>
<li><strong>Lugar:</strong> Plaza, Telecentro y local multiusos de Ares del Maestrat (Castellón).</li>
<li><strong>Precio de la comida:</strong> 15 € (pago presencial la mañana del evento).</li>
<li><strong>Fecha límite de reserva:</strong> 2 de diciembre de 2026.</li>
<li><strong>Más actividades:</strong> Consulta toda la agenda en la <a href="https://www.comiares.es/es/programacio" title="Programación de Fiestas de Ares del Maestrat">programación oficial</a>.</li>
</ul>
<p>¡No te quedes sin tu plaza y ven a disfrutar de la brasa, el ambiente y la gastronomía de Ares del Maestrat!</p>`,
    event_schema: {
      startDate: "2026-12-05T11:30:00+01:00",
      endDate: "2026-12-06T03:00:00+01:00",
      price: "15.00",
      priceCurrency: "EUR",
      validThrough: "2026-12-02T23:59:59+01:00",
      offerUrlVal: "https://www.comiares.es/tenda/dinar-abrasam/",
      offerUrlEs: "https://www.comiares.es/es/tenda/dinar-abrasam/"
    }
  }
];

function mergeStaticNews(existingNews, deletedStaticIds = []) {
  const list = Array.isArray(existingNews) ? [...existingNews] : [];
  DEFAULT_STATIC_NEWS.forEach(staticItem => {
    if (Array.isArray(deletedStaticIds) && deletedStaticIds.includes(staticItem.id)) return;
    const existing = list.find(n =>
      n.id === staticItem.id ||
      (n.slug && n.slug === staticItem.slug) ||
      (n.slug_es && staticItem.slug_es && n.slug_es === staticItem.slug_es)
    );
    if (existing) {
      if (staticItem.event_schema && !existing.event_schema) {
        existing.event_schema = staticItem.event_schema;
      }
    } else {
      list.push({ ...staticItem });
    }
  });
  return list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
}

function extractDeletedStaticNewsIds(events) {
  if (!Array.isArray(events)) return [];
  const cfg = events.find(e => e.id === 'event-config-deleted-news');
  if (!cfg || !cfg.long_description) return [];
  try {
    const parsed = JSON.parse(cfg.long_description);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

async function main() {
  console.log("Iniciando generación de páginas estáticas de noticias...");

  try {
    // 1. Obtener noticias, eventos y fotos de Supabase
    const headers = {
      "apikey": SUPABASE_ANON_KEY,
      "Authorization": `Bearer ${SUPABASE_ANON_KEY}`
    };

    let news = [];
    let events = [];
    let photos = [];
    let products = [];
    const dataDir = path.join(PUBLIC_DIR, 'data');

    try {
      const newsResponse = await fetch(`${SUPABASE_URL}/rest/v1/news?select=*&order=created_at.desc`, { headers });
      if (!newsResponse.ok) {
        throw new Error(`Error al consultar noticias en Supabase: ${newsResponse.status} ${newsResponse.statusText}`);
      }
      const allFetchedNews = await newsResponse.json();

      const eventsResponse = await fetch(`${SUPABASE_URL}/rest/v1/events?select=*&order=date.asc,time.asc`, { headers });
      if (!eventsResponse.ok) {
        throw new Error(`Error al consultar eventos en Supabase: ${eventsResponse.status} ${eventsResponse.statusText}`);
      }
      events = await eventsResponse.json();
      console.log(`Se encontraron ${events.length} eventos (incluyendo configuraciones).`);

      const deletedStaticIds = extractDeletedStaticNewsIds(events);
      const mergedAllNews = mergeStaticNews(allFetchedNews, deletedStaticIds);

      const now = new Date();
      news = mergedAllNews.filter(item => {
        if (item.status === 'draft') return false;
        const pubDateStr = item.published_at || item.created_at;
        if (pubDateStr) {
          const pubDate = new Date(pubDateStr);
          if (!isNaN(pubDate.getTime()) && pubDate > now) {
            return false; // Scheduled for future date/time -> skip until exact moment
          }
        }
        return true;
      });
      console.log(`Se encontraron ${news.length} noticias publicadas accesibles en el front.`);

      const photosResponse = await fetch(`${SUPABASE_URL}/rest/v1/photos?select=*&order=created_at.desc`, { headers });
      if (!photosResponse.ok) {
        throw new Error(`Error al consultar fotos en Supabase: ${photosResponse.status} ${photosResponse.statusText}`);
      }
      photos = await photosResponse.json();
      console.log(`Se encontraron ${photos.length} fotos.`);

      try {
        const productsResponse = await fetch(`${SUPABASE_URL}/rest/v1/products?select=*&order=created_at.desc`, { headers });
        if (productsResponse.ok) {
          const remoteProds = await productsResponse.json();
          if (remoteProds && remoteProds.length > 0) {
            products = remoteProds;
          }
        }
      } catch (prodErr) {
        console.warn("Aviso al consultar productos en Supabase, usando locales:", prodErr.message || prodErr);
      }

      const prodMap = new Map();
      DEFAULT_PRODUCTS.forEach(p => prodMap.set(p.id || p.slug, { ...p }));

      if (fs.existsSync(path.join(dataDir, 'products.json'))) {
        try {
          const localProds = JSON.parse(fs.readFileSync(path.join(dataDir, 'products.json'), 'utf-8'));
          if (localProds && localProds.length > 0) {
            localProds.forEach(p => prodMap.set(p.id || p.slug, { ...prodMap.get(p.id || p.slug), ...p }));
          }
        } catch (e) {}
      }

      // Supabase remote products must have the highest authority
      products.forEach(p => prodMap.set(p.id || p.slug, { ...prodMap.get(p.id || p.slug), ...p }));
      products = Array.from(prodMap.values());

      // Aplicar orden y estado activo de la configuración de la tienda
      const shopEvent = events.find(e => e.id === 'shop-config-camisetes');
      if (shopEvent) {
        try {
          const shopCfg = JSON.parse(shopEvent.long_description || shopEvent.title);
          if (shopCfg) {
            const orderList = Array.isArray(shopCfg.product_order) ? shopCfg.product_order : [];
            const inactiveList = Array.isArray(shopCfg.inactive_products) ? shopCfg.inactive_products : [];
            products.forEach(p => {
              const key = p.id || p.slug;
              p.active = !inactiveList.includes(key) && !inactiveList.includes(p.id) && !inactiveList.includes(p.slug);
            });
            if (orderList.length > 0) {
              products.sort((a, b) => {
                const keyA = a.id || a.slug;
                const keyB = b.id || b.slug;
                let posA = orderList.indexOf(keyA);
                if (posA === -1 && a.slug) posA = orderList.indexOf(a.slug);
                if (posA === -1 && a.id) posA = orderList.indexOf(a.id);
                if (posA === -1) posA = 999;
                let posB = orderList.indexOf(keyB);
                if (posB === -1 && b.slug) posB = orderList.indexOf(b.slug);
                if (posB === -1 && b.id) posB = orderList.indexOf(b.id);
                if (posB === -1) posB = 999;
                return posA - posB;
              });
            }
          }
        } catch (e) {}
      }

      console.log(`Se encontraron ${products.length} productos.`);

      // Guardar los archivos JSON si la conexión fue exitosa
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      // P0 Security: Excloure dades internes privades d'administració (tasques Kanban) del JSON públic
      const PRIVATE_EVENT_IDS = new Set(['event-config-admin-todos', 'event-config-deleted-news']);
      const publicEventsRaw = events.filter(e => !PRIVATE_EVENT_IDS.has(e.id));

      // Structural CWV Win: Externalitzar imatges Base64 dels JSON públics a /img/generated/ (-98% pes)
      const extNews = externalizeItemsBase64(news, 'news');
      const extEvents = externalizeItemsBase64(publicEventsRaw, 'event');
      const extPhotos = externalizeItemsBase64(photos, 'photo');
      const extProducts = externalizeItemsBase64(products, 'prod');
      news = extNews.items;
      const publicEvents = extEvents.items;
      photos = extPhotos.items;
      products = extProducts.items;
      const totalExtracted = extNews.extractedCount + extEvents.extractedCount + extPhotos.extractedCount + extProducts.extractedCount;
      if (totalExtracted > 0) {
        console.log(`  [CWV] Externalizadas ${totalExtracted} imágenes Base64 a /img/generated/`);
      }

      fs.writeFileSync(path.join(dataDir, 'news.json'), JSON.stringify(news, null, 2), 'utf-8');
      fs.writeFileSync(path.join(dataDir, 'events.json'), JSON.stringify(publicEvents, null, 2), 'utf-8');
      fs.writeFileSync(path.join(dataDir, 'photos.json'), JSON.stringify(photos, null, 2), 'utf-8');
      fs.writeFileSync(path.join(dataDir, 'products.json'), JSON.stringify(products, null, 2), 'utf-8');
      console.log("  [OK] Archivos de datos estáticos guardados en la carpeta /data/");
    } catch (networkErr) {
      console.warn("Aviso: No se pudo conectar con Supabase (modo sin red/local). Usando archivos locales de data/:", networkErr.message || networkErr);
      if (fs.existsSync(path.join(dataDir, 'events.json'))) {
        events = JSON.parse(fs.readFileSync(path.join(dataDir, 'events.json'), 'utf-8'));
        const extEv = externalizeItemsBase64(events, 'event');
        if (extEv.extractedCount > 0) {
          events = extEv.items;
          fs.writeFileSync(path.join(dataDir, 'events.json'), JSON.stringify(events, null, 2), 'utf-8');
        }
      }
      if (fs.existsSync(path.join(dataDir, 'news.json'))) {
        news = JSON.parse(fs.readFileSync(path.join(dataDir, 'news.json'), 'utf-8'));
        const extNw = externalizeItemsBase64(news, 'news');
        if (extNw.extractedCount > 0) {
          news = extNw.items;
          fs.writeFileSync(path.join(dataDir, 'news.json'), JSON.stringify(news, null, 2), 'utf-8');
        }
      }
      news = mergeStaticNews(news, extractDeletedStaticNewsIds(events)).filter(item => item.status !== 'draft');
      if (fs.existsSync(path.join(dataDir, 'photos.json'))) {
        photos = JSON.parse(fs.readFileSync(path.join(dataDir, 'photos.json'), 'utf-8'));
        const extPh = externalizeItemsBase64(photos, 'photo');
        if (extPh.extractedCount > 0) {
          photos = extPh.items;
          fs.writeFileSync(path.join(dataDir, 'photos.json'), JSON.stringify(photos, null, 2), 'utf-8');
        }
      }
      if (fs.existsSync(path.join(dataDir, 'products.json'))) {
        try {
          const localProds = JSON.parse(fs.readFileSync(path.join(dataDir, 'products.json'), 'utf-8'));
          const prodMap = new Map();
          DEFAULT_PRODUCTS.forEach(p => prodMap.set(p.id || p.slug, { ...p }));
          if (localProds && localProds.length > 0) {
            localProds.forEach(p => prodMap.set(p.id || p.slug, { ...prodMap.get(p.id || p.slug), ...p }));
          }
          products = Array.from(prodMap.values());
        } catch (e) {
          products = [...DEFAULT_PRODUCTS];
        }
      } else {
        products = [...DEFAULT_PRODUCTS];
      }
    }

    // 2. Leer las plantillas base
    const templatePathVal = path.join(PUBLIC_DIR, 'noticies.html');
    const templatePathCast = path.join(PUBLIC_DIR, 'es', 'noticies.html');

    if (!fs.existsSync(templatePathVal)) {
      throw new Error(`No se encuentra la plantilla en Valenciano: ${templatePathVal}`);
    }
    if (!fs.existsSync(templatePathCast)) {
      throw new Error(`No se encuentra la plantilla en Castellano: ${templatePathCast}`);
    }

    const templateVal = fs.readFileSync(templatePathVal, 'utf-8');
    const templateCast = fs.readFileSync(templatePathCast, 'utf-8');

    // 3. Procesar cada noticia
    for (const article of news) {
      console.log(`Procesando noticia: "${article.title}" (ID: ${article.id})`);

      // Determinar la URL de la imagen (usar proxy si es Base64, o URL absoluta si es ruta relativa)
      let imageUrl = article.image_url || "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800";
      if (imageUrl.startsWith("data:image")) {
        imageUrl = `https://wqelwzlnxhbhiedmxona.supabase.co/functions/v1/share?image-for-slug=${article.slug || article.id}`;
      } else if (imageUrl.startsWith("/")) {
        imageUrl = `https://www.comiares.es${imageUrl}`;
      }

      // --- GENERAR VERSIÓN EN VALENCIANO ---
      if (article.slug) {
        const slug = article.slug;
        const outDir = path.join(PUBLIC_DIR, 'noticies', slug);
        if (!fs.existsSync(outDir)) {
          fs.mkdirSync(outDir, { recursive: true });
        }

        const title = article.title;
        const subtitle = article.subtitle || "";
        const redirectUrl = `https://www.comiares.es/noticies/${slug}/`;
        const castUrl = article.slug_es ? `https://www.comiares.es/es/noticies/${article.slug_es}/` : redirectUrl;

        let html = templateVal;

        // Reemplazar Meta Tags en Valenciano
        html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(title)} | Comissió de Festes d'Ares del Maestrat</title>`);
        html = html.replace(/<meta name="description" content="[^"]*">/i, `<meta name="description" content="${escapeHtml(subtitle)}">`);
        
        // Open Graph
        html = html.replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${redirectUrl}">`);
        html = html.replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${escapeHtml(title)}">`);
        html = html.replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${escapeHtml(subtitle)}">`);
        html = html.replace(/<meta property="og:image" content="[^"]*">/i, `<meta property="og:image" content="${imageUrl}">`);

        // Twitter
        html = html.replace(/<meta property="twitter:url" content="[^"]*">/i, `<meta property="twitter:url" content="${redirectUrl}">`);
        html = html.replace(/<meta property="twitter:title" content="[^"]*">/i, `<meta property="twitter:title" content="${escapeHtml(title)}">`);
        html = html.replace(/<meta property="twitter:description" content="[^"]*">/i, `<meta property="twitter:description" content="${escapeHtml(subtitle)}">`);
        html = html.replace(/<meta property="twitter:image" content="[^"]*">/i, `<meta property="twitter:image" content="${imageUrl}">`);

        // Canonical & Alternates (hreflang)
        html = html.replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${redirectUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="ca" href="[^"]*">/i, `<link rel="alternate" hreflang="ca" href="${redirectUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="ca-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="ca-ES" href="${redirectUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="es" href="[^"]*">/i, `<link rel="alternate" hreflang="es" href="${castUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="es-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="es-ES" href="${castUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/i, `<link rel="alternate" hreflang="x-default" href="${redirectUrl}">`);

        // Rutas absolutas a la raíz / se usan por defecto, no es necesario ajustar profundidades

        // Inyectar variable de slug estático en el head para la SPA, robots tags y metadata Schema.org
        const eventJsonLdVal = article.event_schema ? `
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "FoodEvent",
      "name": ${JSON.stringify(title)},
      "description": ${JSON.stringify(subtitle)},
      "startDate": "${article.event_schema.startDate}",
      "endDate": "${article.event_schema.endDate}",
      "eventStatus": "https://schema.org/EventScheduled",
      "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
      "image": ["${imageUrl}"],
      "location": {
        "@type": "Place",
        "name": "Plaça d'Ares del Maestrat",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Ares del Maestrat",
          "addressRegion": "Castelló",
          "postalCode": "12165",
          "addressCountry": "ES"
        }
      },
      "organizer": {
        "@type": "Organization",
        "name": "Comissió de Festes d'Ares del Maestrat",
        "url": "https://www.comiares.es"
      },
      "offers": {
        "@type": "Offer",
        "url": "${article.event_schema.offerUrlVal}",
        "price": "${article.event_schema.price}",
        "priceCurrency": "${article.event_schema.priceCurrency}",
        "availability": "https://schema.org/InStock",
        "validThrough": "${article.event_schema.validThrough}"
      }
    }
    </script>` : '';
        const injectionScript = `
    <!-- Inyectado por el generador JAMstack -->
    <meta name="robots" content="max-image-preview:large">
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": ${JSON.stringify(title)},
      "description": ${JSON.stringify(subtitle)},
      "inLanguage": "ca",
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": "${redirectUrl}"
      },
      "image": [
        "${imageUrl}"
      ],
      "datePublished": "${article.created_at}T08:00:00+01:00",
      "dateModified": "${article.updated_at || article.created_at}T08:00:00+01:00",
      "author": [{
        "@type": "Organization",
        "name": "Comissió de Festes d'Ares del Maestrat",
        "url": "https://www.comiares.es"
      }],
      "publisher": {
        "@type": "Organization",
        "name": "Comissió de Festes d'Ares del Maestrat",
        "logo": {
          "@type": "ImageObject",
          "url": "https://www.comiares.es/img/logo.svg"
        }
      }
    }
    </script>
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Inici", "item": "https://www.comiares.es/" },
        { "@type": "ListItem", "position": 2, "name": "Notícies", "item": "https://www.comiares.es/noticies/" },
        { "@type": "ListItem", "position": 3, "name": ${JSON.stringify(title)}, "item": "${redirectUrl}" }
      ]
    }
    </script>${eventJsonLdVal}
    <script>
      window.staticArticleSlug = "${slug}";
    </script>
  </head>`;
        html = html.replace(/<\/head>/i, injectionScript);

        // Guardar archivo
        fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
        console.log(`  [OK] Creado: noticies/${slug}/index.html`);
      }

      // --- GENERAR VERSIÓN EN CASTELLANO ---
      if (article.slug_es) {
        const slugEs = article.slug_es;
        const outDir = path.join(PUBLIC_DIR, 'es', 'noticies', slugEs);
        if (!fs.existsSync(outDir)) {
          fs.mkdirSync(outDir, { recursive: true });
        }

        const titleEs = article.title_es || article.title;
        const subtitleEs = article.subtitle_es || article.subtitle || "";
        const redirectUrl = `https://www.comiares.es/es/noticies/${slugEs}/`;
        const valUrl = article.slug ? `https://www.comiares.es/noticies/${article.slug}/` : redirectUrl;

        let html = templateCast;

        // Reemplazar Meta Tags en Castellano
        html = html.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(titleEs)} | Comisión de Fiestas de Ares del Maestrat</title>`);
        html = html.replace(/<meta name="description" content="[^"]*">/i, `<meta name="description" content="${escapeHtml(subtitleEs)}">`);
        
        // Open Graph
        html = html.replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${redirectUrl}">`);
        html = html.replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${escapeHtml(titleEs)}">`);
        html = html.replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${escapeHtml(subtitleEs)}">`);
        html = html.replace(/<meta property="og:image" content="[^"]*">/i, `<meta property="og:image" content="${imageUrl}">`);

        // Twitter
        html = html.replace(/<meta property="twitter:url" content="[^"]*">/i, `<meta property="twitter:url" content="${redirectUrl}">`);
        html = html.replace(/<meta property="twitter:title" content="[^"]*">/i, `<meta property="twitter:title" content="${escapeHtml(titleEs)}">`);
        html = html.replace(/<meta property="twitter:description" content="[^"]*">/i, `<meta property="twitter:description" content="${escapeHtml(subtitleEs)}">`);
        html = html.replace(/<meta property="twitter:image" content="[^"]*">/i, `<meta property="twitter:image" content="${imageUrl}">`);

        // Canonical & Alternates (hreflang)
        html = html.replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${redirectUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="ca" href="[^"]*">/i, `<link rel="alternate" hreflang="ca" href="${valUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="ca-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="ca-ES" href="${valUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="es" href="[^"]*">/i, `<link rel="alternate" hreflang="es" href="${redirectUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="es-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="es-ES" href="${redirectUrl}">`);
        html = html.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/i, `<link rel="alternate" hreflang="x-default" href="${valUrl}">`);

        // Rutas absolutas a la raíz / se usan por defecto, no es necesario ajustar profundidades

        // Inyectar variable de slug estático en el head para la SPA, robots tags y metadata Schema.org
        const eventJsonLdEs = article.event_schema ? `
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "FoodEvent",
      "name": ${JSON.stringify(titleEs)},
      "description": ${JSON.stringify(subtitleEs)},
      "startDate": "${article.event_schema.startDate}",
      "endDate": "${article.event_schema.endDate}",
      "eventStatus": "https://schema.org/EventScheduled",
      "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
      "image": ["${imageUrl}"],
      "location": {
        "@type": "Place",
        "name": "Plaza de Ares del Maestrat",
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Ares del Maestrat",
          "addressRegion": "Castellón",
          "postalCode": "12165",
          "addressCountry": "ES"
        }
      },
      "organizer": {
        "@type": "Organization",
        "name": "Comisión de Fiestas de Ares del Maestrat",
        "url": "https://www.comiares.es/es/"
      },
      "offers": {
        "@type": "Offer",
        "url": "${article.event_schema.offerUrlEs}",
        "price": "${article.event_schema.price}",
        "priceCurrency": "${article.event_schema.priceCurrency}",
        "availability": "https://schema.org/InStock",
        "validThrough": "${article.event_schema.validThrough}"
      }
    }
    </script>` : '';
        const injectionScript = `
    <!-- Inyectado por el generador JAMstack -->
    <meta name="robots" content="max-image-preview:large">
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": ${JSON.stringify(titleEs)},
      "description": ${JSON.stringify(subtitleEs)},
      "inLanguage": "es",
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": "${redirectUrl}"
      },
      "image": [
        "${imageUrl}"
      ],
      "datePublished": "${article.created_at}T08:00:00+01:00",
      "dateModified": "${article.updated_at || article.created_at}T08:00:00+01:00",
      "author": [{
        "@type": "Organization",
        "name": "Comisión de Fiestas de Ares del Maestrat",
        "url": "https://www.comiares.es/es/"
      }],
      "publisher": {
        "@type": "Organization",
        "name": "Comisión de Fiestas de Ares del Maestrat",
        "logo": {
          "@type": "ImageObject",
          "url": "https://www.comiares.es/img/logo.svg"
        }
      }
    }
    </script>
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Inicio", "item": "https://www.comiares.es/es/" },
        { "@type": "ListItem", "position": 2, "name": "Noticias", "item": "https://www.comiares.es/es/noticies/" },
        { "@type": "ListItem", "position": 3, "name": ${JSON.stringify(titleEs)}, "item": "${redirectUrl}" }
      ]
    }
    </script>${eventJsonLdEs}
    <script>
      window.staticArticleSlug = "${slugEs}";
    </script>
  </head>`;
        html = html.replace(/<\/head>/i, injectionScript);

        // Guardar archivo
        fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf-8');
        console.log(`  [OK] Creado: es/noticies/${slugEs}/index.html`);
      }
    }

    // --- GENERAR LISTADOS DE NOTICIAS DE SUBDIRECTORIO ---
    console.log("Generando archivos index.html para listados de noticias en subdirectorios...");
    
    // Valenciano: copiar noticies.html a noticies/index.html
    const listDirVal = path.join(PUBLIC_DIR, 'noticies');
    if (!fs.existsSync(listDirVal)) {
      fs.mkdirSync(listDirVal, { recursive: true });
    }
    fs.writeFileSync(path.join(listDirVal, 'index.html'), templateVal, 'utf-8');
    console.log("  [OK] Creado listado: noticies/index.html");

    // Castellano: copiar es/noticies.html a es/noticies/index.html
    const listDirCast = path.join(PUBLIC_DIR, 'es', 'noticies');
    if (!fs.existsSync(listDirCast)) {
      fs.mkdirSync(listDirCast, { recursive: true });
    }
    fs.writeFileSync(path.join(listDirCast, 'index.html'), templateCast, 'utf-8');
    console.log("  [OK] Creado listado: es/noticies/index.html");

    // --- GENERAR PÁGINAS ESTÁTICAS DE PRODUCTOS (CAMISETES) ---
    console.log("Generando páginas estáticas de productos...");
    const templateProdValPath = path.join(PUBLIC_DIR, 'camisetes.html');
    const templateProdCastPath = path.join(PUBLIC_DIR, 'es', 'camisetes.html');

    if (fs.existsSync(templateProdValPath) && fs.existsSync(templateProdCastPath)) {
      const templateProdVal = fs.readFileSync(templateProdValPath, 'utf-8');
      const templateProdCast = fs.readFileSync(templateProdCastPath, 'utf-8');

      // Keep root camisetes & tenda directory indices in sync with templates
      fs.mkdirSync(path.join(PUBLIC_DIR, 'camisetes'), { recursive: true });
      fs.mkdirSync(path.join(PUBLIC_DIR, 'es', 'camisetes'), { recursive: true });
      fs.mkdirSync(path.join(PUBLIC_DIR, 'tenda'), { recursive: true });
      fs.mkdirSync(path.join(PUBLIC_DIR, 'es', 'tenda'), { recursive: true });
      fs.writeFileSync(path.join(PUBLIC_DIR, 'camisetes', 'index.html'), templateProdVal, 'utf-8');
      fs.writeFileSync(path.join(PUBLIC_DIR, 'es', 'camisetes', 'index.html'), templateProdCast, 'utf-8');
      if (fs.existsSync(path.join(PUBLIC_DIR, 'tenda.html'))) {
        fs.writeFileSync(path.join(PUBLIC_DIR, 'tenda', 'index.html'), fs.readFileSync(path.join(PUBLIC_DIR, 'tenda.html'), 'utf-8'), 'utf-8');
      }
      if (fs.existsSync(path.join(PUBLIC_DIR, 'es', 'tenda.html'))) {
        fs.writeFileSync(path.join(PUBLIC_DIR, 'es', 'tenda', 'index.html'), fs.readFileSync(path.join(PUBLIC_DIR, 'es', 'tenda.html'), 'utf-8'), 'utf-8');
      }

      for (const product of products) {
        if (!product.slug) continue;
        console.log(`Procesando producto: "${product.name}" (Slug: ${product.slug})`);

        const isAbrasam = product.id === 'prod-dinar-abrasam-2026' || product.slug === 'dinar-abrasam';
        const abrasamDeadline = new Date('2026-12-03T00:00:00+01:00').getTime();
        const isAbrasamExpired = isAbrasam && (Date.now() >= abrasamDeadline);
        if (isAbrasamExpired) {
          product.status = 'closed';
        }

        let imageUrl = product.image_url || "https://www.comiares.es/img/camiseta-product.jpg";
        imageUrl = getAbsoluteImageUrl(imageUrl);

        // --- VALENCIANO ---
        const outDirVal = path.join(PUBLIC_DIR, 'tenda', product.slug);
        if (!fs.existsSync(outDirVal)) {
          fs.mkdirSync(outDirVal, { recursive: true });
        }
        const outDirCamVal = path.join(PUBLIC_DIR, 'camisetes', product.slug);
        if (!fs.existsSync(outDirCamVal)) {
          fs.mkdirSync(outDirCamVal, { recursive: true });
        }

        const titleVal = product.name || "Samarreta Homenatge Ares SD";
        const descVal = product.description || "Reserva la Samarreta Homenatge a l'Ares SD. Edició limitada de la Comissió de Festes d'Ares del Maestrat.";
        const redirectUrlVal = `https://www.comiares.es/tenda/${product.slug}/`;
        const redirectUrlCast = `https://www.comiares.es/es/tenda/${product.slug}/`;

        let productImages = [];
        if (Array.isArray(product.images)) productImages = product.images.filter(Boolean);
        else if (typeof product.images === 'string' && product.images.trim()) {
          try { productImages = JSON.parse(product.images).filter(Boolean); } catch(e) { productImages = product.images.split(',').map(s => s.trim()).filter(Boolean); }
        }
        if (productImages.length === 0 && product.image_url) productImages = [product.image_url];
        const primaryImg = productImages.length > 0 ? productImages[0] : (product.image_url || '/img/camiseta-1.webp');
        const priceVal = parseFloat(product.price) || 35.00;

        let sizesList = Array.isArray(product.sizes) ? product.sizes : [];
        if (typeof product.sizes === 'string') {
          try { sizesList = JSON.parse(product.sizes); } catch(e) { sizesList = product.sizes.split(',').map(s => s.trim()); }
        }
        if (!sizesList || sizesList.length === 0) sizesList = ["Talla Única"];

        let galleryStripVal = '';
        if (productImages.length > 1) {
          galleryStripVal = `<div class="gallery-thumbs product-gallery-strip" id="product-gallery-strip" style="display:flex;">` +
            productImages.map((img, idx) => `
              <div class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-img="${img}" data-alt="${escapeHtml(titleVal)} — Imatge ${idx + 1}">
                <img src="${img}" alt="${escapeHtml(titleVal)} — Imatge ${idx + 1}">
              </div>
            `).join('') + `</div>`;
        } else if (productImages.length === 1) {
          galleryStripVal = `<div class="gallery-thumbs product-gallery-strip" id="product-gallery-strip" style="display:flex;">
            <div class="gallery-thumb active" data-img="${productImages[0]}" data-alt="${escapeHtml(titleVal)} — Imatge 1">
              <img src="${productImages[0]}" alt="${escapeHtml(titleVal)} — Imatge 1">
            </div>
          </div>`;
        } else {
          galleryStripVal = `<div class="gallery-thumbs product-gallery-strip" id="product-gallery-strip" style="display:none;"></div>`;
        }

        const isFoodProd = product.is_food || product.slug === 'dinar-abrasam' || (product.category && product.category.toLowerCase().includes('menjar')) || (product.category_es && product.category_es.toLowerCase().includes('comida'));

        let sizeGridVal = '';
        if (isFoodProd) {
          sizeGridVal = `<div class="size-grid menu-grid" id="size-grid">` +
            sizesList.map(s => `<button type="button" class="size-btn" data-size="${s}"><span>${s}</span></button>`).join('') +
            `</div>`;
        } else {
          sizeGridVal = `<div class="size-grid" id="size-grid">` +
            sizesList.map(s => `<button type="button" class="size-btn ${sizesList.length === 1 ? 'active' : ''}" data-size="${s}">${s}</button>`).join('') +
            `</div>`;
        }

        let htmlVal = templateProdVal;
        htmlVal = htmlVal.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(titleVal)} | Tenda Oficial Comissió de Festes</title>`);
        htmlVal = htmlVal.replace(/<meta name="description" content="[^"]*">/i, `<meta name="description" content="${escapeHtml(descVal)}">`);
        htmlVal = htmlVal.replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${redirectUrlVal}">`);
        htmlVal = htmlVal.replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${escapeHtml(titleVal)}">`);
        htmlVal = htmlVal.replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${escapeHtml(descVal)}">`);
        htmlVal = htmlVal.replace(/<meta property="og:image" content="[^"]*">/i, `<meta property="og:image" content="${imageUrl}">`);
        htmlVal = htmlVal.replace(/<meta property="twitter:url" content="[^"]*">/i, `<meta property="twitter:url" content="${redirectUrlVal}">`);
        htmlVal = htmlVal.replace(/<meta property="twitter:title" content="[^"]*">/i, `<meta property="twitter:title" content="${escapeHtml(titleVal)}">`);
        htmlVal = htmlVal.replace(/<meta property="twitter:description" content="[^"]*">/i, `<meta property="twitter:description" content="${escapeHtml(descVal)}">`);
        htmlVal = htmlVal.replace(/<meta property="twitter:image" content="[^"]*">/i, `<meta property="twitter:image" content="${imageUrl}">`);
        htmlVal = htmlVal.replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${redirectUrlVal}">`);
        htmlVal = htmlVal.replace(/<link rel="alternate" hreflang="ca" href="[^"]*">/i, `<link rel="alternate" hreflang="ca" href="${redirectUrlVal}">`);
        htmlVal = htmlVal.replace(/<link rel="alternate" hreflang="ca-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="ca-ES" href="${redirectUrlVal}">`);
        htmlVal = htmlVal.replace(/<link rel="alternate" hreflang="es" href="[^"]*">/i, `<link rel="alternate" hreflang="es" href="${redirectUrlCast}">`);
        htmlVal = htmlVal.replace(/<link rel="alternate" hreflang="es-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="es-ES" href="${redirectUrlCast}">`);
        htmlVal = htmlVal.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/i, `<link rel="alternate" hreflang="x-default" href="${redirectUrlVal}">`);

        // Static DOM replacements for Valencian product HTML
        htmlVal = htmlVal.replace(/<h1[^>]*id="product-title"[^>]*>[\s\S]*?<\/h1>/i, `<h1 class="product-title" id="product-title">${escapeHtml(titleVal)}</h1>`);
        htmlVal = htmlVal.replace(/<p[^>]*id="product-subtitle"[^>]*>[\s\S]*?<\/p>/i, `<p class="product-subtitle" id="product-subtitle">${escapeHtml(descVal)}</p>`);
        htmlVal = htmlVal.replace(/<div[^>]*id="product-price"[^>]*>[\s\S]*?<\/div>/i, `<div class="product-price" id="product-price">${Math.floor(priceVal)}<span style="font-size:1.2rem;">€</span></div>`);
        htmlVal = htmlVal.replace(/<div[^>]*id="total-display"[^>]*>[\s\S]*?<\/div>/i, `<div class="total-display" id="total-display">${priceVal.toFixed(2)}€</div>`);
        htmlVal = htmlVal.replace(/<span id="btn-confirm-label">[\s\S]*?<\/span>/i, `<span id="btn-confirm-label">Confirmar Reserva (${priceVal.toFixed(2)}€)</span>`);
        htmlVal = htmlVal.replace(/<span id="modal-total">[\s\S]*?<\/span>/i, `<span id="modal-total">${priceVal.toFixed(2)}€</span>`);
        htmlVal = htmlVal.replace(/<img[^>]*id="main-img"[^>]*>/i, `<img src="${primaryImg}" alt="${escapeHtml(titleVal)}" id="main-img">`);
        htmlVal = htmlVal.replace(/<span[^>]*id="breadcrumb-product-name"[^>]*>[\s\S]*?<\/span>/i, `<span id="breadcrumb-product-name">${escapeHtml(titleVal)}</span>`);
        htmlVal = htmlVal.replace(/<span[^>]*id="modal-product-name"[^>]*>[\s\S]*?<\/span>/i, `<span id="modal-product-name">${escapeHtml(titleVal)}</span>`);
        htmlVal = htmlVal.replace(/<div[^>]*id="product-gallery-strip"[^>]*>[\s\S]*?<\/div>/i, galleryStripVal);
        htmlVal = htmlVal.replace(/<div[^>]*id="size-grid"[^>]*>[\s\S]*?<\/div>/i, sizeGridVal);

        const isSingleSizeVal = sizesList.length === 1 && (sizesList[0] === 'Talla Única' || sizesList[0] === 'Talla única');
        if (isFoodProd) {
          htmlVal = htmlVal.replace(/<span id="product-option-title">[\s\S]*?<\/span>/i, `<span id="product-option-title">Menú a triar <span id="selected-size-label" style="color:var(--text-primary);text-transform:none;letter-spacing:0;font-size:0.8rem;"></span></span>`);
          htmlVal = htmlVal.replace(/<a id="size-guide-toggle-link"[^>]*>[\s\S]*?<\/a>/i, `<a id="size-guide-toggle-link" style="display:none;"></a>`);
          htmlVal = htmlVal.replace(/<div class="size-guide-accordion" id="size-accordion"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="divider">)/i, `<div class="size-guide-accordion" id="size-accordion" style="display:none;"></div>`);
        } else if (isSingleSizeVal) {
          htmlVal = htmlVal.replace(/<a id="size-guide-toggle-link"[^>]*>[\s\S]*?<\/a>/i, `<a id="size-guide-toggle-link" style="display:none;">Guia de talles →</a>`);
          htmlVal = htmlVal.replace(/<div class="size-guide-accordion" id="size-accordion"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="divider">)/i, `<div class="size-guide-accordion" id="size-accordion" style="display:none;"></div>`);
          htmlVal = htmlVal.replace(/<span id="selected-size-label"[^>]*>[\s\S]*?<\/span>/i, `<span id="selected-size-label" style="color:var(--text-primary);text-transform:none;letter-spacing:0;font-size:0.8rem;">— Talla Única</span>`);
        } else {
          htmlVal = htmlVal.replace(/<a id="size-guide-toggle-link"[^>]*>[\s\S]*?<\/a>/i, `<a id="size-guide-toggle-link" style="display:inline-block;">Guia de talles →</a>`);
          htmlVal = htmlVal.replace(/<div class="size-guide-accordion" id="size-accordion"[^>]*style="display:none;"/i, `<div class="size-guide-accordion" id="size-accordion" style="display:block;"`);
          if (product.slug === 'samarreta-mirador-maestrat') {
            htmlVal = htmlVal.replace(/<div class="size-guide-body">[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="divider">)/i, `<div class="size-guide-body">
              <table class="sg-table">
                <thead><tr><th></th><th>XS</th><th>S</th><th>M</th><th>L</th><th>XL</th><th>2XL</th><th>3XL</th><th>4XL</th><th>5XL</th></tr></thead>
                <tbody>
                  <tr><td title="Llargada total">A (Llarg)</td><td>68</td><td>70</td><td>72</td><td>74</td><td>76</td><td>78</td><td>82</td><td>84</td><td>84</td></tr>
                  <tr><td title="Amplada total">B (Ample)</td><td>48</td><td>51</td><td>53,5</td><td>56</td><td>58</td><td>61</td><td>66</td><td>68</td><td>68</td></tr>
                </tbody>
              </table>
              <p class="sg-note"><strong>A</strong> = Llargada (cm) · <strong>B</strong> = Amplada (cm)</p>
              <div style="margin-top: 0.75rem; text-align: center;">
                <a href="/img/tallatge-mirador.png" target="_blank" rel="noopener" style="font-size: 0.82rem; font-weight: 700; color: var(--color-primary); text-decoration: underline; display: inline-flex; align-items: center; gap: 0.35rem;">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
                  Veure fitxa tècnica de tallatge oficial (imatge)
                </a>
              </div>
            </div></div>`);
          }
        }

        const isClosedVal = product.status === 'closed' || product.status === 'sold_out' || product.active === false;
        if (isClosedVal) {
          if (isAbrasamExpired) {
            htmlVal = htmlVal.replace(/<div id="closed-overlay">[\s\S]*?<\/div>/i, `<div id="closed-overlay" style="display:block;">
              <strong>🔒 Reserves tancades</strong>
              <p>El termini per a apuntar-se al dinar de l'Abrasa'm va finalitzar el 2 de desembre a les 23:59h.</p>
            </div>`);
          } else if (product.active === false) {
            htmlVal = htmlVal.replace(/<div id="closed-overlay">[\s\S]*?<\/div>/i, `<div id="closed-overlay" style="display:block;">
              <strong>🔒 Producte no disponible</strong>
              <p>Aquest producte es troba actualment desactivat de la tenda.</p>
            </div>`);
          } else {
            htmlVal = htmlVal.replace(/<div id="closed-overlay">/i, `<div id="closed-overlay" style="display:block;">`);
          }
          htmlVal = removeElementById(htmlVal, 'purchase-section');
          htmlVal = removeElementById(htmlVal, 'modal-reservation');
        }

        if (isFoodProd) {
          htmlVal = htmlVal.replace(/<div id="modal-payment-notice"[\s\S]*?<\/div>/i, `<div id="modal-payment-notice" style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:0.75rem 1rem;font-size:0.8rem;color:#92400e;margin-bottom:1.25rem;line-height:1.4;">
            🔥 <strong>Pagament el mateix dia (5 de desembre):</strong> El pagament es realitzarà el mateix dia pel matí mentre s'estiguen preparant les brases a la plaça. Rebràs un correu de confirmació de la teua reserva.
          </div>`);
          htmlVal = htmlVal.replace(/<div class="btn-secure"[\s\S]*?<\/div>/i, `<div class="btn-secure" style="display:flex;align-items:center;justify-content:center;gap:0.4rem;font-size:0.75rem;color:var(--text-muted);margin-top:0.6rem;">
            <i data-lucide="utensils" style="width:14px;height:14px;"></i>
            Pagament el 5 de desembre a les brases · Confirmació per correu
          </div>`);
          htmlVal = htmlVal.replace(/<div class="info-badges">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/main>/i, `<div class="info-badges">
            <div class="info-badge-item">
              <i data-lucide="calendar"></i>
              <div>
                <strong>5 de desembre de 2026</strong>
                <br><span>Jornades Gastronòmiques a la brasa a Ares del Maestrat</span>
              </div>
            </div>
            <div class="info-badge-item">
              <i data-lucide="clock"></i>
              <div>
                <strong>Termini d'inscripció</strong>
                <br><span>Fins el 2 de desembre per poder apuntar-se</span>
              </div>
            </div>
            <div class="info-badge-item">
              <i data-lucide="flame"></i>
              <div>
                <strong>Pagament presencial a les brases</strong>
                <br><span>S'abonarà el matí del 5 de desembre mentre es preparen les brases</span>
              </div>
            </div>
            <div class="info-badge-item">
              <i data-lucide="mail"></i>
              <div>
                <strong>Confirmació per correu</strong>
                <br><span>Rebràs la confirmació i resum de la teua reserva per correu electrònic</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>`);
        }

        const injectionVal = `
    <!-- Inyectado por el generador JAMstack de productos -->
    <meta name="robots" content="max-image-preview:large">
    <script>
      window.staticProductSlug = "${product.slug}";
    </script>
  </head>`;
        htmlVal = htmlVal.replace(/<\/head>/i, injectionVal);

        fs.writeFileSync(path.join(outDirVal, 'index.html'), htmlVal, 'utf-8');
        fs.writeFileSync(path.join(outDirCamVal, 'index.html'), htmlVal, 'utf-8');
        console.log(`  [OK] Creado: tenda/${product.slug}/index.html (y camisetes/${product.slug}/index.html)`);

        // --- CASTELLANO ---
        const outDirCast = path.join(PUBLIC_DIR, 'es', 'tenda', product.slug);
        if (!fs.existsSync(outDirCast)) {
          fs.mkdirSync(outDirCast, { recursive: true });
        }
        const outDirCamCast = path.join(PUBLIC_DIR, 'es', 'camisetes', product.slug);
        if (!fs.existsSync(outDirCamCast)) {
          fs.mkdirSync(outDirCamCast, { recursive: true });
        }

        const titleCast = product.name_es || product.name || "Camiseta Homenaje Ares SD";
        const descCast = product.description_es || product.description || "Reserva la Camiseta Homenaje al Ares SD. Edición limitada de la Comisión de Fiestas de Ares del Maestrat.";

        let galleryStripCast = '';
        if (productImages.length > 1) {
          galleryStripCast = `<div class="gallery-thumbs product-gallery-strip" id="product-gallery-strip" style="display:flex;">` +
            productImages.map((img, idx) => `
              <div class="gallery-thumb ${idx === 0 ? 'active' : ''}" data-img="${img}" data-alt="${escapeHtml(titleCast)} — Imagen ${idx + 1}">
                <img src="${img}" alt="${escapeHtml(titleCast)} — Imagen ${idx + 1}">
              </div>
            `).join('') + `</div>`;
        } else if (productImages.length === 1) {
          galleryStripCast = `<div class="gallery-thumbs product-gallery-strip" id="product-gallery-strip" style="display:flex;">
            <div class="gallery-thumb active" data-img="${productImages[0]}" data-alt="${escapeHtml(titleCast)} — Imagen 1">
              <img src="${productImages[0]}" alt="${escapeHtml(titleCast)} — Imagen 1">
            </div>
          </div>`;
        } else {
          galleryStripCast = `<div class="gallery-thumbs product-gallery-strip" id="product-gallery-strip" style="display:none;"></div>`;
        }

        let sizesListCast = Array.isArray(product.sizes_es || product.sizes) ? (product.sizes_es || product.sizes) : [];
        if (typeof sizesListCast === 'string') {
          try { sizesListCast = JSON.parse(sizesListCast); } catch(e) { sizesListCast = sizesListCast.split(',').map(s => s.trim()); }
        }
        if (!sizesListCast || sizesListCast.length === 0) sizesListCast = ["Talla Única"];

        let sizeGridCast = '';
        if (isFoodProd) {
          sizeGridCast = `<div class="size-grid menu-grid" id="size-grid">` +
            sizesListCast.map(s => `<button type="button" class="size-btn" data-size="${s}"><span>${s}</span></button>`).join('') +
            `</div>`;
        } else {
          sizeGridCast = `<div class="size-grid" id="size-grid">` +
            sizesListCast.map(s => `<button type="button" class="size-btn ${sizesListCast.length === 1 ? 'active' : ''}" data-size="${s}">${s}</button>`).join('') +
            `</div>`;
        }

        let htmlCast = templateProdCast;
        htmlCast = htmlCast.replace(/<title>[^<]*<\/title>/i, `<title>${escapeHtml(titleCast)} | Tienda Oficial Comisión de Fiestas</title>`);
        htmlCast = htmlCast.replace(/<meta name="description" content="[^"]*">/i, `<meta name="description" content="${escapeHtml(descCast)}">`);
        htmlCast = htmlCast.replace(/<meta property="og:url" content="[^"]*">/i, `<meta property="og:url" content="${redirectUrlCast}">`);
        htmlCast = htmlCast.replace(/<meta property="og:title" content="[^"]*">/i, `<meta property="og:title" content="${escapeHtml(titleCast)}">`);
        htmlCast = htmlCast.replace(/<meta property="og:description" content="[^"]*">/i, `<meta property="og:description" content="${escapeHtml(descCast)}">`);
        htmlCast = htmlCast.replace(/<meta property="og:image" content="[^"]*">/i, `<meta property="og:image" content="${imageUrl}">`);
        htmlCast = htmlCast.replace(/<meta property="twitter:url" content="[^"]*">/i, `<meta property="twitter:url" content="${redirectUrlCast}">`);
        htmlCast = htmlCast.replace(/<meta property="twitter:title" content="[^"]*">/i, `<meta property="twitter:title" content="${escapeHtml(titleCast)}">`);
        htmlCast = htmlCast.replace(/<meta property="twitter:description" content="[^"]*">/i, `<meta property="twitter:description" content="${escapeHtml(descCast)}">`);
        htmlCast = htmlCast.replace(/<meta property="twitter:image" content="[^"]*">/i, `<meta property="twitter:image" content="${imageUrl}">`);
        htmlCast = htmlCast.replace(/<link rel="canonical" href="[^"]*">/i, `<link rel="canonical" href="${redirectUrlCast}">`);
        htmlCast = htmlCast.replace(/<link rel="alternate" hreflang="ca" href="[^"]*">/i, `<link rel="alternate" hreflang="ca" href="${redirectUrlVal}">`);
        htmlCast = htmlCast.replace(/<link rel="alternate" hreflang="ca-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="ca-ES" href="${redirectUrlVal}">`);
        htmlCast = htmlCast.replace(/<link rel="alternate" hreflang="es" href="[^"]*">/i, `<link rel="alternate" hreflang="es" href="${redirectUrlCast}">`);
        htmlCast = htmlCast.replace(/<link rel="alternate" hreflang="es-ES" href="[^"]*">/i, `<link rel="alternate" hreflang="es-ES" href="${redirectUrlCast}">`);
        htmlCast = htmlCast.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*">/i, `<link rel="alternate" hreflang="x-default" href="${redirectUrlVal}">`);

        // Static DOM replacements for Spanish product HTML
        htmlCast = htmlCast.replace(/<h1[^>]*id="product-title"[^>]*>[\s\S]*?<\/h1>/i, `<h1 class="product-title" id="product-title">${escapeHtml(titleCast)}</h1>`);
        htmlCast = htmlCast.replace(/<p[^>]*id="product-subtitle"[^>]*>[\s\S]*?<\/p>/i, `<p class="product-subtitle" id="product-subtitle">${escapeHtml(descCast)}</p>`);
        htmlCast = htmlCast.replace(/<div[^>]*id="product-price"[^>]*>[\s\S]*?<\/div>/i, `<div class="product-price" id="product-price">${Math.floor(priceVal)}<span style="font-size:1.2rem;">€</span></div>`);
        htmlCast = htmlCast.replace(/<div[^>]*id="total-display"[^>]*>[\s\S]*?<\/div>/i, `<div class="total-display" id="total-display">${priceVal.toFixed(2)}€</div>`);
        htmlCast = htmlCast.replace(/<span id="btn-confirm-label">[\s\S]*?<\/span>/i, `<span id="btn-confirm-label">Confirmar Reserva (${priceVal.toFixed(2)}€)</span>`);
        htmlCast = htmlCast.replace(/<span id="modal-total">[\s\S]*?<\/span>/i, `<span id="modal-total">${priceVal.toFixed(2)}€</span>`);
        htmlCast = htmlCast.replace(/<img[^>]*id="main-img"[^>]*>/i, `<img src="${primaryImg}" alt="${escapeHtml(titleCast)}" id="main-img">`);
        htmlCast = htmlCast.replace(/<span[^>]*id="breadcrumb-product-name"[^>]*>[\s\S]*?<\/span>/i, `<span id="breadcrumb-product-name">${escapeHtml(titleCast)}</span>`);
        htmlCast = htmlCast.replace(/<span[^>]*id="modal-product-name"[^>]*>[\s\S]*?<\/span>/i, `<span id="modal-product-name">${escapeHtml(titleCast)}</span>`);
        htmlCast = htmlCast.replace(/<div[^>]*id="product-gallery-strip"[^>]*>[\s\S]*?<\/div>/i, galleryStripCast);
        htmlCast = htmlCast.replace(/<div[^>]*id="size-grid"[^>]*>[\s\S]*?<\/div>/i, sizeGridCast);

        const isSingleSizeCast = sizesListCast.length === 1 && (sizesListCast[0] === 'Talla Única' || sizesListCast[0] === 'Talla única');
        if (isFoodProd) {
          htmlCast = htmlCast.replace(/<span id="product-option-title">[\s\S]*?<\/span>/i, `<span id="product-option-title">Menú a elegir <span id="selected-size-label" style="color:var(--text-primary);text-transform:none;letter-spacing:0;font-size:0.8rem;"></span></span>`);
          htmlCast = htmlCast.replace(/<a id="size-guide-toggle-link"[^>]*>[\s\S]*?<\/a>/i, `<a id="size-guide-toggle-link" style="display:none;"></a>`);
          htmlCast = htmlCast.replace(/<div class="size-guide-accordion" id="size-accordion"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="divider">)/i, `<div class="size-guide-accordion" id="size-accordion" style="display:none;"></div>`);
        } else if (isSingleSizeCast) {
          htmlCast = htmlCast.replace(/<a id="size-guide-toggle-link"[^>]*>[\s\S]*?<\/a>/i, `<a id="size-guide-toggle-link" style="display:none;">Guía de tallas →</a>`);
          htmlCast = htmlCast.replace(/<div class="size-guide-accordion" id="size-accordion"[^>]*>[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="divider">)/i, `<div class="size-guide-accordion" id="size-accordion" style="display:none;"></div>`);
          htmlCast = htmlCast.replace(/<span id="selected-size-label"[^>]*>[\s\S]*?<\/span>/i, `<span id="selected-size-label" style="color:var(--text-primary);text-transform:none;letter-spacing:0;font-size:0.8rem;">— Talla Única</span>`);
        } else {
          htmlCast = htmlCast.replace(/<a id="size-guide-toggle-link"[^>]*>[\s\S]*?<\/a>/i, `<a id="size-guide-toggle-link" style="display:inline-block;">Guía de tallas →</a>`);
          htmlCast = htmlCast.replace(/<div class="size-guide-accordion" id="size-accordion"[^>]*style="display:none;"/i, `<div class="size-guide-accordion" id="size-accordion" style="display:block;"`);
          if (product.slug === 'samarreta-mirador-maestrat') {
            htmlCast = htmlCast.replace(/<div class="size-guide-body">[\s\S]*?<\/div>\s*<\/div>\s*(?=<div class="divider">)/i, `<div class="size-guide-body">
              <table class="sg-table">
                <thead><tr><th></th><th>XS</th><th>S</th><th>M</th><th>L</th><th>XL</th><th>2XL</th><th>3XL</th><th>4XL</th><th>5XL</th></tr></thead>
                <tbody>
                  <tr><td title="Longitud total">A (Largo)</td><td>68</td><td>70</td><td>72</td><td>74</td><td>76</td><td>78</td><td>82</td><td>84</td><td>84</td></tr>
                  <tr><td title="Anchura total">B (Ancho)</td><td>48</td><td>51</td><td>53,5</td><td>56</td><td>58</td><td>61</td><td>66</td><td>68</td><td>68</td></tr>
                </tbody>
              </table>
              <p class="sg-note"><strong>A</strong> = Longitud (cm) · <strong>B</strong> = Anchura (cm)</p>
              <div style="margin-top: 0.75rem; text-align: center;">
                <a href="/img/tallatge-mirador.png" target="_blank" rel="noopener" style="font-size: 0.82rem; font-weight: 700; color: var(--color-primary); text-decoration: underline; display: inline-flex; align-items: center; gap: 0.35rem;">
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
                  Ver ficha técnica de tallaje oficial (imagen)
                </a>
              </div>
            </div></div>`);
          }
        }

        const isClosedCast = product.status === 'closed' || product.status === 'sold_out' || product.active === false;
        if (isClosedCast) {
          if (isAbrasamExpired) {
            htmlCast = htmlCast.replace(/<div id="closed-overlay">[\s\S]*?<\/div>/i, `<div id="closed-overlay" style="display:block;">
              <strong>🔒 Reservas cerradas</strong>
              <p>El plazo para apuntarse a la comida del Abrasa'm finalizó el 2 de diciembre a las 23:59h.</p>
            </div>`);
          } else if (product.active === false) {
            htmlCast = htmlCast.replace(/<div id="closed-overlay">[\s\S]*?<\/div>/i, `<div id="closed-overlay" style="display:block;">
              <strong>🔒 Producto no disponible</strong>
              <p>Este producto se encuentra actualmente desactivado de la tienda.</p>
            </div>`);
          } else {
            htmlCast = htmlCast.replace(/<div id="closed-overlay">/i, `<div id="closed-overlay" style="display:block;">`);
          }
          htmlCast = removeElementById(htmlCast, 'purchase-section');
          htmlCast = removeElementById(htmlCast, 'modal-reservation');
        }

        if (isFoodProd) {
          htmlCast = htmlCast.replace(/<div id="modal-payment-notice"[\s\S]*?<\/div>/i, `<div id="modal-payment-notice" style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:0.75rem 1rem;font-size:0.8rem;color:#92400e;margin-bottom:1.25rem;line-height:1.4;">
            🔥 <strong>Pago el mismo día (5 de diciembre):</strong> El pago se realizará el mismo día por la mañana mientras se estén preparando las brasas en la plaza. Recibirás un correo de confirmación de tu reserva.
          </div>`);
          htmlCast = htmlCast.replace(/<div class="btn-secure"[\s\S]*?<\/div>/i, `<div class="btn-secure" style="display:flex;align-items:center;justify-content:center;gap:0.4rem;font-size:0.75rem;color:var(--text-muted);margin-top:0.6rem;">
            <i data-lucide="utensils" style="width:14px;height:14px;"></i>
            Pago el 5 de diciembre en las brasas · Confirmación por email
          </div>`);
          htmlCast = htmlCast.replace(/<div class="info-badges">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/main>/i, `<div class="info-badges">
            <div class="info-badge-item">
              <i data-lucide="calendar"></i>
              <div>
                <strong>5 de diciembre de 2026</strong>
                <br><span>Jornadas Gastronómicas a la brasa en Ares del Maestrat</span>
              </div>
            </div>
            <div class="info-badge-item">
              <i data-lucide="clock"></i>
              <div>
                <strong>Plazo de inscripción</strong>
                <br><span>Hasta el 2 de diciembre para poder apuntarse</span>
              </div>
            </div>
            <div class="info-badge-item">
              <i data-lucide="flame"></i>
              <div>
                <strong>Pago presencial en las brasas</strong>
                <br><span>Se abonará la mañana del 5 de diciembre mientras se preparan las brasas</span>
              </div>
            </div>
            <div class="info-badge-item">
              <i data-lucide="mail"></i>
              <div>
                <strong>Confirmación por email</strong>
                <br><span>Recibirás la confirmación y resumen de tu reserva por correo electrónico</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>`);
        }

        const injectionCast = `
    <!-- Inyectado por el generador JAMstack de productos -->
    <meta name="robots" content="max-image-preview:large">
    <script>
      window.staticProductSlug = "${product.slug}";
    </script>
  </head>`;
        htmlCast = htmlCast.replace(/<\/head>/i, injectionCast);

        fs.writeFileSync(path.join(outDirCast, 'index.html'), htmlCast, 'utf-8');
        fs.writeFileSync(path.join(outDirCamCast, 'index.html'), htmlCast, 'utf-8');
        console.log(`  [OK] Creado: es/tenda/${product.slug}/index.html (y es/camisetes/${product.slug}/index.html)`);
      }
    }

    // Ensure /tenda/ and /es/tenda/ directories have index.html
    const tendaDir = path.join(PUBLIC_DIR, 'tenda');
    if (!fs.existsSync(tendaDir)) fs.mkdirSync(tendaDir, { recursive: true });
    if (fs.existsSync(path.join(PUBLIC_DIR, 'tenda.html'))) {
      fs.copyFileSync(path.join(PUBLIC_DIR, 'tenda.html'), path.join(tendaDir, 'index.html'));
    }
    const esTendaDir = path.join(PUBLIC_DIR, 'es', 'tenda');
    if (!fs.existsSync(esTendaDir)) fs.mkdirSync(esTendaDir, { recursive: true });
    if (fs.existsSync(path.join(PUBLIC_DIR, 'es', 'tenda.html'))) {
      fs.copyFileSync(path.join(PUBLIC_DIR, 'es', 'tenda.html'), path.join(esTendaDir, 'index.html'));
    }

    // --- ACTUALIZAR SITEMAP.XML ---
    const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
    if (fs.existsSync(sitemapPath)) {
      let sitemapContent = fs.readFileSync(sitemapPath, 'utf-8');
      
      // Update News
      let dynamicXml = '\n';
      for (const article of news) {
        if (article.slug) {
          const date = article.updated_at || article.created_at || new Date().toISOString().split('T')[0];
          const valUrl = `https://www.comiares.es/noticies/${article.slug}/`;
          const castUrl = article.slug_es ? `https://www.comiares.es/es/noticies/${article.slug_es}/` : valUrl;
          
          // Valencian article entry
          dynamicXml += `    <url>
        <loc>${valUrl}</loc>
        <lastmod>${date}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.7</priority>
        <xhtml:link rel="alternate" hreflang="ca" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="ca-ES" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="es" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="es-ES" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="x-default" href="${valUrl}"/>
    </url>\n`;

          // Castellano article entry if it has a Spanish slug
          if (article.slug_es) {
            dynamicXml += `    <url>
        <loc>${castUrl}</loc>
        <lastmod>${date}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.7</priority>
        <xhtml:link rel="alternate" hreflang="ca" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="ca-ES" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="es" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="es-ES" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="x-default" href="${valUrl}"/>
    </url>\n`;
          }
        }
      }
      
      const startIndex = sitemapContent.indexOf('<!-- DYNAMIC NEWS START -->');
      const endIndex = sitemapContent.indexOf('<!-- DYNAMIC NEWS END -->');
      
      if (startIndex !== -1 && endIndex !== -1) {
        sitemapContent = sitemapContent.substring(0, startIndex + '<!-- DYNAMIC NEWS START -->'.length) +
                         dynamicXml + '    ' +
                         sitemapContent.substring(endIndex);
        console.log("  [OK] sitemap.xml preparado con las URLs dinámicas de noticias.");
      } else {
        console.warn("  [WARN] No se encontraron los marcadores <!-- DYNAMIC NEWS START --> y <!-- DYNAMIC NEWS END --> en sitemap.xml");
      }

      // Update Products
      let productsXml = '\n';
      for (const product of products) {
        if (product.slug) {
          const date = product.created_at ? product.created_at.split('T')[0] : new Date().toISOString().split('T')[0];
          const valUrl = `https://www.comiares.es/tenda/${product.slug}/`;
          const castUrl = `https://www.comiares.es/es/tenda/${product.slug}/`;
          
          // Valencian product entry
          productsXml += `    <url>
        <loc>${valUrl}</loc>
        <lastmod>${date}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
        <xhtml:link rel="alternate" hreflang="ca" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="ca-ES" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="es" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="es-ES" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="x-default" href="${valUrl}"/>
    </url>\n`;

          // Castellano product entry
          productsXml += `    <url>
        <loc>${castUrl}</loc>
        <lastmod>${date}</lastmod>
        <changefreq>weekly</changefreq>
        <priority>0.8</priority>
        <xhtml:link rel="alternate" hreflang="ca" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="ca-ES" href="${valUrl}"/>
        <xhtml:link rel="alternate" hreflang="es" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="es-ES" href="${castUrl}"/>
        <xhtml:link rel="alternate" hreflang="x-default" href="${valUrl}"/>
    </url>\n`;
        }
      }
      
      const startProdIdx = sitemapContent.indexOf('<!-- DYNAMIC PRODUCTS START -->');
      const endProdIdx = sitemapContent.indexOf('<!-- DYNAMIC PRODUCTS END -->');
      
      if (startProdIdx !== -1 && endProdIdx !== -1) {
        sitemapContent = sitemapContent.substring(0, startProdIdx + '<!-- DYNAMIC PRODUCTS START -->'.length) +
                         productsXml + '    ' +
                         sitemapContent.substring(endProdIdx);
        console.log("  [OK] sitemap.xml preparado con las URLs dinámicas de productos.");
      } else {
        console.warn("  [WARN] No se encontraron los marcadores <!-- DYNAMIC PRODUCTS START --> y <!-- DYNAMIC PRODUCTS END --> en sitemap.xml");
      }

      // Update Gallery
      let latestPhotoDate = '2026-06-15';
      if (photos.length > 0) {
        const dates = photos.map(p => p.created_at).filter(Boolean);
        if (dates.length > 0) {
          latestPhotoDate = dates[0].split('T')[0];
        }
      }

      let galleryXml = '\n';

      // Valencian gallery entry
      galleryXml += `    <url>
        <loc>https://www.comiares.es/galeria</loc>
        <lastmod>${latestPhotoDate}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
        <xhtml:link rel="alternate" hreflang="ca" href="https://www.comiares.es/galeria"/>
        <xhtml:link rel="alternate" hreflang="ca-ES" href="https://www.comiares.es/galeria"/>
        <xhtml:link rel="alternate" hreflang="es" href="https://www.comiares.es/es/galeria"/>
        <xhtml:link rel="alternate" hreflang="es-ES" href="https://www.comiares.es/es/galeria"/>
        <xhtml:link rel="alternate" hreflang="x-default" href="https://www.comiares.es/galeria"/>\n`;

      for (const photo of photos) {
        const imgUrl = getAbsoluteImageUrl(photo.image_url);
        if (imgUrl) {
          const title = photo.title || '';
          const caption = photo.category || '';
          galleryXml += `        <image:image>
            <image:loc>${escapeHtml(imgUrl)}</image:loc>\n`;
          if (title) {
            galleryXml += `            <image:title>${escapeHtml(title)}</image:title>\n`;
          }
          if (caption) {
            galleryXml += `            <image:caption>${escapeHtml(caption)}</image:caption>\n`;
          }
          galleryXml += `        </image:image>\n`;
        }
      }
      galleryXml += `    </url>\n`;

      // Castellano gallery entry
      galleryXml += `    <url>
        <loc>https://www.comiares.es/es/galeria</loc>
        <lastmod>${latestPhotoDate}</lastmod>
        <changefreq>monthly</changefreq>
        <priority>0.7</priority>
        <xhtml:link rel="alternate" hreflang="ca" href="https://www.comiares.es/galeria"/>
        <xhtml:link rel="alternate" hreflang="ca-ES" href="https://www.comiares.es/galeria"/>
        <xhtml:link rel="alternate" hreflang="es" href="https://www.comiares.es/es/galeria"/>
        <xhtml:link rel="alternate" hreflang="es-ES" href="https://www.comiares.es/es/galeria"/>
        <xhtml:link rel="alternate" hreflang="x-default" href="https://www.comiares.es/galeria"/>\n`;

      for (const photo of photos) {
        const imgUrl = getAbsoluteImageUrl(photo.image_url);
        if (imgUrl) {
          const titleEs = photo.title_es || photo.title || '';
          const captionEs = photo.category_es || photo.category || '';
          galleryXml += `        <image:image>
            <image:loc>${escapeHtml(imgUrl)}</image:loc>\n`;
          if (titleEs) {
            galleryXml += `            <image:title>${escapeHtml(titleEs)}</image:title>\n`;
          }
          if (captionEs) {
            galleryXml += `            <image:caption>${escapeHtml(captionEs)}</image:caption>\n`;
          }
          galleryXml += `        </image:image>\n`;
        }
      }
      galleryXml += `    </url>\n`;

      const startGal = sitemapContent.indexOf('<!-- DYNAMIC GALLERY START -->');
      const endGal = sitemapContent.indexOf('<!-- DYNAMIC GALLERY END -->');

      if (startGal !== -1 && endGal !== -1) {
        sitemapContent = sitemapContent.substring(0, startGal + '<!-- DYNAMIC GALLERY START -->'.length) +
                         galleryXml + '    ' +
                         sitemapContent.substring(endGal);
        console.log("  [OK] sitemap.xml actualizado con las URLs de la galeria e Imagenes.");
      } else {
        console.warn("  [WARN] No se encontraron los marcadores <!-- DYNAMIC GALLERY START --> y <!-- DYNAMIC GALLERY END --> en sitemap.xml");
      }

      fs.writeFileSync(sitemapPath, sitemapContent, 'utf-8');
    }

    // --- ACTUALIZAR DATOS ESTRUCTURADOS ESTÁTICOS DE PROGRAMACIÓN ---
    console.log("Generando datos estructurados de eventos estáticos para programacio.html...");
    const filteredEvents = events.filter(e => !e.id.startsWith('event-config-') && !e.id.startsWith('shop-config-') && !e.id.includes('config') && e.category !== 'config' && e.date !== '2099-12-31');
    
    const generateEventSchemas = (lang) => {
      const isEs = lang === 'es';
      return filteredEvents.map(event => {
        const title = isEs && event.title_es ? event.title_es : event.title;
        const desc = isEs && event.description_es ? event.description_es : event.description;
        const loc = isEs && event.location_es ? event.location_es : event.location;

        const rawTime = String(event.time || '').trim();
        const timeMatch = rawTime.match(/^(\d{1,2}):(\d{2})$/);
        let startHour = 12;
        let startMinute = '00';
        if (timeMatch) {
          startHour = parseInt(timeMatch[1], 10);
          startMinute = timeMatch[2];
        } else if (rawTime.toLowerCase().includes('vesprada') || rawTime.toLowerCase().includes('tarde')) {
          startHour = 17;
        } else if (rawTime.toLowerCase().includes('matí') || rawTime.toLowerCase().includes('mañana')) {
          startHour = 10;
        }
        const startHourStr = String(startHour).padStart(2, '0');
        const monthNum = parseInt(String(event.date || '').split('-')[1] || '1', 10);
        const tzOffset = (monthNum >= 4 && monthNum <= 10) ? '+02:00' : '+01:00';
        const startIso = `${event.date}T${startHourStr}:${startMinute}:00${tzOffset}`;
        
        let endHour = startHour + 2;
        let endDateStr = event.date;
        if (endHour >= 24) {
          endHour = endHour - 24;
          const dateObj = new Date(event.date + 'T12:00:00Z');
          dateObj.setUTCDate(dateObj.getUTCDate() + 1);
          endDateStr = dateObj.toISOString().split('T')[0];
        }
        const endHourStr = String(endHour).padStart(2, '0');
        const endIso = `${endDateStr}T${endHourStr}:${startMinute}:00${tzOffset}`;

        return {
          "@context": "https://schema.org",
          "@type": "Event",
          "name": title,
          "description": desc || title,
          "startDate": startIso,
          "endDate": endIso,
          "eventStatus": "https://schema.org/EventScheduled",
          "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
          "location": {
            "@type": "Place",
            "name": loc || "Ares del Maestrat",
            "address": {
              "@type": "PostalAddress",
              "streetAddress": loc || "Ares del Maestrat",
              "addressLocality": "Ares del Maestrat",
              "addressRegion": "Castellón",
              "addressCountry": "ES",
              "postalCode": "12165"
            }
          },
          "organizer": {
            "@type": "Organization",
            "name": isEs ? "Comisión de Fiestas de Ares del Maestrat" : "Comissió de Festes d'Ares del Maestrat",
            "url": "https://www.comiares.es/"
          }
        };
      });
    };

    // Actualizar programacio.html (Valenciano)
    const progPathVal = path.join(PUBLIC_DIR, 'programacio.html');
    if (fs.existsSync(progPathVal)) {
      let htmlContent = fs.readFileSync(progPathVal, 'utf-8');
      const startIdx = htmlContent.indexOf('<!-- DYNAMIC EVENTS SCHEMA START -->');
      const endIdx = htmlContent.indexOf('<!-- DYNAMIC EVENTS SCHEMA END -->');
      
      if (startIdx !== -1 && endIdx !== -1) {
        const schemas = generateEventSchemas('ca');
        const injectScript = `\n    <script type="application/ld+json">\n${JSON.stringify(schemas, null, 2)}\n    </script>\n    `;
        htmlContent = htmlContent.substring(0, startIdx + '<!-- DYNAMIC EVENTS SCHEMA START -->'.length) +
                      injectScript +
                      htmlContent.substring(endIdx);
        fs.writeFileSync(progPathVal, htmlContent, 'utf-8');
        console.log("  [OK] programacio.html actualizada con datos estructurados de eventos estáticos.");
      }
    }

    // Actualizar es/programacio.html (Castellano)
    const progPathCast = path.join(PUBLIC_DIR, 'es', 'programacio.html');
    if (fs.existsSync(progPathCast)) {
      let htmlContent = fs.readFileSync(progPathCast, 'utf-8');
      const startIdx = htmlContent.indexOf('<!-- DYNAMIC EVENTS SCHEMA START -->');
      const endIdx = htmlContent.indexOf('<!-- DYNAMIC EVENTS SCHEMA END -->');
      
      if (startIdx !== -1 && endIdx !== -1) {
        const schemas = generateEventSchemas('es');
        const injectScript = `\n    <script type="application/ld+json">\n${JSON.stringify(schemas, null, 2)}\n    </script>\n    `;
        htmlContent = htmlContent.substring(0, startIdx + '<!-- DYNAMIC EVENTS SCHEMA START -->'.length) +
                      injectScript +
                      htmlContent.substring(endIdx);
        fs.writeFileSync(progPathCast, htmlContent, 'utf-8');
        console.log("  [OK] es/programacio.html actualizada con datos estructurados de eventos estáticos.");
      }
    }
    // F1 - Inject Supabase credentials into js/db.js if available in environment
    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
      const dbJsPath = path.join(PUBLIC_DIR, 'js', 'db.js');
      if (fs.existsSync(dbJsPath)) {
        let dbJsContent = fs.readFileSync(dbJsPath, 'utf-8');
        let updated = false;
        
        if (dbJsContent.includes('%%SUPABASE_URL%%')) {
          dbJsContent = dbJsContent.replace('%%SUPABASE_URL%%', SUPABASE_URL);
          updated = true;
        }
        if (dbJsContent.includes('%%SUPABASE_ANON_KEY%%')) {
          dbJsContent = dbJsContent.replace('%%SUPABASE_ANON_KEY%%', SUPABASE_ANON_KEY);
          updated = true;
        }
        
        if (updated) {
          fs.writeFileSync(dbJsPath, dbJsContent, 'utf-8');
          console.log("  [OK] Credenciales de Supabase inyectadas en js/db.js.");
        }
      }
    }

    console.log("Generación completada exitosamente.");
  } catch (error) {
    console.error("Error crítico durante la generación de noticias:", error);
    process.exit(1);
  }
}

main();
