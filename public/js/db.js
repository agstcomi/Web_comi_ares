// js/db.js

// CONFIGURACIÓ DE SUPABASE
// Les credencials NO s'han d'escriure aquí directament.
// L'administrador les configura una vegada des del panell d'administració
// (apartat "Configuració") i es guarden de forma segura en localStorage.
// Per a l'entorn de CI/CD (GitHub Actions), es gestionen via GitHub Secrets.
const SUPABASE_URL = "https://wqelwzlnxhbhiedmxona.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndxZWx3emxueGhiaGllZG14b25hIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA5MzU5ODIsImV4cCI6MjA5NjUxMTk4Mn0.hQSwTGpSD0lBBoq-B0fzbeCRdrRIkTP4QSHYcVUzBTE";

// Mock Data representing real events/news of Comissió de Festes d'Ares
const MOCK_NEWS = [
    {
        id: "news-1781014774735",
        title: "Torna la Mostra de Productes de la Terra d'Ares del Maestrat: una cita amb l'artesania i els sabors del Maestrat",
        title_es: "Vuelve la Muestra de Productos de la Tierra de Ares del Maestrat: una cita con la artesanía y los sabores del Maestrat",
        subtitle: "Després d'anys d'absència, la Comissió de Festes ha anunciat oficialment la tornada d'un dels esdeveniments més estimats i arrelats del municipi: la VII Mostra de Productes de la Terra d'Ares del Maestrat.",
        subtitle_es: "Tras años de ausencia, la Comisión de Fiestas ha anunciado oficialmente el regreso de uno de los eventos más queridos y arraigados en el municipio: la VII Muestra de Productos de la Tierra de Ares del Maestrat.",
        content: "Després d'anys d'absència, la Comissió de Festes ha anunciat oficialment la tornada d'un dels esdeveniments més estimats i arrelats del municipi: la VII Mostra de Productes de la Terra d'Ares del Maestrat. La mostra comptarà amb parades de formatges, mel, carns i embotits, a mmés d'artesania tradicional i tallers en directe per a tota la família.",
        content_es: "Tras años de ausencia, la Comisión de Fiestas ha anunciado oficialmente el regreso de uno de los eventos más queridos y arraigados en el municipio: la VII Muestra de Productos de la Tierra de Ares del Maestrat. La muestra contará con puestos de quesos, miel, carnes y embutidos, además de artesanía tradicional y talleres en directo para toda la familia.",
        image_url: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&q=80&w=800",
        created_at: "2026-06-09",
        author: "Comissió de Festes",
        slug: "mostra-productes-de-la-terra-ares-del-maestrat",
        slug_es: "mostra-productes-de-la-terra-ares",
        additional_images: []
    },
    {
        id: "news-1780944142960",
        title: "On vore l'eclipsi solar 2026 a Castelló? Programació a Ares del Maestrat",
        title_es: "¿Dónde ver el eclipse solar de 2026 en Castellón? Programación en Ares del Maestrat",
        subtitle: "El pròxim 12 d'agost de 2026, el nostre poble serà un dels punts privilegiats del món per a observar l'eclipsi solar total. L'Ajuntament d'Ares i la Comissió de Festes hem unit esforços per a dissenyar una programació especial que permeta a veïns i visitants gaudir d'aquest fenomen d'una manera segura i inoblidable.",
        subtitle_es: "El 12 de agosto de 2026, nuestro pueblo será uno de los lugares privilegiados del mundo para observar el eclipse solar total. El Ayuntamiento de Ares y el Comité de Fiestas han unido fuerzas para diseñar un programa especial que permita a vecinos y visitantes disfrutar de este fenómeno de una manera segura e inolvidable.",
        content: "El pròxim 12 d'agost de 2026, el nostre poble serà un dels punts privilegiats del món per a observar l'eclipsi solar total. L'Ajuntament d'Ares i la Comissió de Festes hem unit esforços per a dissenyar una programació especial que permeta a veïns i visitants gaudir d'aquest fenomen d'una manera segura i inoblidable. Hi haurà xarrades d'astrònoms, punts d'observació amb telescopis homologats i ulleres de protecció gratuïtes per a tots els assistents.",
        content_es: "El 12 de agosto de 2026, nuestro pueblo será uno de los lugares privilegiados del mundo para observar el eclipse solar total. El Ayuntamiento de Ares y el Comité de Fiestas han unido fuerzas para diseñar un programa especial que permita a vecinos y visitantes disfrutar de este fenómeno de una manera segura e inolvidable. Habrá charlas de astrónomos, puntos de observación con telescopios homologados y gafas de protección gratuitas para todos los asistentes.",
        image_url: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&q=80&w=800",
        created_at: "2026-06-08",
        author: "Comissió de Festes",
        slug: "eclipsi-solar-2026-castello-ares-del-maestrat",
        slug_es: "donde-ver-eclipse-solar-castellon",
        additional_images: []
    },
    {
        id: "news-1780998724193",
        title: "Ares del Maestrat convoca el II Concurs de Relat Breu «Terme d’Ares» per a dinamitzar la cultura local",
        title_es: "Ares del Maestrat convoca el II Concurso de Cuentos \"Terme d 'Ares\" para dinamizar la cultura local",
        subtitle: "La Comissió de Festes llança la segona edició d'aquest certamen literari en valencià, on les històries participants hauran d'estar ambientades al municipi.",
        subtitle_es: "La Comisión de Fiestas pone en marcha la segunda edición de este certamen literario en valenciano, donde los cuentos participantes deben ambientarse en el municipio.",
        content: "La Comissió de Festes llança la segona edició d'aquest certamen literari en valencià, on les històries participants hauran d'estar ambientades al municipi. Les bases del concurs inclouen un primer premi en metàl·lic i la publicació de les obres seleccionades. Consulta tota la informació en el web de l'Ajuntament.",
        content_es: "La Comisión de Fiestas pone en marcha la segunda edición de este certamen literario en valenciano, donde los cuentos participantes deben ambientarse en el municipio. Las bases del concurso incluyen un primer premio en metálico y la publicación de las obras seleccionadas. Consulta toda la información en la web del Ayuntamiento.",
        image_url: "https://wqelwzlnxhbhiedmxona.supabase.co/functions/v1/share?image-for-slug=concurs-relat-breu-terme-dares",
        created_at: "2026-06-02",
        author: "Comissió de Festes",
        slug: "concurs-relat-breu-terme-dares",
        slug_es: "concurso-relatos-breves-terme-dares",
        additional_images: []
    },
    {
        id: "news-1780997853233",
        title: "Ares del Maestrat busca el millor disseny per a les seues Festes de 2026 amb l’eclipsi com a protagonista",
        title_es: "Ares del Maestrat busca el mejor diseño para sus Fiestas de 2026 con el eclipse como protagonista",
        subtitle: "La Comissió de Festes convoca la 4a edició d’aquest concurs obert a professionals i aficionats.",
        subtitle_es: "La Comisión de Fiestas convoca la 4ª edición de este certamen abierto a profesionales y aficionados.",
        content: "La Comissió de Festes convoca la 4a edició d’aquest concurs obert a professionals i aficionats. Els participants podran enviar els seus dissenys inspirats en el proper eclipsi solar i en la riquesa cultural d'Ares del Maestrat. El cartell guanyador serà la imatge oficial de la programació d'actes.",
        content_es: "La Comisión de Fiestas convoca la 4ª edición de este certamen abierto a profesionales y aficionados. Los participantes podrán enviar sus diseños inspirados en el próximo eclipse solar y en la riqueza cultural de Ares del Maestrat. El cartel ganador será la imagen oficial de la programación de actos.",
        image_url: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&q=80&w=800",
        created_at: "2026-06-01",
        author: "Comissió de Festes",
        slug: "concurs-disseny-festes-ares-2026",
        slug_es: "concurso-diseno-fiestas-ares-2026",
        additional_images: []
    },
    {
        id: "news-1781010770325",
        title: "Què vore a Ares del Maestrat: un viatge al cor de l'Alt Maestrat",
        title_es: "Qué ver en Ares del Maestrat: un viaje al corazón del Alt Maestrat",
        subtitle: "Si estàs buscant una escapada que combine història, paisatges impressionants i un patrimoni cultural únic, Ares del Maestrat és la teua destinació ideal. Situat a la província de Castelló, este poble s'alça majestuós sobre un turó de roca a més de 1.100 metres d'altitud, oferint una de les estampes meés boniques de l'interior del País Valencià..",
        subtitle_es: "Si buscas una escapada que combine historia, paisajes impresionantes y un patrimonio cultural único, Ares del Maestrat es tu destino ideal. Situado en la provincia de Castellón, este pueblo se alza majestuoso sobre una colina rocosa a más de 1.100 metros sobre el nivel del mar, ofreciendo una de las vistas más bellas del interior del País Valenciano.",
        content: "Passejar pel centre històric d'Ares del Maestrat és com fer un viatge en el temps. Els seus carrers empedrats i escarpats conserven l'essència de l'època medieval i et conviden a descobrir racons amb encant.",
        content_es: "Pasear por el centro histórico de Ares del Maestrat es como hacer un viaje en el tiempo. Sus calles empedradas y escarpadas conservan la esencia de la época medieval y te invitan a descubrir rincones con encanto.",
        image_url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&q=80&w=800",
        created_at: "2026-05-22",
        author: "Comissió de Festes",
        slug: "que-vore-a-ares-del-maestrat",
        slug_es: "que-ver-en-ares-del-maestrat",
        additional_images: []
    }
];

const MOCK_EVENTS = [
    {
        id: "event-1",
        title: "Chupinazo d'Inici de Festes i Cercavila",
        description: "Inici oficial de les festes de la joventut amb el tradicional chupinazo des del balcó de l'Ajuntament, seguit de cercavila pels carrers del poble acompanyats per la xaranga local.",
        date: "2026-08-14",
        time: "12:00",
        location: "Plaça Major d'Ares",
        category: "populars"
    },
    {
        id: "event-2",
        title: "Dinar Popular i Campionat de Truc",
        description: "Paella gegant per a tots els veïns i visitants en el poliesportiu municipal. En acabar el dinar, es realitzarà el sorteig i començarà el tradicional campionat de truc amb premis per als finalistes.",
        date: "2026-08-14",
        time: "14:00",
        location: "Poliesportiu Municipal",
        category: "menjars"
    },
    {
        id: "event-3",
        title: "Actuació de la Gran Orquestra 'Centauro'",
        description: "Gran vetlada musical a càrrec d'una de les millors orquestres de la Comunitat. En la mitja part hi haurà servei de barra i bingo organitzat per la comissió de festes.",
        date: "2026-08-14",
        time: "23:59",
        location: "Plaça de Bous",
        category: "musica"
    },
    {
        id: "event-4",
        title: "Parc Infantil i Jocs Tradicionals",
        description: "Matí ple de diversió per als més menuts amb inflables, tallers i jocs d'aigua a la plaça del poble.",
        date: "2026-08-15",
        time: "10:30",
        location: "Plaça de l'Església",
        category: "populars"
    },
    {
        id: "event-5",
        title: "Missa en honor a la Mare de Déu de l'Assumpció",
        description: "Solemnitat religiosa a l'Església Parroquial d'Ares amb la participació del cor local, seguida de processó de veneració pels carrers de costum.",
        date: "2026-08-15",
        time: "12:00",
        location: "Església Parroquial d'Ares",
        category: "cultura"
    },
    {
        id: "event-6",
        title: "Vesprada de Bous de la Ramaderia 'Armando Beltrán'",
        description: "Tradicional exhibició taurina amb vaquetes i bou de capllaç de la prestigiosa ramaderia local. Es prega màxima precaució i respecte als animals.",
        date: "2026-08-15",
        time: "17:30",
        location: "Carrers de la Vila",
        category: "populars"
    }
];

const MOCK_PHOTOS = [
    {
        id: "photo-1",
        title: "Parelles ballant el Ball Pla",
        image_url: "img/ballpla1.jpg",
        category: "Ball pla",
        created_at: "2026-06-04"
    },
    {
        id: "photo-2",
        title: "Jove ballador en atenció",
        image_url: "img/ballpla2.jpg",
        category: "Ball pla",
        created_at: "2026-06-04"
    },
    {
        id: "photo-3",
        title: "Roba i mantó tradicional",
        image_url: "img/ballpla3.jpg",
        category: "Ball pla",
        created_at: "2026-06-04"
    },
    {
        id: "photo-4",
        title: "Vista de la plaça durant el Ball Pla",
        image_url: "img/ballpla4.jpg",
        category: "Ball pla",
        created_at: "2026-06-04"
    },
    {
        id: "photo-5",
        title: "Detall del mantó de seda brodat",
        image_url: "img/ballpla5.jpg",
        category: "Ball pla",
        created_at: "2026-06-04"
    }
];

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
        images: [
            "/img/dinar-abrasam-1.webp"
        ],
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
        images: [
            "/img/camiseta-1.webp",
            "/img/camiseta-2.webp",
            "/img/camiseta-3.webp",
            "/img/camiseta-4.webp"
        ],
        sizes: ["S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL", "6XL", "7XL"],
        created_at: "2026-08-14T11:33:16.401184+00:00"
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
        images: [
            "/img/tote-bag-1.jpg"
        ],
        sizes: ["Talla Única"],
        created_at: "2026-09-04T10:00:00.000000+00:00"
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
        images: [
            "/img/samarreta-mirador-1.jpg"
        ],
        sizes: ["XS", "S", "M", "L", "XL", "2XL", "3XL", "4XL", "5XL"],
        created_at: "2026-09-04T12:57:00.000000+00:00"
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
        images: [
            "/img/rinyonera-mirador-1.jpg"
        ],
        sizes: ["Talla Única"],
        created_at: "2026-09-04T13:04:00.000000+00:00"
    }
];

class AppDatabase {
    constructor() {
        this.supabase = null;
        this.config = null;
        this.dbName = 'AresLocalDB';
        this.dbVersion = 3;
        this.idb = null;
        this.dbPromise = this.initIDB();
        this.init();
    }

    initIDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);
            request.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('news')) {
                    db.createObjectStore('news', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('events')) {
                    db.createObjectStore('events', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('photos')) {
                    db.createObjectStore('photos', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('reservations')) {
                    db.createObjectStore('reservations', { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains('products')) {
                    db.createObjectStore('products', { keyPath: 'id' });
                }
            };
            request.onsuccess = async (e) => {
                this.idb = e.target.result;
                await this.migrateFromLocalStorage();
                resolve();
            };
            request.onerror = (e) => {
                console.error("IndexedDB initialization error:", e.target.error);
                resolve(); // resolve anyway so promise doesn't hang
            };
        });
    }

    async migrateFromLocalStorage() {
        const migratedKey = 'ares_indexeddb_migrated_v3';
        if (localStorage.getItem(migratedKey)) return;

        console.log("Migrating database storage from localStorage to IndexedDB...");
        try {
            const localNews = (JSON.parse(localStorage.getItem('ares_news') || '[]'))
                .filter(item => item && !['news-1', 'news-2', 'news-3'].includes(item.id));
            const newsToMigrate = localNews.length > 0 ? localNews : (typeof MOCK_NEWS !== 'undefined' ? MOCK_NEWS : []);

            const localEvents = (JSON.parse(localStorage.getItem('ares_events') || '[]'))
                .filter(item => item && !['event-1', 'event-2', 'event-3', 'event-4', 'event-5', 'event-6'].includes(item.id));
            const eventsToMigrate = localEvents.length > 0 ? localEvents : MOCK_EVENTS;

            const localPhotos = (JSON.parse(localStorage.getItem('ares_photos') || '[]'))
                .filter(item => item && !['photo-1', 'photo-2', 'photo-3', 'photo-4', 'photo-5'].includes(item.id));
            const photosToMigrate = localPhotos.length > 0 ? localPhotos : MOCK_PHOTOS;

            // Clear IndexedDB stores to prevent old mock data duplicates
            await new Promise((resolve) => {
                const tx = this.idb.transaction(['news', 'events', 'photos'], 'readwrite');
                tx.objectStore('news').clear();
                tx.objectStore('events').clear();
                tx.objectStore('photos').clear();
                tx.oncomplete = () => resolve();
            });

            // Save to IndexedDB
            for (const item of newsToMigrate) {
                await this.putIDB('news', item);
            }
            for (const item of eventsToMigrate) {
                await this.putIDB('events', item);
            }
            for (const item of photosToMigrate) {
                await this.putIDB('photos', item);
            }

            localStorage.setItem(migratedKey, 'true');
            console.log("Database migration successful!");
        } catch (err) {
            console.error("Database migration failed:", err);
        }
    }

    getIDB(storeName, id) {
        return new Promise((resolve, reject) => {
            if (!this.idb) return resolve(null);
            const tx = this.idb.transaction(storeName, 'readonly');
            const store = tx.objectStore(storeName);
            const req = store.get(id);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }

    getAllIDB(storeName) {
        return new Promise((resolve) => {
            if (!this.idb) return resolve([]);
            if (!this.idb.objectStoreNames || !this.idb.objectStoreNames.contains(storeName)) {
                return resolve([]);
            }
            try {
                const tx = this.idb.transaction(storeName, 'readonly');
                const store = tx.objectStore(storeName);
                const req = store.getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = () => resolve([]);
            } catch (err) {
                console.warn(`Could not read store ${storeName}:`, err);
                resolve([]);
            }
        });
    }

    putIDB(storeName, item) {
        return new Promise((resolve) => {
            if (!this.idb) return resolve(item);
            if (!this.idb.objectStoreNames || !this.idb.objectStoreNames.contains(storeName)) {
                return resolve(item);
            }
            try {
                const tx = this.idb.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                const req = store.put(item);
                req.onsuccess = () => resolve(item);
                req.onerror = () => resolve(item);
            } catch (err) {
                console.warn(`Could not put to store ${storeName}:`, err);
                resolve(item);
            }
        });
    }

    deleteIDB(storeName, id) {
        return new Promise((resolve) => {
            if (!this.idb) return resolve(true);
            if (!this.idb.objectStoreNames || !this.idb.objectStoreNames.contains(storeName)) {
                return resolve(true);
            }
            try {
                const tx = this.idb.transaction(storeName, 'readwrite');
                const store = tx.objectStore(storeName);
                const req = store.delete(id);
                req.onsuccess = () => resolve(true);
                req.onerror = () => resolve(true);
            } catch (err) {
                console.warn(`Could not delete from store ${storeName}:`, err);
                resolve(true);
            }
        });
    }

    init() {
        // Netejar possibles restes antigues de configuracions manuals o sessions locals
        try {
            localStorage.removeItem('supabase_config');
            localStorage.removeItem('ares_mock_session');
            localStorage.removeItem('ares_local_session');
        } catch (e) {}

        // Inicialitzar directament amb la configuració oficial del projecte
        if (typeof SUPABASE_URL !== 'undefined' && 
            typeof SUPABASE_ANON_KEY !== 'undefined' && 
            SUPABASE_URL && 
            SUPABASE_ANON_KEY && 
            !SUPABASE_URL.startsWith('%%') && 
            !SUPABASE_ANON_KEY.startsWith('%%')) {
            try {
                if (window.supabase) {
                    this.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
                    this.config = { url: SUPABASE_URL, key: SUPABASE_ANON_KEY };
                }
            } catch (e) {
                console.error("Error initializing Supabase client:", e);
            }
        }
    }

    isSupabaseConfigured() {
        if (!this.supabase && typeof window !== 'undefined' && window.supabase) {
            this.init();
        }
        return this.supabase !== null;
    }

    // Set configuration dynamically (from the gestio dashboard)
    setConfig(url, key) {
        if (url && key) {
            let normalizedUrl = url.trim();
            const dashboardRegex = /supabase\.com\/dashboard\/project\/([a-z0-9]+)/i;
            const match = normalizedUrl.match(dashboardRegex);
            if (match && match[1]) {
                normalizedUrl = `https://${match[1]}.supabase.co`;
            } else if (/^[a-z0-9]{20}$/i.test(normalizedUrl)) {
                normalizedUrl = `https://${normalizedUrl}.supabase.co`;
            } else if (!/^https?:\/\//i.test(normalizedUrl)) {
                normalizedUrl = `https://${normalizedUrl}`;
            }
            normalizedUrl = normalizedUrl.replace(/\/+$/, "");

            const config = { url: normalizedUrl, key: key.trim() };
            localStorage.setItem('supabase_config', JSON.stringify(config));
            this.init();
            return true;
        } else {
            localStorage.removeItem('supabase_config');
            this.supabase = null;
            this.config = null;
            return false;
        }
    }

    // Get DB Status
    getStatus() {
        return this.isSupabaseConfigured() ? 'supabase' : 'local';
    }

    // News Actions
    getStaticFallbackNews() {
        return [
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
                content: `<p>Ares del Maestrat ja escalfa les brases per a celebrar una nova edició de l'<strong>Abrasa'm, les Jornades Gastronòmiques a la Brasa</strong>, que tindran lloc el <strong>dissabte 5 de desembre de 2026</strong>. Una cita imprescindible del pont de desembre a l'Alt Maestrat organitzada per la <strong>Comissió de Festes d'Ares del Maestrat</strong>, amb una jornada completa que combina gastronomia tradicional a la brasa, música, activitats infantils i festa fins a la matinada.</p><h2>Programació completa de l'Abrasa'm 2026 (5 de desembre)</h2><p>La jornada començarà al matí a la plaça del poble i s'allargarà durant tot el dia i la nit amb propostes per a tots els públics:</p><ul><li><strong>11:30 h — Vermutada a la Plaça:</strong> Inici de la jornada festiva amb ambient de poble i vermut per a obrir gana mentre s'encenen les brases.</li><li><strong>14:00 h — Dinar de les Jornades Gastronòmiques a la brasa «Abrasa'm»:</strong> El plat fort del dia, amb carn i opcions a la brasa cuinades a foc lent.</li><li><strong>En acabar el dinar — Tardeo a la Plaça:</strong> Música i bon ambient a la plaça per a allargar la sobretaula.</li><li><strong>16:00 h — Taller infantil al Telecentre · LA LLUM:</strong> Activitat pensada per als més menuts, organitzada per l'Ajuntament d'Ares del Maestrat.</li><li><strong>21:30 h — Sopar de pa i porta al local multiús:</strong> Punt de trobada nocturn per a sopar en germanor.</li><li><strong>23:30 h — Discocomi al local multiús:</strong> Festa i música per a tancar la jornada de l'Abrasa'm.</li></ul><h2>Menús i preu del dinar a la brasa «Abrasa'm»</h2><p>El preu del dinar és de <strong>15 €</strong> i inclou tres opcions de menú a triar (amb alternativa vegetariana):</p><ul><li><strong>Menú A:</strong> 1 llonganissa, 1 xoriç i 2 panxeta.</li><li><strong>Menú B:</strong> 1/4 de conill i 2 panxeta.</li><li><strong>Menú C (vegetarià):</strong> Filet melena de lleó.</li></ul><h3>Acompanyament, begudes i postre inclosos</h3><ul><li><strong>Acompanyament:</strong> 1/2 creïlla i 1 carxofa a la brasa.</li><li><strong>S'inclou:</strong> allioli, pa, vi en llimonà, aigua i <strong>cremaet</strong>.</li><li><strong>Postre:</strong> mandarines.</li></ul><p><strong>Important:</strong> Per a assistir al dinar caldrà <strong>portar de casa plats, coberts i gots</strong>.</p><h2>Com i fins quan reservar plaça per al dinar?</h2><p>Les reserves per al dinar de l'Abrasa'm estan obertes <strong>fins al 2 de desembre de 2026</strong> (data límit d'inscripció). Pots apuntar-te de dues maneres:</p><ol><li><strong>En línia a través de la web oficial:</strong> Reservar directament a la tenda de la Comissió a <a href="https://www.comiares.es/tenda/dinar-abrasam/" title="Reservar dinar Abrasa'm 2026 a Ares del Maestrat">www.comiares.es/tenda/dinar-abrasam/</a>.</li><li><strong>Presencialment al poble:</strong> Apuntant-te als llistats disponibles a <strong>l'Hotel</strong> i a <strong>la Tenda</strong> d'Ares del Maestrat.</li></ol><p>El pagament dels <strong>15 €</strong> es realitzarà de manera presencial <strong>el mateix dissabte 5 de desembre pel matí</strong>, mentre s'estiguen preparant les brases a la plaça.</p><h2>Informació pràctica per a visitar Ares del Maestrat</h2><ul><li><strong>Data:</strong> Dissabte 5 de desembre de 2026.</li><li><strong>Lloc:</strong> Plaça, Telecentre i local multiús d'Ares del Maestrat (Castelló).</li><li><strong>Preu del dinar:</strong> 15 € (pagament presencial el mateix dia al matí).</li><li><strong>Data límit de reserva:</strong> 2 de desembre de 2026.</li><li><strong>Més actes:</strong> Consulta tota l'agenda del poble a la <a href="https://www.comiares.es/programacio" title="Programació de Festes d'Ares del Maestrat">programació oficial</a>.</li></ul><p>No et quedes sense plaça i vine a gaudir de la brasa, el bon ambient i la gastronomia d'Ares del Maestrat!</p>`,
                content_es: `<p>Ares del Maestrat ya prepara las brasas para celebrar una nueva edición de <strong>Abrasa'm, las Jornadas Gastronómicas a la Brasa</strong>, que tendrán lugar el <strong>sábado 5 de diciembre de 2026</strong>. Una cita imprescindible del puente de diciembre en el Alt Maestrat (Castellón), organizada por la <strong>Comisión de Fiestas de Ares del Maestrat</strong>, con un día completo de gastronomía tradicional a la brasa, música, actividades infantiles y fiesta nocturna.</p><h2>Programación completa del Abrasa'm 2026 (5 de diciembre)</h2><p>Las actividades arrancarán por la mañana en la plaza del pueblo y continuarán durante toda la jornada:</p><ul><li><strong>11:30 h — Vermutada en la Plaza:</strong> Inicio de la jornada con buen ambiente y vermut para abrir apetito mientras se preparan las brasas.</li><li><strong>14:00 h — Comida de las Jornadas Gastronómicas a la brasa «Abrasa'm»:</strong> El acto central del día, con menús a la brasa recién hechos.</li><li><strong>Al finalizar la comida — Tardeo en la Plaza:</strong> Música y sobremesa festiva al aire libre.</li><li><strong>16:00 h — Taller infantil en el Telecentro · LA LLUM:</strong> Actividad dirigida a los más pequeños, organizada por el Ayuntamiento de Ares del Maestrat.</li><li><strong>21:30 h — Cena de sobaquillo (pa i porta) en el local multiusos:</strong> Encuentro nocturno para cenar en grupo.</li><li><strong>23:30 h — Discocomi en el local multiusos:</strong> Música y fiesta para despedir el día por todo lo alto.</li></ul><h2>Menús y precio de la comida a la brasa «Abrasa'm»</h2><p>El precio de la comida es de <strong>15 €</strong> e incluye tres opciones de menú a elegir (con opción vegetariana):</p><ul><li><strong>Menú A:</strong> 1 longaniza, 1 chorizo y 2 panceta.</li><li><strong>Menú B:</strong> 1/4 de conejo y 2 panceta.</li><li><strong>Menú C (vegetariano):</strong> Filete melena de león.</li></ul><h3>Acompañamiento, bebidas y postre incluidos</h3><ul><li><strong>Acompañamiento:</strong> 1/2 patata y 1 alcachofa a la brasa.</li><li><strong>Se incluye:</strong> alioli, pan, vino con limonada/gaseosa, agua y <strong>cremaet</strong>.</li><li><strong>Postre:</strong> mandarinas.</li></ul><p><strong>Importante:</strong> Cada asistente deberá <strong>llevar de casa platos, cubiertos y vasos</strong>.</p><h2>Cómo y hasta cuándo reservar plaza para la comida</h2><p>El plazo de inscripción para la comida del Abrasa'm permanece abierto <strong>hasta el 2 de diciembre de 2026</strong>. Puedes reservar tu plaza de dos formas:</p><ol><li><strong>Online en la web oficial:</strong> Reservando directamente en la tienda de la Comisión en <a href="https://www.comiares.es/es/tenda/dinar-abrasam/" title="Reservar comida Abrasa'm 2026 en Ares del Maestrat">www.comiares.es/es/tenda/dinar-abrasam/</a>.</li><li><strong>Presencialmente en Ares del Maestrat:</strong> Apuntándote en las listas habilitadas en <strong>el Hotel</strong> y en <strong>la Tienda</strong>.</li></ol><p>El pago de los <strong>15 €</strong> se efectuará <strong>el mismo sábado 5 de diciembre por la mañana</strong>, de forma presencial mientras se estén preparando las brasas en la plaza.</p><h2>Información práctica para visitar Ares del Maestrat</h2><ul><li><strong>Fecha:</strong> Sábado 5 de diciembre de 2026.</li><li><strong>Lugar:</strong> Plaza, Telecentro y local multiusos de Ares del Maestrat (Castellón).</li><li><strong>Precio de la comida:</strong> 15 € (pago presencial la mañana del evento).</li><li><strong>Fecha límite de reserva:</strong> 2 de diciembre de 2026.</li><li><strong>Más actividades:</strong> Consulta toda la agenda en la <a href="https://www.comiares.es/es/programacio" title="Programación de Fiestas de Ares del Maestrat">programación oficial</a>.</li></ul><p>¡No te quedes sin tu plaza y ven a disfrutar de la brasa, el ambiente y la gastronomía de Ares del Maestrat!</p>`
            }
        ];
    }

    async getDeletedStaticNewsIds(forceRemote = false) {
        const LOCAL_KEY = 'ares_deleted_static_news';
        if (forceRemote && this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('long_description')
                    .eq('id', 'event-config-deleted-news')
                    .maybeSingle();
                if (!error && data && data.long_description) {
                    const parsed = JSON.parse(data.long_description);
                    if (Array.isArray(parsed)) {
                        localStorage.setItem(LOCAL_KEY, JSON.stringify(parsed));
                        return parsed;
                    }
                }
            } catch (e) {}
        }
        try {
            const raw = localStorage.getItem(LOCAL_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    async markStaticNewsDeleted(id) {
        const LOCAL_KEY = 'ares_deleted_static_news';
        const current = await this.getDeletedStaticNewsIds(true);
        if (!current.includes(id)) {
            current.push(id);
        }
        localStorage.setItem(LOCAL_KEY, JSON.stringify(current));
        if (this.isSupabaseConfigured()) {
            const configItem = {
                id: 'event-config-deleted-news',
                title: 'Deleted Static News Config',
                title_es: 'Deleted Static News Config',
                description: 'System Config - Do not delete',
                description_es: 'System Config - Do not delete',
                long_description: JSON.stringify(current),
                long_description_es: JSON.stringify(current),
                date: '2099-12-31',
                time: '00:00',
                location: 'System Config',
                location_es: 'System Config',
                category: 'config',
                image_url: ''
            };
            try {
                await this.supabase.from('events').upsert([configItem]);
            } catch (e) {
                console.warn("Could not persist deleted static news config:", e);
            }
        }
    }

    async getNews() {
        const isAdmin = window.location.pathname.includes('/admin/');
        let allNews = [];
        let loadedFromSupabase = false;

        if (this.isSupabaseConfigured() && isAdmin) {
            try {
                const { data, error } = await this.supabase
                    .from('news')
                    .select('*')
                    .order('created_at', { ascending: false });
                if (error) throw error;
                allNews = data || [];
                loadedFromSupabase = true;
            } catch (err) {
                console.error("Error loading news from Supabase:", err);
                allNews = await this.getLocalNews();
            }
        } else {
            // Public or Local Mode - fetch static JSON file first
            try {
                const cacheBuster = Math.floor(Date.now() / 60000); // 1 min cache for scheduling precision
                const dataUrl = `/data/news.json?v=${cacheBuster}`;
                const res = await fetch(dataUrl);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                allNews = await res.json();
            } catch (err) {
                console.warn("Error loading static news, falling back:", err);
                if (this.isSupabaseConfigured()) {
                    try {
                        const { data, error } = await this.supabase
                            .from('news')
                            .select('*')
                            .order('created_at', { ascending: false });
                        if (error) throw error;
                        allNews = data || [];
                        loadedFromSupabase = true;
                    } catch (e) {
                        allNews = await this.getLocalNews();
                    }
                } else {
                    allNews = await this.getLocalNews();
                }
            }
        }

        // Assegurar notícies estàtiques integrades (tant en públic com en /admin/) si no estan eliminades
        if (!Array.isArray(allNews)) allNews = [];
        const deletedStaticIds = await this.getDeletedStaticNewsIds(isAdmin);
        const staticFallbackNews = this.getStaticFallbackNews();
        const missingInSupabase = [];

        staticFallbackNews.forEach(st => {
            if (deletedStaticIds.includes(st.id)) return;
            const exists = allNews.some(n =>
                n.id === st.id ||
                (n.slug && n.slug === st.slug) ||
                (n.slug_es && st.slug_es && n.slug_es === st.slug_es)
            );
            if (!exists) {
                allNews.push({ ...st });
                missingInSupabase.push({ ...st });
            }
        });

        allNews.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

        // Si estem al panell d'admin amb sessió activa, sincronitzar a Supabase qualsevol notícia estàtica pendent
        if (isAdmin && loadedFromSupabase && missingInSupabase.length > 0 && this.isSupabaseConfigured()) {
            this.supabase.auth.getSession().then(async ({ data: sessionData }) => {
                if (!sessionData || !sessionData.session) return;
                for (const item of missingInSupabase) {
                    try {
                        const { error } = await this.supabase
                            .from('news')
                            .upsert([item], { onConflict: 'id' });
                        if (error) {
                            console.warn("Could not auto-seed static news to Supabase:", error.message);
                        } else {
                            console.log("Static news synced to Supabase:", item.id);
                        }
                    } catch (e) {
                        console.warn("Auto-seed static news error:", e);
                    }
                }
            }).catch(() => {});
        }

        if (isAdmin) {
            return allNews;
        }

        const now = new Date();
        return allNews.filter(item => {
            if (item.status === 'draft') return false;
            const pubDateStr = item.published_at || item.created_at;
            if (pubDateStr) {
                const pubDate = new Date(pubDateStr);
                if (!isNaN(pubDate.getTime()) && pubDate > now) {
                    return false; // Future publication date/time -> hidden on front-end until exact moment
                }
            }
            return true;
        });
    }

    async getLocalNews() {
        await this.dbPromise;
        const news = await this.getAllIDB('news');
        return news.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    async addNews(item) {
        const newItem = {
            id: 'news-' + Date.now(),
            created_at: item.created_at || item.published_at || new Date().toISOString(),
            author: item.author || "Comissió de Festes",
            additional_images: item.additional_images || [],
            ...item
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('news')
                    .insert([newItem])
                    .select();
                if (error) {
                    if (error.message && error.message.includes('published_at')) {
                        const { published_at, ...cleanItem } = newItem;
                        const { data: data2, error: error2 } = await this.supabase
                            .from('news')
                            .insert([cleanItem])
                            .select();
                        if (error2) throw error2;
                        return data2[0];
                    }
                    throw error;
                }
                return data[0];
            } catch (err) {
                console.error("Error adding news to Supabase:", err);
                return await this.addLocalNews(newItem);
            }
        } else {
            return await this.addLocalNews(newItem);
        }
    }

    async addLocalNews(item) {
        await this.dbPromise;
        await this.putIDB('news', item);
        return item;
    }

    async editNews(id, item) {
        const updatedItem = {
            id: id,
            updated_at: new Date().toISOString().split('T')[0],
            ...item
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('news')
                    .upsert([updatedItem], { onConflict: 'id' })
                    .select();
                if (error) {
                    if (error.message && error.message.includes('published_at')) {
                        const { published_at, ...cleanItem } = updatedItem;
                        const { data: data2, error: error2 } = await this.supabase
                            .from('news')
                            .upsert([cleanItem], { onConflict: 'id' })
                            .select();
                        if (error2) throw error2;
                        return data2[0];
                    }
                    throw error;
                }
                return data[0];
            } catch (err) {
                console.error("Error editing news on Supabase:", err);
                return await this.editLocalNews(id, updatedItem);
            }
        } else {
            return await this.editLocalNews(id, updatedItem);
        }
    }

    async editLocalNews(id, item) {
        await this.dbPromise;
        const original = await this.getIDB('news', id);
        const updated = {
            ...(original || {}),
            ...item,
            id: id,
            created_at: item.created_at || (original ? original.created_at : new Date().toISOString().split('T')[0])
        };
        await this.putIDB('news', updated);
        return updated;
    }

    async deleteNews(id) {
        const isStaticNews = this.getStaticFallbackNews().some(st => st.id === id);
        if (isStaticNews) {
            await this.markStaticNewsDeleted(id);
        }
        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('news')
                    .delete()
                    .eq('id', id);
                if (error) throw error;
                return true;
            } catch (err) {
                console.error("Error deleting news from Supabase:", err);
                return await this.deleteLocalNews(id);
            }
        } else {
            return await this.deleteLocalNews(id);
        }
    }

    async deleteLocalNews(id) {
        await this.dbPromise;
        await this.deleteIDB('news', id);
        return true;
    }

    // Category Colors Actions
    getCategoryColors() {
        const defaultColors = {
            musica: { bg: '#000000', text: '#ffffff' },
            cultura: { bg: '#27272a', text: '#ffffff' },
            menjars: { bg: '#71717a', text: '#ffffff' },
            populars: { bg: '#e4e4e7', text: '#18181b' }
        };
        const stored = localStorage.getItem('ares_category_colors');
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                console.error("Error parsing category colors:", e);
            }
        }
        return defaultColors;
    }

    async saveCategoryColors(colors) {
        localStorage.setItem('ares_category_colors', JSON.stringify(colors));
        
        const configItem = {
            id: 'event-config-category-colors',
            title: 'Category Colors Config',
            title_es: 'Category Colors Config',
            description: 'System Configuration - Do not delete',
            description_es: 'Configuración del Sistema - No borrar',
            long_description: JSON.stringify(colors),
            long_description_es: JSON.stringify(colors),
            date: '2099-12-31',
            time: '00:00',
            location: 'System Config',
            location_es: 'System Config',
            category: 'populars',
            image_url: ''
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('events')
                    .upsert([configItem]);
                if (error) throw error;
            } catch (err) {
                console.error("Error saving category colors to Supabase:", err);
                await this.putIDB('events', configItem);
                throw err;
            }
        } else {
            await this.putIDB('events', configItem);
        }
        return true;
    }

    async addCategory(name) {
        const colors = this.getCategoryColors();
        const key = name.toLowerCase().trim().replace(/[^a-z0-9]/g, '');
        if (!key) return null;
        if (colors[key]) return null;
        
        colors[key] = { bg: '#e4e4e7', text: '#18181b' };
        await this.saveCategoryColors(colors);
        return key;
    }

    async deleteCategory(key) {
        const colors = this.getCategoryColors();
        if (colors[key]) {
            delete colors[key];
            await this.saveCategoryColors(colors);
            return true;
        }
        return false;
    }

    // FAQs Management Actions
    async getFAQs() {
        const defaultFAQs = [
            {
                id: "faq-1",
                question: "Quan se celebren les Festes d'Ares del Maestrat 2026?",
                question_es: "¿Cuándo se celebran las Fiestas de Ares del Maestrat 2026?",
                answer: "Les Festes Patronals d'Ares del Maestrat en honor a Sant Bartomeu i Santa Elena són les festes més importants del municipi. Se celebren tots els anys a l'agost i culminen el dia 25 amb el tradicional Ball Pla d'Ares. Enguany 2026, les Festes Patronals tindran lloc del 16 al 25 d'agost, oferint activitats per a tots els públics al Maestrat.",
                answer_es: "Las Fiestas Patronales de Ares del Maestrat en honor a San Bartolomé y Santa Elena son las celebraciones más importantes del municipio. Se celebran todos los años en agosto y culminan el día 25 con el tradicional Ball Pla de Ares. Este año 2026, las Fiestas Patronales tendrán lugar del 16 al 25 de agosto, ofreciendo actividades para todos los públicos en el Maestrat."
            },
            {
                id: "faq-2",
                question: "Qui organitza les festes patronals d'Ares del Maestrat?",
                question_es: "¿Quién organiza las fiestas patronales de Ares del Maestrat?",
                answer: "La Comissió de Festes d'Ares, en coordinació amb l'Ajuntament d'Ares del Maestrat, s'encarrega d'organitzar la majoria d'activitats del programa de festes d'agost. Així mateix, altres entitats locals com la Penya Taurina, els Quintos i Quintes, i l'associació de les Dones d'Ares col·laboren activament en la dinamització i organització dels actes.",
                answer_es: "La Comisión de Fiestas de Ares, en coordinación con el Ayuntamiento de Ares del Maestrat, se encarga de organizar la mayoría de actividades del programa de fiestas de agosto. Asimismo, otras entidades locales como la Peña Taurina, los Quintos y Quintas, y la asociación de las Mujeres de Ares colaboran activamente en la dinamización y organización de los actos."
            },
            {
                id: "faq-3",
                question: "Com arribar a Ares del Maestrat?",
                question_es: "¿Cómo llegar a Ares del Maestrat?",
                answer: "Ares del Maestrat es troba a uns 70 km de Castelló de la Plana, a la comarca de l'Alt Maestrat (Castelló). La ruta més habitual i recomanada per arribar-hi és conduir per la carretera CV-15 fins a coronar el Coll d'Ares, i des d'allí agafar la CV-116 que condueix directament al poble.",
                answer_es: "Ares del Maestrat se encuentra a unos 70 km de Castellón de la Plana, en la comarca del Alt Maestrat (Castellón). La ruta más habitual y recomendada para llegar es conducir por la carretera CV-15 hasta coronar el Coll d'Ares, y desde allí tomar la CV-116 que conduce directamente al pueblo."
            },
            {
                id: "faq-4",
                question: "Els actes de les Festes d'Ares del Maestrat són gratuïts?",
                question_es: "¿Los actos de las Fiestas de Ares del Maestrat son gratuitos?",
                answer: "Sí, la gran majoria d'actes culturals, musicals i taurins inclosos en el programa oficial de les festes d'Ares són d'accés lliure i completament gratuït per a veïns i visitants.",
                answer_es: "Sí, la mayoría de actos culturales, musicales y taurinos incluidos en el programa oficial de las fiestas de Ares son de acceso libre y completamente gratuito para vecinos y visitantes."
            }
        ];

        // 1. Try to read from local cache first
        const stored = localStorage.getItem('ares_faqs');
        if (stored) {
            try {
                return JSON.parse(stored);
            } catch (e) {
                console.error("Error parsing FAQs cache:", e);
            }
        }

        // 2. Fetch from static data or DB
        const isAdmin = window.location.pathname.includes('/admin/');
        if (this.isSupabaseConfigured() && isAdmin) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('*')
                    .eq('id', 'event-config-faqs')
                    .single();
                if (data && data.long_description) {
                    const faqs = JSON.parse(data.long_description);
                    localStorage.setItem('ares_faqs', JSON.stringify(faqs));
                    return faqs;
                }
            } catch (err) {
                console.warn("Could not load FAQs from Supabase, using local state/cache:", err);
            }
        } else {
            // Try fetching deduplicated static events.json
            try {
                const events = await this.fetchStaticEventsJson();
                if (Array.isArray(events)) {
                    const faqConfigEvent = events.find(e => e.id === 'event-config-faqs');
                    if (faqConfigEvent && faqConfigEvent.long_description) {
                        const faqs = JSON.parse(faqConfigEvent.long_description);
                        localStorage.setItem('ares_faqs', JSON.stringify(faqs));
                        return faqs;
                    }
                }
            } catch (err) {
                console.warn("Could not load FAQs from static config:", err);
            }
        }

        // Local mode fallback / IndexedDB
        try {
            const configRow = await this.getIDB('events', 'event-config-faqs');
            if (configRow && configRow.long_description) {
                const faqs = JSON.parse(configRow.long_description);
                localStorage.setItem('ares_faqs', JSON.stringify(faqs));
                return faqs;
            }
        } catch (err) {
            console.warn("Could not load FAQs from IDB:", err);
        }

        return defaultFAQs;
    }

    async saveFAQs(faqs) {
        localStorage.setItem('ares_faqs', JSON.stringify(faqs));

        const configItem = {
            id: 'event-config-faqs',
            title: 'FAQs Configuration',
            title_es: 'FAQs Configuration',
            description: 'System Configuration - Do not delete',
            description_es: 'Configuración del Sistema - No borrar',
            long_description: JSON.stringify(faqs),
            long_description_es: JSON.stringify(faqs),
            date: '2099-12-31',
            time: '00:00',
            location: 'System Config',
            location_es: 'System Config',
            category: 'populars',
            image_url: ''
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('events')
                    .upsert([configItem]);
                if (error) throw error;
            } catch (err) {
                console.error("Error saving FAQs to Supabase:", err);
                await this.putIDB('events', configItem);
                throw err;
            }
        } else {
            await this.putIDB('events', configItem);
        }
        return true;
    }

    // Countdown Management Actions
    getDefaultCountdown() {
        return {
            enabled: true,
            title: "FESTES D'ARES 2026",
            title_es: "FIESTAS DE ARES 2026",
            target_date: "2026-08-16T00:00:00",
            description: "Les Festes Patronals d'Ares del Maestrat 2026 tindran lloc del 16 al 25 d'agost.",
            description_es: "Las Fiestas Patronales de Ares del Maestrat 2026 tendrán lugar del 16 al 25 de agosto."
        };
    }

    async getCountdown() {
        const defaultCountdown = this.getDefaultCountdown();

        // 1. Try local storage cache first
        const stored = localStorage.getItem('ares_countdown');
        if (stored) {
            try {
                return { ...defaultCountdown, ...JSON.parse(stored) };
            } catch (e) {
                console.error("Error parsing countdown cache:", e);
            }
        }

        // 2. Fetch from DB or static json
        const isAdmin = window.location.pathname.includes('/admin/');
        if (this.isSupabaseConfigured() && isAdmin) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('*')
                    .eq('id', 'event-config-countdown')
                    .single();
                if (data && data.long_description) {
                    const countdown = JSON.parse(data.long_description);
                    const merged = { ...defaultCountdown, ...countdown };
                    localStorage.setItem('ares_countdown', JSON.stringify(merged));
                    return merged;
                }
            } catch (err) {
                console.warn("Could not load countdown config from Supabase:", err);
            }
        } else {
            try {
                const events = await this.fetchStaticEventsJson();
                if (Array.isArray(events)) {
                    const configEvent = events.find(e => e.id === 'event-config-countdown');
                    if (configEvent && configEvent.long_description) {
                        const countdown = JSON.parse(configEvent.long_description);
                        const merged = { ...defaultCountdown, ...countdown };
                        localStorage.setItem('ares_countdown', JSON.stringify(merged));
                        return merged;
                    }
                }
            } catch (err) {
                console.warn("Could not load countdown config from static events:", err);
            }
        }

        // Local IDB Fallback
        try {
            const configRow = await this.getIDB('events', 'event-config-countdown');
            if (configRow && configRow.long_description) {
                const countdown = JSON.parse(configRow.long_description);
                const merged = { ...defaultCountdown, ...countdown };
                localStorage.setItem('ares_countdown', JSON.stringify(merged));
                return merged;
            }
        } catch (err) {
            console.warn("Could not load countdown config from IDB:", err);
        }

        return defaultCountdown;
    }

    async saveCountdown(countdownConfig) {
        const defaultCountdown = this.getDefaultCountdown();
        const merged = { ...defaultCountdown, ...countdownConfig };
        localStorage.setItem('ares_countdown', JSON.stringify(merged));

        const configItem = {
            id: 'event-config-countdown',
            title: 'Countdown Configuration',
            title_es: 'Countdown Configuration',
            description: 'System Configuration - Do not delete',
            description_es: 'Configuración del Sistema - No borrar',
            long_description: JSON.stringify(merged),
            long_description_es: JSON.stringify(merged),
            date: '2099-12-31',
            time: '00:00',
            location: 'System Config',
            location_es: 'System Config',
            category: 'populars',
            image_url: ''
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('events')
                    .upsert([configItem]);
                if (error) throw error;
            } catch (err) {
                console.error("Error saving countdown config to Supabase:", err);
                await this.putIDB('events', configItem);
                throw err;
            }
        } else {
            await this.putIDB('events', configItem);
        }
        return true;
    }

    // Home Layout & Module Management Actions
    getDefaultHomeConfig() {
        return {
            block_order: [
                'welcome-section',
                'countdown-section',
                'noticies',
                'events-highlight-section',
                'oratge',
                'faqs-section',
                'cta-section'
            ],
            hidden_blocks: [],
            welcome_text: "Benvinguts a la web oficial de la Comissió de Festes d'Ares. Ací podràs trobar tota la informació sobre les activitats i esdeveniments que l'associació realitza al poble: programació, concursos i molt més.",
            welcome_text_es: "Bienvenidos a la web oficial de la Comisión de Fiestas de Ares. Aquí podrás encontrar toda la información sobre las actividades y eventos que la asociación realiza en el pueblo: programación, concursos y mucho más."
        };
    }

    async getHomeConfig() {
        const defaultConfig = this.getDefaultHomeConfig();

        // 1. If Supabase is configured, fetch live config from DB
        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('*')
                    .eq('id', 'event-config-home')
                    .single();
                if (!error && data && data.long_description) {
                    const homeConf = JSON.parse(data.long_description);
                    const merged = { ...defaultConfig, ...homeConf };
                    localStorage.setItem('ares_home_config', JSON.stringify(merged));
                    return merged;
                }
            } catch (err) {
                // Fallback below
            }
        }

        // 2. Local storage cache fallback
        const stored = localStorage.getItem('ares_home_config');
        if (stored) {
            try {
                return { ...defaultConfig, ...JSON.parse(stored) };
            } catch (e) {
                console.error("Error parsing home_config cache:", e);
            }
        }

        // 3. Fetch from static json if offline or Supabase not configured (deduplicated)
        try {
            const events = await this.fetchStaticEventsJson();
            if (Array.isArray(events)) {
                const configEvent = events.find(e => e.id === 'event-config-home');
                if (configEvent && configEvent.long_description) {
                    const homeConf = JSON.parse(configEvent.long_description);
                    const merged = { ...defaultConfig, ...homeConf };
                    localStorage.setItem('ares_home_config', JSON.stringify(merged));
                    return merged;
                }
            }
        } catch (err) {
            console.warn("Could not load home config from static events:", err);
        }

        // Local IDB Fallback
        try {
            const configRow = await this.getIDB('events', 'event-config-home');
            if (configRow && configRow.long_description) {
                const homeConf = JSON.parse(configRow.long_description);
                const merged = { ...defaultConfig, ...homeConf };
                localStorage.setItem('ares_home_config', JSON.stringify(merged));
                return merged;
            }
        } catch (err) {
            console.warn("Could not load home config from IDB:", err);
        }

        return defaultConfig;
    }

    async saveHomeConfig(homeConfig) {
        const defaultConfig = this.getDefaultHomeConfig();
        const merged = { ...defaultConfig, ...homeConfig };
        localStorage.setItem('ares_home_config', JSON.stringify(merged));

        const configItem = {
            id: 'event-config-home',
            title: 'Home Layout Configuration',
            title_es: 'Home Layout Configuration',
            description: 'System Configuration - Do not delete',
            description_es: 'Configuración del Sistema - No borrar',
            long_description: JSON.stringify(merged),
            long_description_es: JSON.stringify(merged),
            date: '2099-12-31',
            time: '00:00',
            location: 'System Config',
            location_es: 'System Config',
            category: 'populars',
            image_url: ''
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('events')
                    .upsert([configItem]);
                if (error) throw error;
            } catch (err) {
                console.error("Error saving home config to Supabase:", err);
                await this.putIDB('events', configItem);
                throw err;
            }
        } else {
            await this.putIDB('events', configItem);
        }
        return true;
    }

    // Admin Dashboard Todo / Kanban Actions (Synced via Supabase events config record)
    getDefaultAdminTodos() {
        return [
            {
                id: 'todo-abrasam-llistes',
                title: "Revisar llistes d'inscrits al dinar de l'Abrasa'm",
                status: 'in_progress',
                done: false,
                project: "Abrasa'm",
                tags: ['Logística', 'Tenda'],
                description: "Unificar les reserves fetes per la web amb els fulls presencials abans de tancar l'encàrrec de carn i pa.",
                due_date: '2026-12-02',
                assignee: 'Tots',
                subtasks: [
                    { id: 'sub-1', title: "Recollir fulls presencials de l'Hotel i la Tenda", done: true },
                    { id: 'sub-2', title: "Comprovar recompte de menús i al·lèrgens", done: false }
                ],
                comments: [
                    { id: 'com-1', author: 'Andreu', text: 'Les reserves web es tanquen automàticament dimecres a mitjanit.', created_at: '2026-11-28T10:15:00.000Z' }
                ],
                order: 0,
                created_at: '2026-11-28T10:00:00.000Z'
            },
            {
                id: 'todo-abrasam-brases',
                title: "Preparar llenya, graelles i beguda a la plaça",
                status: 'todo',
                done: false,
                project: "Abrasa'm",
                tags: ['Logística'],
                description: "Coordinar transport de llenya seca, taules i trespol per al dissabte de matí.",
                due_date: '2026-12-05',
                assignee: 'Tots',
                subtasks: [
                    { id: 'sub-b1', title: "Confirmar remolc de llenya", done: false },
                    { id: 'sub-b2', title: "Revisar estoc de vi, aigua i mandarines", done: false }
                ],
                comments: [],
                order: 1,
                created_at: '2026-11-28T10:05:00.000Z'
            },
            {
                id: 'todo-abrasam-cartelleria',
                title: "Enviar correu d'avís de recollida de comandes pagades",
                status: 'in_review',
                done: false,
                project: 'Tenda',
                tags: ['Tenda', 'Xarxes'],
                description: "Revisar el llistat de comandes validades i llançar l'avís de recollida per al dia 5.",
                due_date: '2026-12-01',
                assignee: 'Andreu',
                subtasks: [
                    { id: 'sub-c1', title: "Validar últimes transferències bancàries", done: true },
                    { id: 'sub-c2', title: "Llançar enviament des del panell Tenda", done: false }
                ],
                comments: [],
                order: 0,
                created_at: '2026-11-28T10:08:00.000Z'
            },
            {
                id: 'todo-abrasam-xarxes',
                title: "Publicar galeria de fotos i resum de la jornada",
                status: 'todo',
                done: false,
                project: 'Comunicació',
                tags: ['Xarxes', 'Disseny'],
                description: "Seleccionar les millors fotos de la jornada per a Instagram i la secció de Notícies.",
                due_date: '2026-12-06',
                assignee: 'Marc',
                subtasks: [],
                comments: [],
                order: 2,
                created_at: '2026-11-28T10:10:00.000Z'
            }
        ];
    }

    async getAdminTodos() {
        const LOCAL_KEY = 'ares_admin_todos';
        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('long_description')
                    .eq('id', 'event-config-admin-todos')
                    .maybeSingle();
                if (!error && data && data.long_description) {
                    const parsed = JSON.parse(data.long_description);
                    if (Array.isArray(parsed)) {
                        localStorage.setItem(LOCAL_KEY, JSON.stringify(parsed));
                        return parsed;
                    }
                }
            } catch (err) {
                console.warn("Could not load admin todos from Supabase:", err);
            }
        }

        try {
            const stored = localStorage.getItem(LOCAL_KEY);
            if (stored) {
                const parsed = JSON.parse(stored);
                if (Array.isArray(parsed)) return parsed;
            }
        } catch (e) {}

        const defaults = this.getDefaultAdminTodos();
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(defaults)); } catch (e) {}
        return defaults;
    }

    async getAdminUsers() {
        const CACHE_KEY = 'ares_admin_users_cache';
        if (this.isSupabaseConfigured() && this.supabase) {
            try {
                const { data, error } = await this.supabase.rpc('get_admin_users');
                if (!error && Array.isArray(data) && data.length > 0) {
                    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch (e) {}
                    return data;
                }
            } catch (err) {
                console.warn("Could not fetch admin users via RPC:", err);
            }
        }

        try {
            const cached = localStorage.getItem(CACHE_KEY);
            if (cached) {
                const parsed = JSON.parse(cached);
                if (Array.isArray(parsed) && parsed.length > 0) return parsed;
            }
        } catch (e) {}

        return [
            { id: 'andreu', email: 'aagost@comiares.es', display_name: 'Andreu', avatar_url: null },
            { id: 'marc', email: 'mescobar@comiares.es', display_name: 'Marc', avatar_url: null }
        ];
    }

    async updateAdminTodos(mutatorFn) {
        const latest = await this.getAdminTodos();
        const baseList = Array.isArray(latest) ? JSON.parse(JSON.stringify(latest)) : [];
        const updated = mutatorFn(baseList);
        return await this.saveAdminTodos(Array.isArray(updated) ? updated : baseList);
    }

    async saveAdminTodos(todos) {
        const LOCAL_KEY = 'ares_admin_todos';
        const cleanList = Array.isArray(todos) ? todos : [];
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(cleanList)); } catch (e) {}

        const configItem = {
            id: 'event-config-admin-todos',
            title: 'Admin Todo List Configuration',
            title_es: 'Admin Todo List Configuration',
            description: 'System Configuration - Do not delete',
            description_es: 'Configuración del Sistema - No borrar',
            long_description: JSON.stringify(cleanList),
            long_description_es: JSON.stringify(cleanList),
            date: '2099-12-31',
            time: '00:00',
            location: 'System Config',
            location_es: 'System Config',
            category: 'config',
            image_url: ''
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('events')
                    .upsert([configItem]);
                if (error) throw error;
            } catch (err) {
                console.warn("Could not sync admin todos to Supabase:", err);
                await this.putIDB('events', configItem).catch(() => {});
            }
        } else {
            await this.putIDB('events', configItem).catch(() => {});
        }
        return cleanList;
    }

    // =========================================================================
    // First-Party Privacy-Friendly Web Analytics Tracker (0 Cookies, Low Egress)
    // =========================================================================
    getAnalyticsDateKey(offsetDays = 0) {
        const d = new Date();
        if (offsetDays !== 0) d.setDate(d.getDate() + offsetDays);
        try {
            return d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
        } catch (e) {
            return d.toISOString().split('T')[0];
        }
    }

    async trackWebEvent(payload = {}) {
        try {
            const dateKey = this.getAnalyticsDateKey(0);
            const type = payload.type === 'click' ? 'click' : 'pageview';
            const cleanPath = String(payload.path || '/').slice(0, 120);
            const target = String(payload.target || '').slice(0, 100);
            const device = payload.device === 'mobile' ? 'mobile' : 'desktop';
            const isUnique = Boolean(payload.isUnique);

            // 1. Save immediately in local daily bucket (enables real-time PRE testing & fallback)
            const STORAGE_KEY = 'ares_web_analytics_v1';
            let store = {};
            try {
                store = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
            } catch (e) {
                store = {};
            }

            if (!store[dateKey]) {
                store[dateKey] = { views: 0, uniques: 0, clicks: 0, mobile: 0, desktop: 0, pages: {}, targets: {} };
            }
            const bucket = store[dateKey];

            if (type === 'pageview') {
                bucket.views = (bucket.views || 0) + 1;
                if (isUnique) bucket.uniques = (bucket.uniques || 0) + 1;
                if (device === 'mobile') bucket.mobile = (bucket.mobile || 0) + 1;
                else bucket.desktop = (bucket.desktop || 0) + 1;
                bucket.pages = bucket.pages || {};
                bucket.pages[cleanPath] = (bucket.pages[cleanPath] || 0) + 1;
            } else {
                bucket.clicks = (bucket.clicks || 0) + 1;
                if (target) {
                    bucket.targets = bucket.targets || {};
                    bucket.targets[target] = (bucket.targets[target] || 0) + 1;
                }
            }

            // Keep only last 35 days locally to keep localStorage tiny
            const sortedDates = Object.keys(store).sort();
            while (sortedDates.length > 35) {
                delete store[sortedDates.shift()];
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(store));

            // Notify open /admin tabs immediately via BroadcastChannel
            if (typeof BroadcastChannel !== 'undefined') {
                try {
                    const bc = new BroadcastChannel('ares_analytics_live');
                    bc.postMessage({ updated: dateKey });
                    bc.close();
                } catch (e) {}
            }

            // 2. Fire-and-forget atomic increment to Supabase RPC if deployed
            if (this.isSupabaseConfigured()) {
                this.supabase.rpc('track_web_event', {
                    p_date: dateKey,
                    p_type: type,
                    p_path: cleanPath,
                    p_target: target,
                    p_device: device,
                    p_is_unique: isUnique
                }).then(() => {}).catch(() => {});
            }
        } catch (err) {
            // Silent fail so public navigation is never affected
        }
    }

    async getWebAnalytics(days = 7) {
        const STORAGE_KEY = 'ares_web_analytics_v1';
        let localStore = {};
        try {
            localStore = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') || {};
        } catch (e) {
            localStore = {};
        }

        let remoteMap = {};
        let hasRemoteTable = false;

        const startDate = this.getAnalyticsDateKey(-(days - 1));

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('site_analytics_daily')
                    .select('*')
                    .gte('date', startDate)
                    .order('date', { ascending: true });
                if (!error && Array.isArray(data)) {
                    hasRemoteTable = true;
                    data.forEach(row => {
                        if (row && row.date) remoteMap[row.date] = row;
                    });
                }
            } catch (e) {}
        }

        const series = [];
        let totalViews = 0;
        let totalUniques = 0;
        let totalClicks = 0;
        let totalMobile = 0;
        let totalDesktop = 0;
        const pagesAgg = {};
        const targetsAgg = {};

        for (let i = days - 1; i >= 0; i--) {
            const dKey = this.getAnalyticsDateKey(-i);
            const rem = remoteMap[dKey];
            const loc = localStore[dKey];

            // Prefer remote cloud counts when table exists, otherwise local bucket
            const src = (hasRemoteTable && rem) ? rem : (loc || { views: 0, uniques: 0, clicks: 0, mobile: 0, desktop: 0, pages: {}, targets: {} });

            const views = Number(src.views || 0);
            const uniques = Number(src.uniques || 0);
            const clicks = Number(src.clicks || 0);
            const mobile = Number(src.mobile || 0);
            const desktop = Number(src.desktop || 0);

            totalViews += views;
            totalUniques += uniques;
            totalClicks += clicks;
            totalMobile += mobile;
            totalDesktop += desktop;

            const pObj = (src.pages && typeof src.pages === 'object') ? src.pages : {};
            Object.entries(pObj).forEach(([k, v]) => {
                pagesAgg[k] = (pagesAgg[k] || 0) + Number(v || 0);
            });

            const tObj = (src.targets && typeof src.targets === 'object') ? src.targets : {};
            Object.entries(tObj).forEach(([k, v]) => {
                targetsAgg[k] = (targetsAgg[k] || 0) + Number(v || 0);
            });

            series.push({ date: dKey, views, uniques, clicks });
        }

        const topPages = Object.entries(pagesAgg)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([path, count]) => ({ path, count }));

        const topTargets = Object.entries(targetsAgg)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([target, count]) => ({ target, count }));

        return {
            days,
            hasRemoteTable,
            totalViews,
            totalUniques,
            totalClicks,
            totalMobile,
            totalDesktop,
            todayViews: series.length ? series[series.length - 1].views : 0,
            todayClicks: series.length ? series[series.length - 1].clicks : 0,
            series,
            topPages,
            topTargets
        };
    }

    // Events Actions
    async getEvents() {
        let events = [];
        const isAdmin = window.location.pathname.includes('/admin/');
        if (this.isSupabaseConfigured() && isAdmin) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('*')
                    .order('date', { ascending: true })
                    .order('time', { ascending: true });
                if (error) throw error;
                events = data;
            } catch (err) {
                console.error("Error loading events from Supabase:", err);
                events = await this.getLocalEvents();
            }
        } else {
            // Public or Local Mode - fetch deduplicated static JSON file first
            try {
                const staticEvents = await this.fetchStaticEventsJson();
                if (!Array.isArray(staticEvents)) throw new Error('Invalid static events payload');
                events = staticEvents;
            } catch (err) {
                console.warn("Error loading static events, falling back:", err);
                if (this.isSupabaseConfigured()) {
                    try {
                        const { data, error } = await this.supabase
                            .from('events')
                            .select('*')
                            .order('date', { ascending: true })
                            .order('time', { ascending: true });
                        if (error) throw error;
                        events = data;
                    } catch (e) {
                        events = await this.getLocalEvents();
                    }
                } else {
                    events = await this.getLocalEvents();
                }
            }
        }

        // Process config record if present
        const configEvent = events.find(e => e.id === 'event-config-category-colors');
        if (configEvent) {
            try {
                const colors = JSON.parse(configEvent.long_description);
                localStorage.setItem('ares_category_colors', JSON.stringify(colors));
            } catch (e) {
                console.error("Error parsing category colors from Supabase config event:", e);
            }
        }

        // Process FAQ config record if present
        const faqConfigEvent = events.find(e => e.id === 'event-config-faqs');
        if (faqConfigEvent) {
            try {
                const faqs = JSON.parse(faqConfigEvent.long_description);
                localStorage.setItem('ares_faqs', JSON.stringify(faqs));
            } catch (e) {
                console.error("Error parsing FAQs from Supabase config event:", e);
            }
        }

        // Process countdown config record if present
        const countdownConfigEvent = events.find(e => e.id === 'event-config-countdown');
        if (countdownConfigEvent) {
            try {
                const countdown = JSON.parse(countdownConfigEvent.long_description);
                localStorage.setItem('ares_countdown', JSON.stringify(countdown));
            } catch (e) {
                console.error("Error parsing countdown from Supabase config event:", e);
            }
        }

        // Process home config record if present
        const homeConfigEvent = events.find(e => e.id === 'event-config-home');
        if (homeConfigEvent) {
            try {
                const homeConf = JSON.parse(homeConfigEvent.long_description);
                localStorage.setItem('ares_home_config', JSON.stringify(homeConf));
            } catch (e) {
                console.error("Error parsing home config from Supabase event:", e);
            }
        }

        // Process shop config record if present
        const shopConfigEvent = events.find(e => e.id === 'shop-config-camisetes');
        if (shopConfigEvent) {
            try {
                let parsed = null;
                try { parsed = JSON.parse(shopConfigEvent.long_description); } catch(e) {}
                if (!parsed) {
                    try { parsed = JSON.parse(shopConfigEvent.title); } catch(e) {}
                }
                if (parsed) {
                    localStorage.setItem('ares_shop_config', JSON.stringify(parsed));
                }
            } catch (e) {
                console.error("Error parsing shop config from Supabase event:", e);
            }
        }

        const getSortTime = (t) => {
            if (!t) return '99:99';
            const trimmed = String(t).trim();
            const m = trimmed.match(/^(\d{1,2}):(\d{2})$/);
            if (m) {
                let hh = parseInt(m[1], 10);
                if (hh < 6) {
                    return `${hh + 24}:${m[2]}`;
                }
                return `${String(hh).padStart(2, '0')}:${m[2]}`;
            }
            const lower = trimmed.toLowerCase();
            if (lower.includes('matí') || lower.includes('mati') || lower.includes('mañana')) {
                return '10:00';
            }
            if (lower.includes('vesprada') || lower.includes('tarde')) {
                return '17:00';
            }
            if (lower.includes('acabar') || lower.includes('després') || lower.includes('despues')) {
                return '23:59';
            }
            return trimmed;
        };

        // Sort events chronologically (date ascending, time ascending)
        events.sort((a, b) => {
            const dateDiff = a.date.localeCompare(b.date);
            if (dateDiff !== 0) return dateDiff;
            return getSortTime(a.time).localeCompare(getSortTime(b.time));
        });

        // Filter out all config records from returned list
        return events.filter(e => !this.isConfigEvent(e));
    }

    isConfigEvent(item) {
        if (!item || !item.id) return false;
        const id = String(item.id).toLowerCase();
        const cat = String(item.category || '').toLowerCase();
        return id.startsWith('event-config-') ||
               id.startsWith('shop-config-') ||
               id.includes('-config-') ||
               cat === 'config' ||
               item.date === '2099-12-31';
    }

    async getLocalEvents() {
        await this.dbPromise;
        const events = await this.getAllIDB('events');
        const getSortTime = (t) => {
            if (!t) return '99:99';
            const trimmed = String(t).trim();
            const m = trimmed.match(/^(\d{1,2}):(\d{2})$/);
            if (m) {
                let hh = parseInt(m[1], 10);
                if (hh < 6) {
                    return `${hh + 24}:${m[2]}`;
                }
                return `${String(hh).padStart(2, '0')}:${m[2]}`;
            }
            const lower = trimmed.toLowerCase();
            if (lower.includes('matí') || lower.includes('mati') || lower.includes('mañana')) {
                return '10:00';
            }
            if (lower.includes('vesprada') || lower.includes('tarde')) {
                return '17:00';
            }
            if (lower.includes('acabar') || lower.includes('després') || lower.includes('despues')) {
                return '23:59';
            }
            return trimmed;
        };
        const validEvents = events.filter(e => !this.isConfigEvent(e));
        return validEvents.sort((a, b) => {
            const dateDiff = a.date.localeCompare(b.date);
            if (dateDiff !== 0) return dateDiff;
            return getSortTime(a.time).localeCompare(getSortTime(b.time));
        });
    }


    async addEvent(item) {
        const newItem = {
            id: 'event-' + Date.now(),
            ...item
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .insert([newItem])
                    .select();
                if (error) throw error;
                return data[0];
            } catch (err) {
                console.error("Error adding event to Supabase:", err);
                return await this.addLocalEvent(newItem);
            }
        } else {
            return await this.addLocalEvent(newItem);
        }
    }

    async addLocalEvent(item) {
        await this.dbPromise;
        await this.putIDB('events', item);
        return item;
    }

    async editEvent(id, item) {
        const updatedItem = {
            id: id,
            ...item
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .update(updatedItem)
                    .eq('id', id)
                    .select();
                if (error) throw error;
                return data[0];
            } catch (err) {
                console.error("Error editing event on Supabase:", err);
                return await this.editLocalEvent(id, updatedItem);
            }
        } else {
            return await this.editLocalEvent(id, updatedItem);
        }
    }

    async editLocalEvent(id, item) {
        await this.dbPromise;
        const original = await this.getIDB('events', id);
        if (original) {
            const updated = {
                ...original,
                ...item
            };
            await this.putIDB('events', updated);
            return updated;
        }
        return null;
    }

    async deleteEvent(id) {
        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('events')
                    .delete()
                    .eq('id', id);
                if (error) throw error;
                return true;
            } catch (err) {
                console.error("Error deleting event from Supabase:", err);
                return await this.deleteLocalEvent(id);
            }
        } else {
            return await this.deleteLocalEvent(id);
        }
    }

    async deleteLocalEvent(id) {
        await this.dbPromise;
        await this.deleteIDB('events', id);
        return true;
    }

    // Photos Actions
    async getPhotos() {
        const isAdmin = window.location.pathname.includes('/admin/');
        if (this.isSupabaseConfigured() && isAdmin) {
            try {
                const { data, error } = await this.supabase
                    .from('photos')
                    .select('*')
                    .order('created_at', { ascending: false });
                if (error) throw error;
                return data;
            } catch (err) {
                console.error("Error loading photos from Supabase:", err);
                return await this.getLocalPhotos();
            }
        } else {
            // Public or Local Mode - fetch static JSON file first
            try {
                const cacheBuster = Math.floor(Date.now() / 300000); // 5 min cache
                const dataUrl = `/data/photos.json?v=${cacheBuster}`;
                const res = await fetch(dataUrl);
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                const data = await res.json();
                return data;
            } catch (err) {
                console.warn("Error loading static photos, falling back:", err);
                if (this.isSupabaseConfigured()) {
                    try {
                        const { data, error } = await this.supabase
                            .from('photos')
                            .select('*')
                            .order('created_at', { ascending: false });
                        if (error) throw error;
                        return data;
                    } catch (e) {
                        return await this.getLocalPhotos();
                    }
                } else {
                    return await this.getLocalPhotos();
                }
            }
        }
    }

    async getLocalPhotos() {
        await this.dbPromise;
        const photos = await this.getAllIDB('photos');
        return photos.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }

    async addPhoto(item) {
        const newItem = {
            id: 'photo-' + Date.now(),
            created_at: new Date().toISOString().split('T')[0],
            ...item
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('photos')
                    .insert([newItem])
                    .select();
                if (error) throw error;
                return data[0];
            } catch (err) {
                console.error("Error adding photo to Supabase:", err);
                return await this.addLocalPhoto(newItem);
            }
        } else {
            return await this.addLocalPhoto(newItem);
        }
    }

    async addLocalPhoto(item) {
        await this.dbPromise;
        await this.putIDB('photos', item);
        return item;
    }

    async deletePhoto(id) {
        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('photos')
                    .delete()
                    .eq('id', id);
                if (error) throw error;
                return true;
            } catch (err) {
                console.error("Error deleting photo from Supabase:", err);
                return await this.deleteLocalPhoto(id);
            }
        } else {
            return await this.deleteLocalPhoto(id);
        }
    }

    async deleteLocalPhoto(id) {
        await this.dbPromise;
        await this.deleteIDB('photos', id);
        return true;
    }

    async login(email, password) {
        try { localStorage.removeItem('ares_local_session'); } catch (e) {}

        if (!this.isSupabaseConfigured()) {
            return {
                success: false,
                error: "No s'ha pogut connectar amb el servidor d'autenticació. Comprova la connexió a Internet i recarrega la pàgina."
            };
        }

        try {
            const { data, error } = await this.supabase.auth.signInWithPassword({
                email: (email || '').trim(),
                password: password
            });
            if (error) throw error;
            return { success: true, user: data.user };
        } catch (err) {
            console.error("Login failed on Supabase:", err);
            const rawMsg = (err && err.message) ? err.message : '';
            const friendlyError = /invalid login credentials/i.test(rawMsg)
                ? 'Correu electrònic o contrasenya incorrectes.'
                : (rawMsg || 'Error en iniciar sessió.');
            return { success: false, error: friendlyError };
        }
    }

    async logout() {
        if (this.isSupabaseConfigured()) {
            try { await this.supabase.auth.signOut(); } catch (e) {}
        }
        try { localStorage.removeItem('ares_local_session'); } catch (e) {}
        return true;
    }

    async getCurrentUser() {
        if (this.isSupabaseConfigured()) {
            try {
                const { data: { user } } = await this.supabase.auth.getUser();
                if (user) return user;
            } catch (e) {
                // Sessió no vàlida o expirada
            }
        }
        return null;
    }

    async uploadImage(file) {
        // Compress image client-side first if it's an image file
        try {
            if (file.type && file.type.startsWith('image/')) {
                file = await Promise.race([
                    this.compressImage(file),
                    new Promise(resolve => setTimeout(() => resolve(file), 2000))
                ]);
            }
        } catch (e) {
            console.warn("Client-side image compression failed, using original file:", e);
        }

        if (this.isSupabaseConfigured()) {
            try {
                const fileExt = (file.name || 'image.jpg').split('.').pop();
                const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${fileExt}`;
                
                const uploadPromise = this.supabase.storage
                    .from('photos')
                    .upload(fileName, file, {
                        cacheControl: '31536000',
                        upsert: false
                    });
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Storage upload timeout')), 3500));
                
                const { data, error } = await Promise.race([uploadPromise, timeoutPromise]);
                if (error) throw error;
                
                const { data: { publicUrl } } = this.supabase.storage
                    .from('photos')
                    .getPublicUrl(fileName);
                
                return publicUrl;
            } catch (err) {
                console.warn("Supabase Storage fallback to Base64:", err.message || err);
                return this.readFileAsBase64(file);
            }
        } else {
            return this.readFileAsBase64(file);
        }
    }

    async uploadTaskAttachment(file) {
        if (!file) throw new Error('Cap arxiu seleccionat.');
        const MAX_BYTES = 10 * 1024 * 1024; // 10 MB limit
        if (file.size > MAX_BYTES) {
            throw new Error(`L'arxiu «${file.name}» supera el límit màxim de 10 MB.`);
        }

        let fileToUpload = file;
        const originalName = file.name || 'adjunt';
        const mimeType = file.type || 'application/octet-stream';

        // Compress images first for speed & low egress
        try {
            if (mimeType.startsWith('image/')) {
                fileToUpload = await Promise.race([
                    this.compressImage(file, 1400, 1400, 0.78),
                    new Promise(resolve => setTimeout(() => resolve(file), 2500))
                ]);
            }
        } catch (e) {}

        if (this.isSupabaseConfigured() && this.supabase) {
            try {
                const rawExt = originalName.includes('.') ? originalName.split('.').pop().replace(/[^a-zA-Z0-9]/g, '') : 'bin';
                const safeExt = (rawExt || 'bin').slice(0, 8).toLowerCase();
                const storagePath = `tasks/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${safeExt}`;

                const uploadPromise = this.supabase.storage
                    .from('photos')
                    .upload(storagePath, fileToUpload, {
                        cacheControl: '31536000',
                        upsert: false,
                        contentType: fileToUpload.type || mimeType
                    });
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Storage upload timeout')), 12000));

                const { error } = await Promise.race([uploadPromise, timeoutPromise]);
                if (error) throw error;

                const { data: { publicUrl } } = this.supabase.storage
                    .from('photos')
                    .getPublicUrl(storagePath);

                return {
                    id: 'att-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
                    name: originalName,
                    url: publicUrl,
                    type: fileToUpload.type || mimeType,
                    size: fileToUpload.size || file.size || 0,
                    created_at: new Date().toISOString()
                };
            } catch (err) {
                console.warn('Supabase task attachment upload fallback:', err.message || err);
                if (fileToUpload.size > 1.5 * 1024 * 1024) {
                    throw new Error(`No s'ha pogut pujar «${originalName}» al núvol (${err.message || 'error de xarxa'}). Prova amb un arxiu més lleuger (< 1.5 MB) o una imatge/PDF.`);
                }
                const dataUrl = await this.readFileAsBase64(fileToUpload);
                return {
                    id: 'att-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
                    name: originalName,
                    url: dataUrl,
                    type: fileToUpload.type || mimeType,
                    size: fileToUpload.size || file.size || 0,
                    created_at: new Date().toISOString()
                };
            }
        }

        if (fileToUpload.size > 1.5 * 1024 * 1024) {
            throw new Error(`En mode local el límit per arxiu és d'1.5 MB («${originalName}»).`);
        }
        const dataUrl = await this.readFileAsBase64(fileToUpload);
        return {
            id: 'att-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
            name: originalName,
            url: dataUrl,
            type: fileToUpload.type || mimeType,
            size: fileToUpload.size || file.size || 0,
            created_at: new Date().toISOString()
        };
    }

    compressImage(file, maxWidth = 1000, maxHeight = 1000, quality = 0.7) {
        // Skip compression for GIFs, SVGs, WebPs, or files under 300KB
        if (
            file.type === 'image/gif' || 
            file.type === 'image/svg+xml' || 
            file.type === 'image/webp' || 
            file.size < 300 * 1024
        ) {
            console.log(`Skipping compression for ${file.name} (${file.type}, size: ${file.size} bytes)`);
            return Promise.resolve(file);
        }

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = event => {
                const img = new Image();
                img.src = event.target.result;
                img.onload = () => {
                    let width = img.width;
                    let height = img.height;
                    
                    if (width > height) {
                        if (width > maxWidth) {
                            height = Math.round((height * maxWidth) / width);
                            width = maxWidth;
                        }
                    } else {
                        if (height > maxHeight) {
                            width = Math.round((width * maxHeight) / height);
                            height = maxHeight;
                        }
                    }
                    
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    
                    const outputType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
                    
                    canvas.toBlob(
                        (blob) => {
                            if (blob) {
                                const compressedFile = new File([blob], file.name, {
                                    type: outputType,
                                    lastModified: Date.now()
                                });
                                resolve(compressedFile);
                            } else {
                                resolve(file);
                            }
                        },
                        outputType,
                        outputType === 'image/jpeg' ? quality : undefined
                    );
                };
                img.onerror = err => reject(err);
            };
            reader.onerror = err => reject(err);
        });
    }

    readFileAsBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = error => reject(error);
            reader.readAsDataURL(file);
        });
    }

    escapeHTML(str) {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .replace(/\//g, '&#x2F;');
    }

    sanitizeHTML(htmlString) {
        if (!htmlString) return '';
        
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlString, 'text/html');
        const body = doc.body;
        
        const allowedTags = ['b', 'strong', 'i', 'em', 'u', 'ul', 'ol', 'li', 'a', 'p', 'br', 'span', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'img'];
        const allowedAttributes = {
            'a': ['href', 'target', 'rel', 'title'],
            'img': ['src', 'alt', 'title', 'width', 'height']
        };

        const cleanNode = (node) => {
            if (node.nodeType === Node.TEXT_NODE) return;
            if (node.nodeType !== Node.ELEMENT_NODE) {
                node.parentNode.removeChild(node);
                return;
            }

            const tagName = node.tagName.toLowerCase();
            if (!allowedTags.includes(tagName)) {
                while (node.firstChild) {
                    node.parentNode.insertBefore(node.firstChild, node);
                }
                node.parentNode.removeChild(node);
                return;
            }

            const attrs = Array.from(node.attributes);
            for (const attr of attrs) {
                const name = attr.name.toLowerCase();
                const val = attr.value.trim().toLowerCase();

                if (name.startsWith('on')) {
                    node.removeAttribute(attr.name);
                    continue;
                }

                // F8: No permetre 'style' ni 'class' per prevenir CSS Injection
                if (name === 'style' || name === 'class') {
                    node.removeAttribute(attr.name);
                    continue;
                }

                const allowedForTag = allowedAttributes[tagName] || [];
                if (!allowedForTag.includes(name)) {
                    node.removeAttribute(attr.name);
                    continue;
                }

                if ((name === 'href' || name === 'src') && (val.includes('javascript:') || (val.includes('data:') && !val.startsWith('data:image/')) || val.includes('vbscript:'))) {
                    node.removeAttribute(attr.name);
                }
            }

            const children = Array.from(node.childNodes);
            children.forEach(cleanNode);
        };

        const childNodes = Array.from(body.childNodes);
        childNodes.forEach(cleanNode);

        return body.innerHTML;
    }

    async exportLocalData() {
        await this.dbPromise;
        const news = await this.getAllIDB('news');
        const events = await this.getAllIDB('events');
        const photos = await this.getAllIDB('photos');
        const categoryColors = this.getCategoryColors();
        const countdown = await this.getCountdown();
        const homeConfig = await this.getHomeConfig();
        return { news, events, photos, categoryColors, countdown, homeConfig };
    }

    async importBackup(data) {
        if (!data) return { success: false, error: 'No s\'han proveït dades de còpia.' };
        
        // Import category colors if present
        if (data.categoryColors) {
            await this.saveCategoryColors(data.categoryColors);
        }

        // Import countdown config if present
        if (data.countdown) {
            await this.saveCountdown(data.countdown);
        }

        // Import home config if present
        if (data.homeConfig) {
            await this.saveHomeConfig(data.homeConfig);
        }
        
        const errors = [];
        
        // Import news
        if (data.news && Array.isArray(data.news)) {
            for (const item of data.news) {
                if (this.isSupabaseConfigured()) {
                    try {
                        const { error } = await this.supabase
                            .from('news')
                            .upsert([item]);
                        if (error) throw error;
                    } catch (e) {
                        console.error("Error upserting news:", e);
                        errors.push(`Error notícies (${item.title}): ${e.message}`);
                    }
                }
                await this.putIDB('news', item);
            }
        }
        
        // Import events
        if (data.events && Array.isArray(data.events)) {
            for (const item of data.events) {
                if (this.isSupabaseConfigured()) {
                    try {
                        const { error } = await this.supabase
                            .from('events')
                            .upsert([item]);
                        if (error) throw error;
                    } catch (e) {
                        console.error("Error upserting event:", e);
                        errors.push(`Error actes (${item.title}): ${e.message}`);
                    }
                }
                await this.putIDB('events', item);
            }
        }
        
        // Import photos
        if (data.photos && Array.isArray(data.photos)) {
            for (const item of data.photos) {
                if (this.isSupabaseConfigured()) {
                    try {
                        const { error } = await this.supabase
                            .from('photos')
                            .upsert([item]);
                        if (error) throw error;
                    } catch (e) {
                        console.error("Error upserting photo:", e);
                        errors.push(`Error fotos (${item.title}): ${e.message}`);
                    }
                }
                await this.putIDB('photos', item);
            }
        }
        
        if (errors.length > 0) {
            return { success: false, errors };
        }
        return { success: true };
    }

    async savePushSubscription(subscription) {
        if (!subscription || !subscription.endpoint) return null;
        const rawKey = subscription.getKey ? subscription.getKey('p256dh') : null;
        const rawAuth = subscription.getKey ? subscription.getKey('auth') : null;
        const p256dh = rawKey ? btoa(String.fromCharCode(...new Uint8Array(rawKey))) : '';
        const auth = rawAuth ? btoa(String.fromCharCode(...new Uint8Array(rawAuth))) : '';

        const subData = {
            endpoint: subscription.endpoint,
            p256dh: p256dh,
            auth: auth,
            user_agent: navigator.userAgent || ''
        };

        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('push_subscriptions')
                    .upsert([subData], { onConflict: 'endpoint' })
                    .select();
                if (error) throw error;
                return data ? data[0] : subData;
            } catch (err) {
                console.warn("Could not save push subscription to Supabase:", err);
            }
        }
        return subData;
    }

    async deletePushSubscription(endpoint) {
        if (!endpoint) return;
        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('push_subscriptions')
                    .delete()
                    .eq('endpoint', endpoint);
                if (error) throw error;
            } catch (err) {
                console.warn("Could not delete push subscription from Supabase:", err);
            }
        }
    }

    // =============================================
    // SHOP / CAMISETES METHODS
    // =============================================

    async getShopConfig() {
        const LOCAL_KEY = 'ares_shop_config';
        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('events')
                    .select('*')
                    .eq('id', 'shop-config-camisetes')
                    .single();
                if (!error && data) {
                    let parsed = null;
                    try { parsed = JSON.parse(data.long_description); } catch(e) {}
                    if (!parsed) {
                        try { parsed = JSON.parse(data.title); } catch(e) {}
                    }
                    if (parsed) {
                        localStorage.setItem(LOCAL_KEY, JSON.stringify(parsed));
                        return parsed;
                    }
                }
            } catch (e) {
                // Fallback below
            }
        }
        const local = localStorage.getItem(LOCAL_KEY);
        return local ? JSON.parse(local) : { open: true, price_cents: 3500 };
    }

    async saveShopConfig(config, syncStatuses = false) {
        const LOCAL_KEY = 'ares_shop_config';
        localStorage.setItem(LOCAL_KEY, JSON.stringify(config));

        const configItem = {
            id: 'shop-config-camisetes',
            title: JSON.stringify(config),
            title_es: JSON.stringify(config),
            description: 'System Shop Configuration - Do not delete',
            description_es: 'Configuración de la Tienda del Sistema - No borrar',
            long_description: JSON.stringify(config),
            long_description_es: JSON.stringify(config),
            date: '2099-12-31',
            time: '00:00',
            location: 'System Config',
            location_es: 'System Config',
            category: 'config',
            image_url: ''
        };

        const newStatus = (config.open !== false) ? 'open' : 'closed';

        // 1. Only sync all products status if explicitly requested (e.g. global toggle)
        if (syncStatuses) {
            try {
                const localProds = JSON.parse(localStorage.getItem('ares_products') || '[]');
                localProds.forEach(p => {
                    if (p.status !== 'sold_out') p.status = newStatus;
                });
                localStorage.setItem('ares_products', JSON.stringify(localProds));
            } catch(e) {}
        }

        // 2. Persist to Supabase
        if (this.isSupabaseConfigured()) {
            try {
                // Upsert config item in events table
                const { error: cfgErr } = await this.supabase
                    .from('events')
                    .upsert([configItem]);
                if (cfgErr) console.warn('Could not save shop config to Supabase events:', cfgErr);

                if (syncStatuses) {
                    // Update status in products table
                    const { error: prodErr } = await this.supabase
                        .from('products')
                        .update({ status: newStatus })
                        .neq('status', 'sold_out');
                    if (prodErr) console.warn('Could not update products status in Supabase:', prodErr);
                }
            } catch(e) {
                console.warn('Could not save shop config to Supabase:', e);
            }
        }
        return config;
    }

    async saveProductsOrder(orderedIds) {
        if (!Array.isArray(orderedIds)) return false;
        try {
            const cfg = await this.getShopConfig().catch(() => ({ open: true }));
            cfg.product_order = orderedIds;
            await this.saveShopConfig(cfg, false);

            // Also update local cache products order
            const local = JSON.parse(localStorage.getItem('ares_products') || '[]');
            local.sort((a, b) => {
                const keyA = a.id || a.slug;
                const keyB = b.id || b.slug;
                let idxA = orderedIds.indexOf(keyA);
                if (idxA === -1 && a.slug) idxA = orderedIds.indexOf(a.slug);
                if (idxA === -1 && a.id) idxA = orderedIds.indexOf(a.id);
                if (idxA === -1) idxA = 999;

                let idxB = orderedIds.indexOf(keyB);
                if (idxB === -1 && b.slug) idxB = orderedIds.indexOf(b.slug);
                if (idxB === -1 && b.id) idxB = orderedIds.indexOf(b.id);
                if (idxB === -1) idxB = 999;

                return idxA - idxB;
            });
            local.forEach((p, idx) => p.order = idx);
            localStorage.setItem('ares_products', JSON.stringify(local));
            return true;
        } catch (e) {
            console.error("Error saving products order:", e);
            throw e;
        }
    }

    async toggleProductActive(productId, active) {
        const cfg = await this.getShopConfig().catch(() => ({ open: true }));
        let inactives = Array.isArray(cfg.inactive_products) ? [...cfg.inactive_products] : [];
        const targetId = String(productId);

        if (!active) {
            if (!inactives.includes(targetId)) inactives.push(targetId);
        } else {
            inactives = inactives.filter(k => k !== targetId);
        }
        cfg.inactive_products = inactives;
        await this.saveShopConfig(cfg, false);

        // Update local products cache
        try {
            const local = JSON.parse(localStorage.getItem('ares_products') || '[]');
            const prod = local.find(p => String(p.id) === targetId || p.slug === targetId);
            if (prod) {
                prod.active = active;
                localStorage.setItem('ares_products', JSON.stringify(local));
            }
        } catch(e) {}

        return true;
    }

    unpackReservation(r) {
        if (!r) return r;
        const out = { ...r };

        // Parse metadata embedded in notes if present
        if (out.notes && typeof out.notes === 'string' && out.notes.includes('<!--ORDER_METADATA:')) {
            try {
                const match = out.notes.match(/<!--ORDER_METADATA:([\s\S]*?)-->/);
                if (match && match[1]) {
                    const meta = JSON.parse(match[1]);
                    if (meta.product_name && !out.product_name) out.product_name = meta.product_name;
                    if (meta.product_slug && !out.product_slug) out.product_slug = meta.product_slug;
                    if (meta.product_id && !out.product_id) out.product_id = meta.product_id;
                    if (meta.product_image && !out.product_image) out.product_image = meta.product_image;
                    if (meta.product_image_url && !out.product_image_url) out.product_image_url = meta.product_image_url;
                    if (meta.concept && !out.concept) out.concept = meta.concept;
                    if (Array.isArray(meta.items) && meta.items.length > 0 && (!out.items || out.items.length === 0)) {
                        out.items = meta.items;
                    }
                }
            } catch(e) {
                console.warn('Error parsing reservation metadata:', e);
            }
        }

        // Also parse [Producte: ...] or [Comanda: ...] if no product_name
        if (!out.product_name && out.notes && typeof out.notes === 'string') {
            const prodMatch = out.notes.match(/\[(?:Producte|Comanda):\s*([^\]]+)\]/i);
            if (prodMatch && prodMatch[1]) {
                out.product_name = prodMatch[1].trim();
            }
        }

        // Default product name for legacy reservations
        if (!out.product_name) {
            out.product_name = 'Samarreta homenatge Ares SD';
            out.product_slug = 'samarreta-ares-sd';
        }

        // Extract clean notes without metadata for display and CSV
        out.clean_notes = (out.notes || '')
            .replace(/<!--ORDER_METADATA:[\s\S]*?-->/g, '')
            .replace(/\[(?:Producte|Comanda):\s*[^\]]+\]\s*/gi, '')
            .replace(/^Observacions:\s*/i, '')
            .trim();

        // Ensure out.items is always populated
        if (!Array.isArray(out.items) || out.items.length === 0) {
            out.items = [{
                name: out.product_name,
                name_es: out.product_name,
                size: out.size || 'Talla Única',
                quantity: parseInt(out.quantity, 10) || 1,
                price: out.amount_cents ? (out.amount_cents / 100 / (parseInt(out.quantity, 10) || 1)) : 0,
                image_url: out.product_image || out.product_image_url || '/img/camiseta-1.webp'
            }];
        }

        return out;
    }

    formatReservationNotes(item) {
        const userNotes = (item.clean_notes || item.notes || '')
            .replace(/<!--ORDER_METADATA:[\s\S]*?-->/g, '')
            .replace(/\[(?:Producte|Comanda):\s*[^\]]+\]\s*/gi, '')
            .replace(/^Observacions:\s*/i, '')
            .trim();

        const orderMeta = {
            product_id: item.product_id || '',
            product_name: item.product_name || 'Samarreta homenatge Ares SD',
            product_slug: item.product_slug || 'samarreta-ares-sd',
            product_image: item.product_image || item.product_image_url || '/img/camiseta-1.webp',
            concept: item.concept || '',
            items: Array.isArray(item.items) && item.items.length > 0 ? item.items : [{
                name: item.product_name || 'Samarreta homenatge Ares SD',
                size: item.size || 'Talla Única',
                quantity: parseInt(item.quantity, 10) || 1,
                price: item.amount_cents ? (item.amount_cents / 100 / (parseInt(item.quantity, 10) || 1)) : 0
            }]
        };

        const prodTag = `[Producte: ${orderMeta.product_name}]`;
        const obsPart = userNotes ? ` Observacions: ${userNotes}` : '';
        const metaTag = `\n<!--ORDER_METADATA:${JSON.stringify(orderMeta)}-->`;
        return `${prodTag}${obsPart}${metaTag}`.trim();
    }

    async syncReservationToSupabase(item) {
        if (!this.isSupabaseConfigured() || !item) return null;
        const formattedNotes = this.formatReservationNotes(item);

        const supabasePayload = {
            id: String(item.id || ('res-' + Date.now())),
            name: item.name || '',
            surname: item.surname || '',
            email: item.email || '',
            size: item.size || 'Talla Única',
            quantity: parseInt(item.quantity || 1, 10),
            amount_cents: parseInt(item.amount_cents || 0, 10),
            status: item.status || 'pending_transfer',
            notes: formattedNotes,
            created_at: item.created_at || new Date().toISOString()
        };

        const { data, error } = await this.supabase
            .from('reservations')
            .upsert([supabasePayload], { onConflict: 'id' })
            .select();

        if (error) {
            console.warn('Supabase upsert warning for reservation:', error);
            throw error;
        }
        return data && data[0] ? this.unpackReservation(data[0]) : item;
    }

    async getReservations() {
        let list = [];
        if (this.isSupabaseConfigured()) {
            try {
                const { data, error } = await this.supabase
                    .from('reservations')
                    .select('*')
                    .order('created_at', { ascending: false });
                if (error) throw error;
                list = (data || []).map(r => this.unpackReservation(r));
                // P0 Fix: Supabase és la font de veritat única; no ressuscitar reserves esborrades des de la caché local.
                return list.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
            } catch(err) {
                console.error('Error loading reservations from Supabase:', err);
                const local = await this.getLocalReservations();
                return (local || []).map(r => this.unpackReservation(r));
            }
        } else {
            const local = await this.getLocalReservations();
            return (local || []).map(r => this.unpackReservation(r));
        }
    }

    async getLocalReservations() {
        await this.dbPromise;
        let items = await this.getAllIDB('reservations').catch(() => []);
        if (!items || items.length === 0) {
            try {
                items = JSON.parse(localStorage.getItem('ares_reservations') || '[]');
            } catch(e) {
                items = [];
            }
        }
        return (items || []).sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    }

    async addReservation(item) {
        // ── GUARD 1: Strict email validation (server-side, prevents HTML/XSS injection) ──
        const emailVal = (item.email || '').trim();
        // Reject if email contains any HTML tag characters or is not a valid email format
        if (/<|>|&lt;|&gt;|javascript:/i.test(emailVal)) {
            throw new Error('El correu electrònic conté caràcters no permesos.');
        }
        if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(emailVal)) {
            throw new Error('El format del correu electrònic no és vàlid.');
        }

        // ── GUARD 2: Sanitize text fields — reject HTML tags in name/surname/notes ──
        const htmlTagPattern = /<[^>]+>/;
        if (htmlTagPattern.test(item.name || '') || htmlTagPattern.test(item.surname || '')) {
            throw new Error('El nom o cognoms contenen caràcters no permesos.');
        }

        // ── GUARD 3: Server-side product availability check ──
        if (item.product_id || item.product_slug) {
            try {
                const products = await this.getProducts();
                const prodId = String(item.product_id || '');
                const prodSlug = String(item.product_slug || '');
                const prod = products.find(p =>
                    (prodId && (String(p.id) === prodId || p.slug === prodId)) ||
                    (prodSlug && p.slug === prodSlug)
                );
                if (prod) {
                    const isAbrasamProd = (prod.id === 'prod-dinar-abrasam-2026' || prod.slug === 'dinar-abrasam');
                    if (isAbrasamProd && Date.now() >= new Date('2026-12-03T00:00:00+01:00').getTime()) {
                        const err = new Error(window.location.pathname.includes('/es/')
                            ? "El plazo para apuntarse a la comida del Abrasa'm finalizó el 2 de diciembre a las 23:59h."
                            : "El termini per a apuntar-se al dinar de l'Abrasa'm va finalitzar el 2 de desembre a les 23:59h.");
                        err.isAvailabilityError = true;
                        throw err;
                    }
                    if (prod.active === false) {
                        const err = new Error('Aquest producte no està disponible per a reserva.');
                        err.isAvailabilityError = true;
                        throw err;
                    }
                    if (prod.status === 'closed' || prod.status === 'sold_out') {
                        const err = new Error('Les reserves d\'aquest producte estan tancades.');
                        err.isAvailabilityError = true;
                        throw err;
                    }
                }
                if (Array.isArray(item.items)) {
                    const hasAbrasamItem = item.items.some(i => i.id === 'prod-dinar-abrasam-2026' || i.slug === 'dinar-abrasam');
                    if (hasAbrasamItem && Date.now() >= new Date('2026-12-03T00:00:00+01:00').getTime()) {
                        const err = new Error(window.location.pathname.includes('/es/')
                            ? "El plazo para apuntarse a la comida del Abrasa'm finalizó el 2 de diciembre a las 23:59h."
                            : "El termini per a apuntar-se al dinar de l'Abrasa'm va finalitzar el 2 de desembre a les 23:59h.");
                        err.isAvailabilityError = true;
                        throw err;
                    }
                }
            } catch (availErr) {
                // P0 Fix: Sempre rellançar errors de disponibilitat o termini (sense dependre de paraules clau fràgils)
                if (availErr.isAvailabilityError || (availErr.message && (
                    availErr.message.includes('no està disponible') ||
                    availErr.message.includes('reserves') ||
                    availErr.message.includes('tancad') ||
                    availErr.message.includes('termini') ||
                    availErr.message.includes('plazo')
                ))) {
                    throw availErr;
                }
                // Otherwise log and continue (defensive: don't block on DB fetch failures)
                console.warn('Product availability check failed (non-critical):', availErr);
            }
        }

        const newItem = {
            id: item.id || ('res-' + Date.now()),
            created_at: item.created_at || new Date().toISOString(),
            status: item.status || 'pending_transfer',
            ...item,
            // Normalise sanitised email (trimmed)
            email: emailVal
        };

        const unpacked = this.unpackReservation(newItem);

        // 1. Instant synchronous write to localStorage for 100% immediate persistence
        try {
            const reservations = JSON.parse(localStorage.getItem('ares_reservations') || '[]');
            const idx = reservations.findIndex(r => String(r.id) === String(unpacked.id));
            if (idx >= 0) {
                reservations[idx] = unpacked;
            } else {
                reservations.unshift(unpacked);
            }
            localStorage.setItem('ares_reservations', JSON.stringify(reservations));
        } catch(e) {}

        // 2. Write to IndexedDB in background
        this.dbPromise.then(() => {
            this.putIDB('reservations', unpacked).catch(() => {});
        }).catch(() => {});

        // 3. If Supabase is configured, attempt remote insert with standard schema payload
        if (this.isSupabaseConfigured()) {
            try {
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Supabase timeout')), 5000));
                const insertPromise = this.syncReservationToSupabase(unpacked);
                const res = await Promise.race([insertPromise, timeoutPromise]);
                if (res) return res;
            } catch(err) {
                console.warn('Supabase reservation insert:', err.message || err);
            }
        }

        return unpacked;
    }

    async deleteReservation(id) {
        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('reservations')
                    .delete()
                    .eq('id', id);
                if (error) throw error;
            } catch(err) {
                console.error('Error deleting reservation from Supabase:', err);
            }
        }
        await this.dbPromise;
        await this.deleteIDB('reservations', id).catch(() => {});
        try {
            const reservations = JSON.parse(localStorage.getItem('ares_reservations') || '[]');
            const filtered = reservations.filter(r => String(r.id) !== String(id));
            localStorage.setItem('ares_reservations', JSON.stringify(filtered));
        } catch(e) {}
    }

    async updateReservationStatus(id, newStatus) {
        if (this.isSupabaseConfigured()) {
            try {
                await this.supabase
                    .from('reservations')
                    .update({ status: newStatus })
                    .eq('id', id);
            } catch(err) {
                console.error('Error updating reservation status in Supabase:', err);
            }
        }
        await this.dbPromise;
        const reservations = await this.getLocalReservations();
        const target = reservations.find(r => String(r.id) === String(id));
        if (target) {
            target.status = newStatus;
            await this.putIDB('reservations', target).catch(() => {});
        }
        try {
            const local = JSON.parse(localStorage.getItem('ares_reservations') || '[]');
            const idx = local.findIndex(r => String(r.id) === String(id));
            if (idx >= 0) {
                local[idx].status = newStatus;
                localStorage.setItem('ares_reservations', JSON.stringify(local));
            }
        } catch(e) {}
    }

    buildReservationEmailParams(reservation) {
        const unpacked = this.unpackReservation(reservation);
        const fullName = `${unpacked.name || ''} ${unpacked.surname || ''}`.trim() || 'Client';
        const totalFormatted = unpacked.amount_cents ? (unpacked.amount_cents / 100).toFixed(2) : (unpacked.total || '35.00');
        const concept = unpacked.concept || unpacked.concept_text || `RESERVA ${fullName}`.trim();

        const rawImg = unpacked.product_image || unpacked.product_image_url || (unpacked.items && unpacked.items[0] && unpacked.items[0].image_url) || '/img/camiseta-1.webp';
        const fullImg = rawImg.startsWith('http') ? rawImg : `https://www.comiares.es${rawImg.startsWith('/') ? '' : '/'}${rawImg}`;

        const orderItems = (Array.isArray(unpacked.items) && unpacked.items.length > 0)
            ? unpacked.items
            : [{
                name: unpacked.product_name || 'Samarreta homenatge Ares SD',
                size: unpacked.size || 'Talla Única',
                quantity: unpacked.quantity || 1,
                price: unpacked.amount_cents ? (unpacked.amount_cents / 100 / (unpacked.quantity || 1)).toFixed(2) : '35.00',
                image_url: fullImg
            }];

        const totalQty = orderItems.reduce((acc, i) => acc + (parseInt(i.quantity, 10) || 1), 0);
        const prodSummary = orderItems.map(i => `${i.quantity}x ${i.name || i.name_es || 'Producte'} (${i.size || 'Talla Única'})`).join(', ');

        const itemsHtml = orderItems.map(item => {
            const rawItemImg = item.image_url || fullImg;
            const img = rawItemImg.startsWith('http') ? rawItemImg : (`https://www.comiares.es${rawItemImg.startsWith('/') ? '' : '/'}${rawItemImg}`);
            const qty = parseInt(item.quantity, 10) || 1;
            const unitPrice = parseFloat(item.price || (unpacked.amount_cents ? (unpacked.amount_cents / 100 / totalQty) : 0)).toFixed(2).replace('.', ',');
            const itemTotal = (parseFloat(item.price || (unpacked.amount_cents ? (unpacked.amount_cents / 100 / totalQty) : 0)) * qty).toFixed(2).replace('.', ',');
            const itemName = this.escapeHTML ? this.escapeHTML(item.name || item.name_es || 'Producte') : (item.name || item.name_es || 'Producte');
            const itemSize = this.escapeHTML ? this.escapeHTML(item.size || 'Talla Única') : (item.size || 'Talla Única');

            return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin-bottom: 8px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 10px;">
  <tr>
    <td width="54" valign="middle" align="center" style="padding-right: 10px;">
      <img src="${img}" alt="${itemName}" width="48" height="48" style="display: block; width: 48px; height: 48px; object-fit: contain; background: #ffffff; border-radius: 6px; border: 1px solid #cbd5e1; padding: 2px;">
    </td>
    <td valign="middle" style="font-family: 'Roboto', Arial, sans-serif; font-size: 13px; color: #0f172a;">
      <strong style="color: #0f172a;">${qty}x ${itemName}</strong>
      <div style="font-size: 12px; color: #64748b; margin-top: 2px;">
        Talla: <strong style="color: #334155;">${itemSize}</strong> &nbsp;·&nbsp; ${unitPrice} € / un.
      </div>
    </td>
    <td valign="middle" align="right" style="font-family: 'Roboto', Arial, sans-serif; font-size: 13px; font-weight: 700; color: #0f172a; padding-left: 8px;">
      ${itemTotal} €
    </td>
  </tr>
</table>`;
        }).join('');

        const templateParams = {
            name: unpacked.name || fullName,
            surname: unpacked.surname || '',
            to_name: fullName,
            email: unpacked.email,
            to_email: unpacked.email,
            reply_to: unpacked.email,
            user_email: unpacked.email,
            customer_email: unpacked.email,
            product_name: orderItems.length > 1 ? 'Comanda Multi-producte' : (orderItems[0].name || unpacked.product_name || 'Samarreta Homenatge Ares SD'),
            concept: prodSummary,
            bank_concept: concept,
            concept_text: concept,
            reference: concept,
            product_summary: prodSummary,
            products_summary: prodSummary,
            products: prodSummary,
            reserved_products: prodSummary,
            productes_reservats: prodSummary,
            items: prodSummary,
            items_html: itemsHtml,
            product_image: fullImg,
            product_image_url: fullImg,
            logo_url: 'https://www.comiares.es/img/logo-email.png',
            size: orderItems.length > 1 ? prodSummary : (orderItems[0].size || unpacked.size || 'Talla Única'),
            qty: totalQty,
            total: totalFormatted,
            notes: unpacked.clean_notes || 'Cap'
        };

        return { unpacked, fullName, templateParams };
    }

    async sendPaymentConfirmationEmail(reservation) {
        if (!reservation || !reservation.email) {
            throw new Error("L'adreça de correu electrònic de la reserva és necessària.");
        }

        const emailJsPublicKey = localStorage.getItem('ares_emailjs_public_key') || "KJ16ReAN9A8vk7rQg";
        const serviceId = localStorage.getItem('ares_emailjs_service_id') || "service_hu53lep";
        const templateId = localStorage.getItem('ares_emailjs_paid_template_id') || "template_s9dtrrv";

        if (!window.emailjs) {
            throw new Error("La llibreria EmailJS no està carregada al navegador.");
        }

        try {
            window.emailjs.init({ publicKey: emailJsPublicKey });
        } catch(e) {
            console.warn("EmailJS init warning:", e);
        }

        const { templateParams } = this.buildReservationEmailParams(reservation);

        const response = await Promise.race([
            window.emailjs.send(serviceId, templateId, templateParams),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Temps d'espera esgotat enviant el correu (Timeout 8s)")), 8000))
        ]);

        return response;
    }

    async sendPickupNotificationEmail(reservation, customTemplateId) {
        if (!reservation || !reservation.email) {
            throw new Error("L'adreça de correu electrònic de la reserva és necessària.");
        }

        const emailJsPublicKey = localStorage.getItem('ares_emailjs_public_key') || "KJ16ReAN9A8vk7rQg";
        const serviceId = localStorage.getItem('ares_emailjs_service_id') || "service_hu53lep";
        const templateId = customTemplateId || localStorage.getItem('ares_emailjs_pickup_template_id') || "template_recollida";

        if (!window.emailjs) {
            throw new Error("La llibreria EmailJS no està carregada al navegador.");
        }

        try {
            window.emailjs.init({ publicKey: emailJsPublicKey });
        } catch(e) {
            console.warn("EmailJS init warning:", e);
        }

        const { templateParams } = this.buildReservationEmailParams(reservation);

        const response = await Promise.race([
            window.emailjs.send(serviceId, templateId, templateParams),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Temps d'espera esgotat enviant el correu (Timeout 8s)")), 8000))
        ]);

        return response;
    }

    // Products Actions
    async getProducts() {
        const isAdmin = window.location.pathname.includes('/admin/');
        let remoteProducts = [];
        let localProducts = [];

        // 1. Always load local storage / default baseline first
        try {
            const stored = localStorage.getItem('ares_products');
            if (stored) {
                localProducts = JSON.parse(stored);
            }
        } catch (e) {}

        if (!localProducts || localProducts.length === 0) {
            localProducts = [...DEFAULT_PRODUCTS];
        }

        // Ensure default products exist in local baseline and update fresh properties
        DEFAULT_PRODUCTS.forEach(defProd => {
            const idx = localProducts.findIndex(p => p.id === defProd.id || p.slug === defProd.slug);
            if (idx === -1) {
                localProducts.push({ ...defProd });
            } else {
                const existingPrice = (localProducts[idx].price !== undefined && localProducts[idx].price !== null) ? localProducts[idx].price : defProd.price;
                const existingSizes = (Array.isArray(localProducts[idx].sizes) && localProducts[idx].sizes.length > 0) ? localProducts[idx].sizes : defProd.sizes;
                localProducts[idx] = { ...defProd, ...localProducts[idx], sizes: existingSizes, price: existingPrice };
            }
        });

        // 2. Fetch from Supabase if configured & admin or fallback
        if (this.isSupabaseConfigured() && isAdmin) {
            try {
                const { data, error } = await this.supabase
                    .from('products')
                    .select('*')
                    .order('created_at', { ascending: false });
                if (!error && data && data.length > 0) {
                    remoteProducts = data;
                }
            } catch (err) {
                console.error("Error loading products from Supabase:", err);
            }
        } else {
            // Public or Local Mode - fetch static JSON first
            try {
                const cacheBuster = Math.floor(Date.now() / 60000); // 1 minute cache
                const dataUrl = `/data/products.json?v=${cacheBuster}`;
                const res = await fetch(dataUrl);
                if (res.ok) {
                    const staticData = await res.json();
                    if (staticData && staticData.length > 0) {
                        remoteProducts = staticData;
                    }
                }
            } catch (err) {
                console.warn("Error loading static products:", err);
            }
        }

        // 3. Merge strategy: Combine remoteProducts and localProducts cleanly
        let productsMap = new Map();

        // Baseline: Add localProducts first
        localProducts.forEach(p => {
            if (p && (p.id || p.slug)) {
                const key = p.id || p.slug;
                productsMap.set(key, { ...p });
            }
        });

        // Merge remoteProducts (remoteProducts have higher authority for status/availability)
        remoteProducts.forEach(remoteItem => {
            if (remoteItem && (remoteItem.id || remoteItem.slug)) {
                const key = remoteItem.id || remoteItem.slug;
                const localItem = productsMap.get(key);

                if (!localItem) {
                    productsMap.set(key, { ...remoteItem });
                } else {
                    const localTime = localItem.updated_at ? new Date(localItem.updated_at).getTime() : 0;
                    const remoteTime = remoteItem.updated_at ? new Date(remoteItem.updated_at).getTime() : 0;

                    if (remoteTime >= localTime) {
                        productsMap.set(key, {
                            ...localItem,
                            ...remoteItem,
                            status: remoteItem.status || localItem.status || 'closed'
                        });
                    } else {
                        productsMap.set(key, {
                            ...remoteItem,
                            ...localItem,
                            // Remote status always takes precedence over outdated local status
                            status: remoteItem.status || localItem.status || 'closed'
                        });
                    }
                }
            }
        });

        let products = Array.from(productsMap.values());

        // Normalize images on each product object to ensure it is always an Array
        if (products && products.length > 0) {
            products.forEach(p => {
                if (typeof p.images === 'string') {
                    try {
                        const parsed = JSON.parse(p.images);
                        p.images = Array.isArray(parsed) ? parsed.filter(Boolean) : p.images.split(',').map(s => s.trim().replace(/^["'{]+|["'}]+$/g, '')).filter(Boolean);
                    } catch(e) {
                        p.images = p.images.split(',').map(s => s.trim().replace(/^["'{]+|["'}]+$/g, '')).filter(Boolean);
                    }
                } else if (!Array.isArray(p.images)) {
                    p.images = p.image_url ? [p.image_url] : [];
                }
                p.images = [...new Set((p.images || []).map(s => typeof s === 'string' ? s.trim() : s).filter(Boolean))];
                if (p.images.length === 0 && p.image_url) {
                    p.images = [p.image_url];
                }
                if (p.images.length > 0) {
                    p.image_url = p.images[0];
                }
            });
        }

        // Apply shop config: active status and custom display ordering
        try {
            const shopConfig = await this.getShopConfig().catch(() => ({}));
            const inactiveList = (shopConfig && Array.isArray(shopConfig.inactive_products)) ? shopConfig.inactive_products : [];
            const orderList = (shopConfig && Array.isArray(shopConfig.product_order)) ? shopConfig.product_order : [];

            products.forEach(p => {
                const key = p.id || p.slug;
                const isInactive = inactiveList.includes(key) || (p.slug && inactiveList.includes(p.slug)) || (p.id && inactiveList.includes(p.id)) || p.active === false;
                p.active = !isInactive;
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

                    if (posA !== posB) return posA - posB;
                    return 0;
                });
            }

            products.forEach((p, idx) => {
                p.order = idx;
            });

            // For public store views, always prioritize open reservation products first
            if (!isAdmin) {
                products.sort((a, b) => {
                    const aOpen = (a.status === 'open') ? 1 : 0;
                    const bOpen = (b.status === 'open') ? 1 : 0;
                    if (aOpen !== bOpen) return bOpen - aOpen;
                    return (a.order || 0) - (b.order || 0);
                });
            }
        } catch (cfgErr) {
            console.warn("Could not apply shop config to products:", cfgErr);
        }

        // Check deadline for Dinar Abrasa'm: bloqueig automàtic a partir de les 00:00 del 3 de desembre
        const abrasamDeadline = new Date('2026-12-03T00:00:00+01:00').getTime();
        if (Date.now() >= abrasamDeadline) {
            products.forEach(p => {
                if (p.id === 'prod-dinar-abrasam-2026' || p.slug === 'dinar-abrasam') {
                    p.status = 'closed';
                }
            });
        }

        // Update local cache
        try {
            localStorage.setItem('ares_products', JSON.stringify(products));
        } catch(e) {}

        return products;
    }

    async getProductBySlug(slug) {
        const products = await this.getProducts();
        return products.find(p => p.slug === slug || p.id === slug) || null;
    }

    async toggleProductStatus(productId, newStatus) {
        const products = await this.getProducts();
        const prod = products.find(p => String(p.id) === String(productId) || p.slug === productId);
        if (!prod) throw new Error("Producte no trobat.");
        prod.status = newStatus;
        return await this.saveProduct(prod);
    }

    async saveProduct(product) {
        // Normalize images array
        let images = [];
        if (Array.isArray(product.images)) {
            images = product.images.filter(Boolean);
        } else if (typeof product.images === 'string' && product.images.trim()) {
            try {
                const parsed = JSON.parse(product.images);
                if (Array.isArray(parsed)) images = parsed.filter(Boolean);
                else images = product.images.split(',').map(s => s.trim().replace(/^["'{]+|["'}]+$/g, '')).filter(Boolean);
            } catch(e) {
                images = product.images.split(',').map(s => s.trim().replace(/^["'{]+|["'}]+$/g, '')).filter(Boolean);
            }
        }
        images = [...new Set(images.map(s => typeof s === 'string' ? s.trim() : s).filter(Boolean))];
        const primaryImage = images.length > 0 ? images[0] : (product.image_url || '');

        const numericPrice = parseFloat(product.price);
        const itemToSave = {
            ...product,
            price: (!isNaN(numericPrice) && numericPrice >= 0) ? numericPrice : (product.price || 0),
            images,
            image_url: primaryImage,
            id: product.id || ('prod-' + Date.now()),
            active: product.active !== false,
            updated_at: new Date().toISOString()
        };

        // 1. Instant local persistence in localStorage (0 ms)
        try {
            const local = JSON.parse(localStorage.getItem('ares_products') || '[]');
            const idx = local.findIndex(p => p.id === itemToSave.id || (itemToSave.slug && p.slug === itemToSave.slug));
            if (idx >= 0) {
                local[idx] = { ...local[idx], ...itemToSave };
            } else {
                local.unshift(itemToSave);
            }
            localStorage.setItem('ares_products', JSON.stringify(local));
        } catch(e) {}

        // 2. Background save to IndexedDB
        this.dbPromise.then(() => {
            this.putIDB('products', itemToSave).catch(() => {});
        }).catch(() => {});

        // 3. Sync active state to shop config if defined
        if (itemToSave.active !== undefined) {
            try {
                const cfg = await this.getShopConfig().catch(() => ({ open: true }));
                let inactives = Array.isArray(cfg.inactive_products) ? [...cfg.inactive_products] : [];
                const key = itemToSave.id || itemToSave.slug;
                if (itemToSave.active === false) {
                    if (!inactives.includes(key)) inactives.push(key);
                } else {
                    inactives = inactives.filter(k => k !== key && k !== itemToSave.id && k !== itemToSave.slug);
                }
                cfg.inactive_products = inactives;
                await this.saveShopConfig(cfg, false);
            } catch(e) {}
        }

        // 4. Also update shop config in Supabase events table as backup/cross-device sync for shirt price
        if (itemToSave.slug === 'samarreta-ares-sd' || itemToSave.id === 'prod-camiseta-ares-sd-2026') {
            try {
                const currentCfg = await this.getShopConfig().catch(() => ({ open: true, price_cents: 3500 }));
                const newCents = Math.round(itemToSave.price * 100);
                if (currentCfg.price_cents !== newCents) {
                    currentCfg.price_cents = newCents;
                    await this.saveShopConfig(currentCfg, false).catch(() => {});
                }
            } catch(e) {}
        }

        // 5. Supabase upsert with 3.5s timeout (P2: send full schema columns with safe fallback to legacy 14 columns)
        if (this.isSupabaseConfigured()) {
            try {
                const basePayload = {
                    id: itemToSave.id,
                    name: itemToSave.name,
                    name_es: itemToSave.name_es,
                    slug: itemToSave.slug,
                    category: itemToSave.category,
                    category_es: itemToSave.category_es,
                    price: itemToSave.price,
                    status: itemToSave.status || 'open',
                    description: itemToSave.description,
                    description_es: itemToSave.description_es,
                    image_url: itemToSave.image_url,
                    images: itemToSave.images,
                    sizes: itemToSave.sizes,
                    updated_at: itemToSave.updated_at
                };
                if (itemToSave.created_at) {
                    basePayload.created_at = itemToSave.created_at;
                }
                const fullPayload = {
                    ...basePayload,
                    sizes_es: itemToSave.sizes_es || '',
                    is_food: !!itemToSave.is_food,
                    payment_method: itemToSave.payment_method || 'transfer',
                    payment_notice: itemToSave.payment_notice || '',
                    payment_notice_es: itemToSave.payment_notice_es || '',
                    active: itemToSave.active !== false
                };

                const runUpsert = (payload) => Promise.race([
                    this.supabase.from('products').upsert([payload]).select(),
                    new Promise((_, reject) => setTimeout(() => reject(new Error('Supabase save timeout')), 3500))
                ]);

                let { data, error } = await runUpsert(fullPayload);
                if (error && /column .* does not exist|schema cache/i.test(error.message || '')) {
                    ({ data, error } = await runUpsert(basePayload));
                }
                if (error) {
                    console.warn("Supabase upsert product warning:", error.message || error);
                } else if (data && data[0]) {
                    itemToSave.id = data[0].id;
                }
            } catch (err) {
                console.warn("Could not upsert product to Supabase:", err.message || err);
            }
        }

        return itemToSave;
    }

    // Quick Win: Shared in-memory deduplication for /data/events.json (eliminates 5 redundant fetches on Home)
    fetchStaticEventsJson() {
        const now = Date.now();
        if (this._staticEventsCache && (now - this._staticEventsCacheAt) < 300000) {
            return Promise.resolve(this._staticEventsCache);
        }
        if (this._staticEventsInFlight) {
            return this._staticEventsInFlight;
        }
        const cacheBuster = Math.floor(now / 300000);
        this._staticEventsInFlight = fetch(`/data/events.json?v=${cacheBuster}`)
            .then(res => {
                if (!res.ok) throw new Error(`HTTP ${res.status}`);
                return res.json();
            })
            .then(data => {
                this._staticEventsCache = data;
                this._staticEventsCacheAt = Date.now();
                this._staticEventsInFlight = null;
                return data;
            })
            .catch(err => {
                this._staticEventsInFlight = null;
                throw err;
            });
        return this._staticEventsInFlight;
    }

    // P2: Append-only Admin Audit Log helper (no-ops gracefully if migration not yet applied)
    async logAdminAction(action, entityType, entityId = '', details = {}) {
        if (!this.isSupabaseConfigured() || !this.supabase) return;
        try {
            const user = await this.getCurrentUser();
            const userEmail = (user && user.email) ? user.email : 'unknown';
            await this.supabase.from('admin_audit_log').insert([{
                user_email: userEmail,
                action: String(action || ''),
                entity_type: String(entityType || ''),
                entity_id: String(entityId || ''),
                details: details || {}
            }]);
        } catch (_) {
            // Non-blocking: never break primary admin actions if audit table is pending migration
        }
    }

    async deleteProduct(id) {
        if (this.isSupabaseConfigured()) {
            try {
                const { error } = await this.supabase
                    .from('products')
                    .delete()
                    .eq('id', id);
                if (error) {
                    console.error("Error deleting product from Supabase:", error);
                }
            } catch (err) {
                console.error("Error deleting product from Supabase:", err);
            }
        }

        // Clean up from shop config
        try {
            const cfg = await this.getShopConfig().catch(() => ({ open: true }));
            if (cfg.product_order) cfg.product_order = cfg.product_order.filter(k => k !== id);
            if (cfg.inactive_products) cfg.inactive_products = cfg.inactive_products.filter(k => k !== id);
            await this.saveShopConfig(cfg, false);
        } catch(e) {}

        await this.dbPromise;
        await this.deleteIDB('products', id).catch(() => {});

        try {
            const local = JSON.parse(localStorage.getItem('ares_products') || '[]');
            const filtered = local.filter(p => p.id !== id);
            localStorage.setItem('ares_products', JSON.stringify(filtered));
        } catch(e) {}
        return true;
    }
}

// Instantiate globally
window.db = new AppDatabase();

// Category translator for events and gallery
window.getCategoryName = function(category) {
    if (!category) return '';
    const isEs = window.location.pathname.includes('/es/');
    const catLower = category.toLowerCase().trim();
    
    const translations = {
        ca: {
            'musica': 'Música',
            'cultura': 'Cultura',
            'menjars': 'Menjars',
            'populars': 'Populars',
            'ball pla': 'Ball pla'
        },
        es: {
            'musica': 'Música',
            'cultura': 'Cultura',
            'menjars': 'Comidas',
            'populars': 'Populares',
            'ball pla': 'Ball pla'
        }
    };
    
    const lang = isEs ? 'es' : 'ca';
    if (translations[lang] && translations[lang][catLower]) {
        return translations[lang][catLower];
    }
    
    // Capitalize first letter as fallback
    return category.charAt(0).toUpperCase() + category.slice(1);
};

// Format event time cleanly for both HH:MM and descriptive labels (e.g. "Vesprada")
window.formatEventTime = function(timeStr, isEs = null) {
    if (!timeStr) return '';
    const trimmed = String(timeStr).trim();
    if (/^\d{1,2}:\d{2}$/.test(trimmed)) {
        return `${trimmed} h`;
    }
    const es = isEs === null ? window.location.pathname.includes('/es/') : Boolean(isEs);
    const lower = trimmed.toLowerCase();
    if (es) {
        if (lower === 'vesprada' || lower === 'per la vesprada') return 'Por la tarde';
        if (lower === 'matí' || lower === 'mati' || lower === 'pel matí') return 'Por la mañana';
        if (lower === 'nit' || lower === 'per la nit') return 'Por la noche';
    } else {
        if (lower === 'por la tarde' || lower === 'tarde') return 'Vesprada';
        if (lower === 'por la mañana' || lower === 'mañana') return 'Matí';
        if (lower === 'por la noche' || lower === 'noche') return 'Nit';
    }
    return trimmed;
};

// Render category badges supporting comma-separated list of tags
window.renderCategoryBadges = function(categoryString, extraStyles = '') {
    if (!categoryString) return '';
    const colors = window.db.getCategoryColors();
    const categories = categoryString.split(',').map(c => c.trim()).filter(c => c.length > 0);
    return categories.map(cat => {
        const catColors = colors[cat] || { bg: '#e4e4e7', text: '#18181b' };
        const displayName = window.getCategoryName(cat);
        const escCat = window.db.escapeHTML(displayName);
        return `<span class="event-tag" style="background-color: ${catColors.bg}; color: ${catColors.text}; flex-shrink: 0; margin-right: 0.25rem; ${extraStyles}">${escCat}</span>`;
    }).join('');
};
