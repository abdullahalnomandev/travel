import type { Dictionary } from "./en";

type NonEnLocale = "zh" | "ar" | "de" | "fr" | "it" | "es";

type BlogListPageCopy = Dictionary["blogListPage"];

const copies: Partial<Record<NonEnLocale, BlogListPageCopy>> = {
  zh: {
    hero: {
      eyebrow: "旅行随笔",
      title: "故事、攻略与灵感",
      description:
        "探索来自世界各地的最新旅行见解、实用技巧与精彩故事。我们的博客是您获取灵感与实用建议、让下一次旅程更难忘的首选资源。",
    },
    latestArticles: "最新文章",
    browseBlog: "浏览博客",
    oneArticle: "1 篇文章",
    manyArticles: "{count} 篇文章",
    search: "搜索",
    searchPlaceholder: "搜索文章…",
    categories: "分类",
    allCategories: "全部分类",
    recent: "最新",
    newsletter: "订阅通讯",
    newsletterBody: "获取精选旅行技巧与新文章，直达您的邮箱。",
    mobileFilters: "搜索与分类",
    filters: "筛选",
    closeAria: "关闭",
    noArticles: "未找到文章",
    noArticlesHint: "请尝试其他搜索词或分类。",
    paginationAria: "博客分页",
  },
  ar: {
    hero: {
      eyebrow: "مجلة السفر",
      title: "قصص ودلائل وإلهام",
      description:
        "اكتشف أحدث رؤى السفر والنصائح والقصص من حول العالم. مدونتنا مصدرك للإلهام والنصائح العملية لجعل مغامرتك القادمة لا تُنسى.",
    },
    latestArticles: "أحدث المقالات",
    browseBlog: "تصفح المدونة",
    oneArticle: "مقال واحد",
    manyArticles: "{count} مقالات",
    search: "بحث",
    searchPlaceholder: "ابحث في المقالات…",
    categories: "التصنيفات",
    allCategories: "كل التصنيفات",
    recent: "الأحدث",
    newsletter: "النشرة",
    newsletterBody: "احصل على نصائح سفر مختارة ومقالات جديدة في بريدك.",
    mobileFilters: "بحث وتصنيفات",
    filters: "تصفية",
    closeAria: "إغلاق",
    noArticles: "لم يُعثر على مقالات",
    noArticlesHint: "جرّب بحثًا أو تصنيفًا آخر.",
    paginationAria: "ترقيم المدونة",
  },
  de: {
    hero: {
      eyebrow: "Reisejournal",
      title: "Geschichten, Guides & Inspiration",
      description:
        "Entdecken Sie die neuesten Reiseeinblicke, Tipps und Geschichten aus aller Welt. Unser Blog ist Ihre Quelle für Inspiration und praktische Ratschläge für unvergessliche Abenteuer.",
    },
    latestArticles: "Neueste Artikel",
    browseBlog: "Blog durchstöbern",
    oneArticle: "1 Artikel",
    manyArticles: "{count} Artikel",
    search: "Suche",
    searchPlaceholder: "Artikel suchen…",
    categories: "Kategorien",
    allCategories: "Alle Kategorien",
    recent: "Aktuell",
    newsletter: "Newsletter",
    newsletterBody: "Reisetipps und neue Artikel direkt in Ihr Postfach.",
    mobileFilters: "Suche & Kategorien",
    filters: "Filter",
    closeAria: "Schließen",
    noArticles: "Keine Artikel gefunden",
    noArticlesHint: "Versuchen Sie eine andere Suche oder Kategorie.",
    paginationAria: "Blog-Seiten",
  },
  fr: {
    hero: {
      eyebrow: "Carnet de voyage",
      title: "Récits, guides et inspiration",
      description:
        "Découvrez les dernières idées, conseils et récits de voyage du monde entier. Notre blog est votre ressource pour vous inspirer et préparer votre prochaine aventure.",
    },
    latestArticles: "Derniers articles",
    browseBlog: "Parcourir le blog",
    oneArticle: "1 article",
    manyArticles: "{count} articles",
    search: "Rechercher",
    searchPlaceholder: "Rechercher des articles…",
    categories: "Catégories",
    allCategories: "Toutes les catégories",
    recent: "Récents",
    newsletter: "Newsletter",
    newsletterBody: "Recevez des conseils voyage et de nouveaux articles par e-mail.",
    mobileFilters: "Recherche et catégories",
    filters: "Filtres",
    closeAria: "Fermer",
    noArticles: "Aucun article trouvé",
    noArticlesHint: "Essayez une autre recherche ou catégorie.",
    paginationAria: "Pagination du blog",
  },
  it: {
    hero: {
      eyebrow: "Diario di viaggio",
      title: "Storie, guide e ispirazione",
      description:
        "Scopri le ultime notizie, consigli e storie di viaggio da tutto il mondo. Il nostro blog è la risorsa per ispirazione e consigli pratici per la tua prossima avventura.",
    },
    latestArticles: "Articoli recenti",
    browseBlog: "Sfoglia il blog",
    oneArticle: "1 articolo",
    manyArticles: "{count} articoli",
    search: "Cerca",
    searchPlaceholder: "Cerca articoli…",
    categories: "Categorie",
    allCategories: "Tutte le categorie",
    recent: "Recenti",
    newsletter: "Newsletter",
    newsletterBody: "Consigli di viaggio e nuovi articoli nella tua casella di posta.",
    mobileFilters: "Cerca e categorie",
    filters: "Filtri",
    closeAria: "Chiudi",
    noArticles: "Nessun articolo trovato",
    noArticlesHint: "Prova un'altra ricerca o categoria.",
    paginationAria: "Paginazione blog",
  },
  es: {
    hero: {
      eyebrow: "Diario de viaje",
      title: "Historias, guías e inspiración",
      description:
        "Descubre las últimas ideas, consejos e historias de viaje de todo el mundo. Nuestro blog es tu recurso de inspiración y consejos prácticos para tu próxima aventura.",
    },
    latestArticles: "Artículos recientes",
    browseBlog: "Explorar el blog",
    oneArticle: "1 artículo",
    manyArticles: "{count} artículos",
    search: "Buscar",
    searchPlaceholder: "Buscar artículos…",
    categories: "Categorías",
    allCategories: "Todas las categorías",
    recent: "Recientes",
    newsletter: "Boletín",
    newsletterBody: "Recibe consejos de viaje y nuevos artículos en tu correo.",
    mobileFilters: "Buscar y categorías",
    filters: "Filtros",
    closeAria: "Cerrar",
    noArticles: "No se encontraron artículos",
    noArticlesHint: "Prueba otra búsqueda o categoría.",
    paginationAria: "Paginación del blog",
  },
};

export function blogListPageLocaleCopy(lang: string): BlogListPageCopy | undefined {
  if (lang === "en") return undefined;
  return copies[lang as NonEnLocale];
}

export const blogListPageMetaCopy: Partial<
  Record<NonEnLocale, { title: string; description: string }>
> = {
  zh: {
    title: "旅行博客",
    description: "诺多瓦旅行的旅行技巧、攻略与灵感，助您规划下一段旅程。",
  },
  ar: {
    title: "مدونة السفر",
    description: "نصائح وأدلة وإلهام لرحلتك القادمة مع Nordova Travels.",
  },
  de: {
    title: "Reiseblog",
    description: "Tipps, Guides und Inspiration für Ihre nächste Reise mit Nordova Travels.",
  },
  fr: {
    title: "Blog voyage",
    description: "Conseils, guides et inspiration pour votre prochain voyage avec Nordova Travels.",
  },
  it: {
    title: "Blog di viaggio",
    description: "Consigli, guide e ispirazione per il tuo prossimo viaggio con Nordova Travels.",
  },
  es: {
    title: "Blog de viajes",
    description: "Consejos, guías e inspiración para tu próximo viaje con Nordova Travels.",
  },
};
