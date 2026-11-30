import type { Dictionary } from "../en";
import { tourListingLocaleCopy } from "../tour-listing-locale";
import { tourCheckoutLocaleCopy } from "../tour-checkout-locale";
import { tourDetailLocaleCopy } from "../tour-detail-locale";

/** Shared UI overrides merged for every non-English locale (on top of locale file + en). */
type Patch = Partial<Dictionary>;

const accountBlock = (o: Patch["account"]): Patch => ({ account: o });

export const accountAuthTourOverrides: Record<
  "ar" | "fr" | "de" | "es" | "it" | "zh",
  Patch
> = {
  fr: accountBlock({
    nav: { bookings: "Réservations", savedTours: "Tours enregistrés", profile: "Profil" },
    savedTours: {
      title: "Tours enregistrés",
      subtitle: "Tours enregistrés avec le cœur lors de votre navigation.",
      empty: "Vous n'avez encore enregistré aucun tour. Parcourez les tours et appuyez sur le cœur une fois connecté.",
      browseTours: "Parcourir les tours",
    },
    bookings: {
      tabs: { upcoming: "À venir", completed: "Terminées", canceled: "Annulées" },
      searchPlaceholder: "Rechercher par lieu, destination, passagers…",
      searchButton: "Rechercher",
      datePlaceholder: "Rechercher par plage de dates",
      dateRangeHint: "Sélectionnez une date de début et de fin",
      clearDateRange: "Effacer les dates",
      title: "Réservations",
      showLabel: "Afficher :",
      sortLabel: "Trier par :",
      pageSizes: { "10": "10 par page", "20": "20 par page", "30": "30 par page", "50": "50 par page" },
      sortOptions: { upcomingFirst: "Les plus proches", oldestFirst: "Les plus anciennes" },
      productFilter: { groupLabel: "Type de réservation", all: "Tout", travel: "Transfert", tour: "Tour" },
      emptyTitle: "Aucune réservation",
      emptyHint: "Vérifiez vos filtres ou réessayez plus tard.",
      emptyHelp: "Si vous ne voyez pas vos réservations, contactez-nous.",
      reportBug: "Signaler un bug",
      ctaTravel: {
        eyebrow: "Réservez votre trajet",
        title: "Besoin d'un transfert privé ?",
        body: "Accueil aéroport, trajets en ville et chauffeur à l'heure — prix fixes et confirmation instantanée.",
        button: "Réserver un transfert",
      },
      ctaTour: {
        eyebrow: "Explorer les tours",
        title: "Planifiez votre prochaine expérience",
        body: "Excursions, visites et billets coupe-file dans le monde entier.",
        button: "Parcourir les tours",
      },
      list: {
        reference: "Référence",
        pickup: "Prise en charge",
        destination: "Destination",
        passengers: "Passagers",
        vehicle: "Véhicule",
        tourTitle: "Tour",
        tourLocation: "Lieu",
        tourCategory: "Catégorie",
        guests: "Voyageurs",
        viewDetails: "Voir les détails",
      },
      detail: {
        backToBookings: "Retour aux réservations",
        title: "Détails de la réservation",
        tabStatus: "Statut",
        tabs: { upcoming: "À venir", completed: "Terminée", canceled: "Annulée" },
      },
    },
    profile: {
      title: "Profil",
      subtitle: "Gérez votre compte, vos préférences et votre confort en trajet",
      accountInfo: {
        title: "Informations du compte",
        hint: "Vos coordonnées et préférences",
        name: "Prénom",
        lastName: "Nom",
        email: "E-mail",
        phone: "Téléphone",
        currency: "Devise",
        save: "ENREGISTRER",
      },
      notifications: {
        title: "Notifications",
        hint: "Comment nous vous contactons pour vos trajets",
        email: "E-mail",
        sms: "SMS",
        push: "Push",
        save: "ENREGISTRER",
      },
      rideComfort: {
        title: "Confort en trajet",
        hint: "Ces préférences s'appliquent par défaut à chaque réservation.",
        cabinTemp: "Température de l'habitacle",
        driverChat: "Conversation avec le chauffeur",
        options: {
          cold: "Froid",
          warm: "Chaud",
          off: "Désactivé",
          noPreference: "Sans préférence",
          talkative: "Bavard",
          quiet: "Discret",
        },
      },
      currencies: { eur: "Euro €", usd: "Dollar US $", gbp: "Livre sterling £" },
      deleteAccount: {
        title: "Supprimer votre compte et vos données personnelles",
        warning:
          "Cette action est irréversible. Les trajets futurs ne seront pas annulés et vous n'y aurez plus accès.",
        button: "Supprimer le compte",
        confirm: "Supprimer définitivement votre compte ? Cette action est irréversible.",
      },
    },
  }),
  ar: accountBlock({
    nav: { bookings: "الحجوزات", savedTours: "الجولات المحفوظة", profile: "الملف الشخصي" },
    savedTours: {
      title: "الجولات المحفوظة",
      subtitle: "الجولات التي حفظتها بالقلب أثناء التصفح.",
      empty: "لم تحفظ أي جولة بعد. تصفح الجولات واضغط القلب بعد تسجيل الدخول.",
      browseTours: "تصفح الجولات",
    },
    bookings: {
      tabs: { upcoming: "القادمة", completed: "المكتملة", canceled: "الملغاة" },
      searchPlaceholder: "ابحث بالاستلام أو الوجهة أو عدد الركاب…",
      searchButton: "بحث",
      datePlaceholder: "البحث بنطاق تاريخ",
      dateRangeHint: "اختر تاريخ البداية والنهاية",
      clearDateRange: "مسح التاريخ",
      title: "الحجوزات",
      showLabel: "عرض:",
      sortLabel: "ترتيب:",
      pageSizes: { "10": "10 لكل صفحة", "20": "20 لكل صفحة", "30": "30 لكل صفحة", "50": "50 لكل صفحة" },
      sortOptions: { upcomingFirst: "الأقرب أولاً", oldestFirst: "الأقدم أولاً" },
      productFilter: { groupLabel: "نوع الحجز", all: "الكل", travel: "نقل", tour: "جولة" },
      emptyTitle: "لا توجد حجوزات",
      emptyHint: "تحقق من الفلاتر أو حاول لاحقاً.",
      emptyHelp: "إذا لم تظهر حجوزاتك، أخبرنا.",
      reportBug: "الإبلاغ عن خطأ",
      ctaTravel: {
        eyebrow: "احجز رحلتك",
        title: "تحتاج نقلاً خاصاً؟",
        body: "استقبال من المطار ورحلات المدينة وسائق بالساعة — أسعار ثابتة وتأكيد فوري.",
        button: "احجز نقل",
      },
      ctaTour: {
        eyebrow: "استكشف الجولات",
        title: "خطط لتجربتك القادمة",
        body: "رحلات يومية ومشاهدة معالم وتذاكر بدون طابور حول العالم.",
        button: "تصفح الجولات",
      },
      list: {
        reference: "المرجع",
        pickup: "الاستلام",
        destination: "الوجهة",
        passengers: "الركاب",
        vehicle: "المركبة",
        tourTitle: "الجولة",
        tourLocation: "الموقع",
        tourCategory: "الفئة",
        guests: "الضيوف",
        viewDetails: "عرض التفاصيل",
      },
      detail: {
        backToBookings: "العودة إلى الحجوزات",
        title: "تفاصيل الحجز",
        tabStatus: "الحالة",
        tabs: { upcoming: "قادمة", completed: "مكتملة", canceled: "ملغاة" },
      },
    },
    profile: {
      title: "الملف الشخصي",
      subtitle: "إدارة حسابك وتفضيلاتك وراحة الرحلة",
      accountInfo: {
        title: "معلومات الحساب",
        hint: "بياناتك الشخصية وتفضيلاتك",
        name: "الاسم",
        lastName: "اسم العائلة",
        email: "البريد",
        phone: "الهاتف",
        currency: "العملة",
        save: "حفظ",
      },
      notifications: {
        title: "الإشعارات",
        hint: "كيف نتواصل معك بخصوص رحلاتك",
        email: "البريد",
        sms: "رسائل",
        push: "إشعار",
        save: "حفظ",
      },
      rideComfort: {
        title: "راحة الرحلة",
        hint: "تُطبَّق هذه التفضيلات افتراضياً على كل حجز.",
        cabinTemp: "درجة حرارة المقصورة",
        driverChat: "حديث السائق",
        options: {
          cold: "بارد",
          warm: "دافئ",
          off: "إيقاف",
          noPreference: "بدون تفضيل",
          talkative: "ثرثار",
          quiet: "هادئ",
        },
      },
      currencies: { eur: "يورو €", usd: "دولار $", gbp: "جنيه £" },
      deleteAccount: {
        title: "حذف حسابك وبياناتك الشخصية",
        warning: "هذا الإجراء لا يمكن التراجع عنه. الرحلات المستقبلية لن تُلغى ولن تتمكن من الوصول إليها.",
        button: "حذف الحساب",
        confirm: "هل أنت متأكد من حذف حسابك؟ لا يمكن التراجع.",
      },
    },
  }),
  de: accountBlock({
    nav: { bookings: "Buchungen", savedTours: "Gespeicherte Touren", profile: "Profil" },
    savedTours: {
      title: "Gespeicherte Touren",
      subtitle: "Touren, die Sie beim Stöbern mit dem Herz gespeichert haben.",
      empty: "Noch keine Touren gespeichert. Touren durchsuchen und nach Anmeldung auf das Herz tippen.",
      browseTours: "Touren entdecken",
    },
    bookings: {
      tabs: { upcoming: "Bevorstehend", completed: "Abgeschlossen", canceled: "Storniert" },
      searchPlaceholder: "Suche nach Abholung, Ziel, Passagieren…",
      searchButton: "Suchen",
      datePlaceholder: "Nach Datumsbereich suchen",
      dateRangeHint: "Start- und Enddatum wählen",
      clearDateRange: "Datum löschen",
      title: "Buchungen",
      showLabel: "Anzeigen:",
      sortLabel: "Sortieren:",
      pageSizes: { "10": "10 pro Seite", "20": "20 pro Seite", "30": "30 pro Seite", "50": "50 pro Seite" },
      sortOptions: { upcomingFirst: "Nächste zuerst", oldestFirst: "Älteste zuerst" },
      productFilter: { groupLabel: "Buchungstyp", all: "Alle", travel: "Transfer", tour: "Tour" },
      emptyTitle: "Keine Buchungen",
      emptyHint: "Filter prüfen oder später erneut versuchen.",
      emptyHelp: "Wenn Ihre Reservierungen fehlen, kontaktieren Sie uns.",
      reportBug: "Fehler melden",
      ctaTravel: {
        eyebrow: "Fahrt buchen",
        title: "Privaten Transfer benötigt?",
        body: "Flughafen, Stadt und Stundenfahrten — Festpreise und sofortige Bestätigung.",
        button: "Transfer buchen",
      },
      ctaTour: {
        eyebrow: "Touren entdecken",
        title: "Planen Sie Ihr nächstes Erlebnis",
        body: "Tagesausflüge, Sightseeing und Skip-the-Line weltweit.",
        button: "Touren durchsuchen",
      },
      list: {
        reference: "Referenz",
        pickup: "Abholung",
        destination: "Ziel",
        passengers: "Passagiere",
        vehicle: "Fahrzeug",
        tourTitle: "Tour",
        tourLocation: "Ort",
        tourCategory: "Kategorie",
        guests: "Gäste",
        viewDetails: "Details anzeigen",
      },
      detail: {
        backToBookings: "Zurück zu Buchungen",
        title: "Buchungsdetails",
        tabStatus: "Status",
        tabs: { upcoming: "Bevorstehend", completed: "Abgeschlossen", canceled: "Storniert" },
      },
    },
    profile: {
      title: "Profil",
      subtitle: "Konto, Einstellungen und Fahrkomfort verwalten",
      accountInfo: {
        title: "Kontoinformationen",
        hint: "Persönliche Daten und Einstellungen",
        name: "Vorname",
        lastName: "Nachname",
        email: "E-Mail",
        phone: "Telefon",
        currency: "Währung",
        save: "SPEICHERN",
      },
      notifications: {
        title: "Benachrichtigungen",
        hint: "Wie wir Sie zu Ihren Fahrten erreichen",
        email: "E-Mail",
        sms: "SMS",
        push: "Push",
        save: "SPEICHERN",
      },
      rideComfort: {
        title: "Fahrkomfort",
        hint: "Diese Einstellungen gelten standardmäßig für jede Buchung.",
        cabinTemp: "Innentemperatur",
        driverChat: "Gespräch mit dem Fahrer",
        options: {
          cold: "Kalt",
          warm: "Warm",
          off: "Aus",
          noPreference: "Keine Präferenz",
          talkative: "Gesprächig",
          quiet: "Ruhig",
        },
      },
      currencies: { eur: "Euro €", usd: "US-Dollar $", gbp: "Pfund £" },
      deleteAccount: {
        title: "Konto und personenbezogene Daten löschen",
        warning:
          "Diese Aktion ist unwiderruflich. Künftige Fahrten werden nicht storniert und sind danach nicht mehr zugänglich.",
        button: "Konto löschen",
        confirm: "Konto wirklich löschen? Dies kann nicht rückgängig gemacht werden.",
      },
    },
  }),
  es: accountBlock({
    nav: { bookings: "Reservas", savedTours: "Tours guardados", profile: "Perfil" },
    savedTours: {
      title: "Tours guardados",
      subtitle: "Tours que guardaste con el corazón al explorar.",
      empty: "Aún no has guardado tours. Explora y pulsa el corazón tras iniciar sesión.",
      browseTours: "Explorar tours",
    },
    bookings: {
      tabs: { upcoming: "Próximas", completed: "Completadas", canceled: "Canceladas" },
      searchPlaceholder: "Buscar por recogida, destino, pasajeros…",
      searchButton: "Buscar",
      datePlaceholder: "Buscar por rango de fechas",
      dateRangeHint: "Selecciona fecha de inicio y fin",
      clearDateRange: "Borrar fechas",
      title: "Reservas",
      showLabel: "Mostrar:",
      sortLabel: "Ordenar:",
      pageSizes: { "10": "10 por página", "20": "20 por página", "30": "30 por página", "50": "50 por página" },
      sortOptions: { upcomingFirst: "Próximas primero", oldestFirst: "Más antiguas" },
      productFilter: { groupLabel: "Tipo de reserva", all: "Todo", travel: "Transfer", tour: "Tour" },
      emptyTitle: "No hay reservas",
      emptyHint: "Revisa los filtros o inténtalo más tarde.",
      emptyHelp: "Si no ves tus reservas, avísanos.",
      reportBug: "Informar de un error",
      ctaTravel: {
        eyebrow: "Reserva tu traslado",
        title: "¿Necesitas un transfer privado?",
        body: "Aeropuerto, ciudad y chófer por horas — precio fijo y confirmación al instante.",
        button: "Reservar transfer",
      },
      ctaTour: {
        eyebrow: "Explorar tours",
        title: "Planifica tu próxima experiencia",
        body: "Excursiones, sightseeing y entradas sin colas en todo el mundo.",
        button: "Ver tours",
      },
      list: {
        reference: "Referencia",
        pickup: "Recogida",
        destination: "Destino",
        passengers: "Pasajeros",
        vehicle: "Vehículo",
        tourTitle: "Tour",
        tourLocation: "Ubicación",
        tourCategory: "Categoría",
        guests: "Huéspedes",
        viewDetails: "Ver detalles",
      },
      detail: {
        backToBookings: "Volver a reservas",
        title: "Detalles de la reserva",
        tabStatus: "Estado",
        tabs: { upcoming: "Próxima", completed: "Completada", canceled: "Cancelada" },
      },
    },
    profile: {
      title: "Perfil",
      subtitle: "Gestiona tu cuenta, preferencias y confort en el viaje",
      accountInfo: {
        title: "Información de la cuenta",
        hint: "Datos personales y preferencias",
        name: "Nombre",
        lastName: "Apellidos",
        email: "Correo",
        phone: "Teléfono",
        currency: "Moneda",
        save: "GUARDAR",
      },
      notifications: {
        title: "Notificaciones",
        hint: "Cómo te contactamos sobre tus viajes",
        email: "Correo",
        sms: "SMS",
        push: "Push",
        save: "GUARDAR",
      },
      rideComfort: {
        title: "Confort del viaje",
        hint: "Estas preferencias se aplican por defecto a cada reserva.",
        cabinTemp: "Temperatura del habitáculo",
        driverChat: "Conversación con el conductor",
        options: {
          cold: "Frío",
          warm: "Cálido",
          off: "Apagado",
          noPreference: "Sin preferencia",
          talkative: "Conversador",
          quiet: "Silencioso",
        },
      },
      currencies: { eur: "Euro €", usd: "Dólar US $", gbp: "Libra £" },
      deleteAccount: {
        title: "Eliminar tu cuenta y datos personales",
        warning:
          "Esta acción no se puede deshacer. Los viajes futuros no se cancelarán y ya no tendrás acceso.",
        button: "Eliminar cuenta",
        confirm: "¿Seguro que quieres eliminar tu cuenta? No se puede deshacer.",
      },
    },
  }),
  it: accountBlock({
    nav: { bookings: "Prenotazioni", savedTours: "Tour salvati", profile: "Profilo" },
    savedTours: {
      title: "Tour salvati",
      subtitle: "Tour salvati con il cuore mentre esploravi.",
      empty: "Non hai ancora salvato tour. Sfoglia i tour e tocca il cuore dopo l'accesso.",
      browseTours: "Sfoglia tour",
    },
    bookings: {
      tabs: { upcoming: "In arrivo", completed: "Completate", canceled: "Annullate" },
      searchPlaceholder: "Cerca per ritiro, destinazione, passeggeri…",
      searchButton: "Cerca",
      datePlaceholder: "Cerca per intervallo di date",
      dateRangeHint: "Seleziona data inizio e fine",
      clearDateRange: "Cancella date",
      title: "Prenotazioni",
      showLabel: "Mostra:",
      sortLabel: "Ordina:",
      pageSizes: { "10": "10 per pagina", "20": "20 per pagina", "30": "30 per pagina", "50": "50 per pagina" },
      sortOptions: { upcomingFirst: "Prossime prima", oldestFirst: "Più vecchie" },
      productFilter: { groupLabel: "Tipo prenotazione", all: "Tutti", travel: "Transfer", tour: "Tour" },
      emptyTitle: "Nessuna prenotazione",
      emptyHint: "Controlla i filtri o riprova più tardi.",
      emptyHelp: "Se non vedi le prenotazioni, contattaci.",
      reportBug: "Segnala un bug",
      ctaTravel: {
        eyebrow: "Prenota il transfer",
        title: "Serve un transfer privato?",
        body: "Aeroporto, città e autista a ore — prezzo fisso e conferma immediata.",
        button: "Prenota transfer",
      },
      ctaTour: {
        eyebrow: "Esplora tour",
        title: "Pianifica la prossima esperienza",
        body: "Gite, sightseeing e biglietti salta-fila in tutto il mondo.",
        button: "Sfoglia tour",
      },
      list: {
        reference: "Riferimento",
        pickup: "Ritiro",
        destination: "Destinazione",
        passengers: "Passeggeri",
        vehicle: "Veicolo",
        tourTitle: "Tour",
        tourLocation: "Luogo",
        tourCategory: "Categoria",
        guests: "Ospiti",
        viewDetails: "Vedi dettagli",
      },
      detail: {
        backToBookings: "Torna alle prenotazioni",
        title: "Dettagli prenotazione",
        tabStatus: "Stato",
        tabs: { upcoming: "In arrivo", completed: "Completata", canceled: "Annullata" },
      },
    },
    profile: {
      title: "Profilo",
      subtitle: "Gestisci account, preferenze e comfort di viaggio",
      accountInfo: {
        title: "Informazioni account",
        hint: "Dati personali e preferenze",
        name: "Nome",
        lastName: "Cognome",
        email: "Email",
        phone: "Telefono",
        currency: "Valuta",
        save: "SALVA",
      },
      notifications: {
        title: "Notifiche",
        hint: "Come ti contattiamo sui tuoi viaggi",
        email: "Email",
        sms: "SMS",
        push: "Push",
        save: "SALVA",
      },
      rideComfort: {
        title: "Comfort di viaggio",
        hint: "Queste preferenze si applicano di default a ogni prenotazione.",
        cabinTemp: "Temperatura abitacolo",
        driverChat: "Conversazione con l'autista",
        options: {
          cold: "Freddo",
          warm: "Caldo",
          off: "Off",
          noPreference: "Nessuna preferenza",
          talkative: "Loquace",
          quiet: "Silenzioso",
        },
      },
      currencies: { eur: "Euro €", usd: "Dollaro US $", gbp: "Sterlina £" },
      deleteAccount: {
        title: "Elimina account e dati personali",
        warning:
          "Azione irreversibile. I viaggi futuri non saranno annullati e non avrai più accesso.",
        button: "Elimina account",
        confirm: "Eliminare definitivamente l'account? Non si può annullare.",
      },
    },
  }),
  zh: accountBlock({
    nav: { bookings: "订单", savedTours: "收藏行程", profile: "个人资料" },
    savedTours: {
      title: "收藏行程",
      subtitle: "浏览行程时点击心形保存的 tour。",
      empty: "尚未收藏任何行程。登录后浏览并点击心形即可保存。",
      browseTours: "浏览行程",
    },
    bookings: {
      tabs: { upcoming: "即将到来", completed: "已完成", canceled: "已取消" },
      searchPlaceholder: "按上车点、目的地、人数搜索…",
      searchButton: "搜索",
      datePlaceholder: "按日期范围搜索",
      dateRangeHint: "选择开始和结束日期",
      clearDateRange: "清除日期",
      title: "订单",
      showLabel: "显示：",
      sortLabel: "排序：",
      pageSizes: { "10": "每页 10 条", "20": "每页 20 条", "30": "每页 30 条", "50": "每页 50 条" },
      sortOptions: { upcomingFirst: "最近优先", oldestFirst: "最早优先" },
      productFilter: { groupLabel: "订单类型", all: "全部", travel: "接送", tour: "行程" },
      emptyTitle: "未找到订单",
      emptyHint: "请检查筛选条件或稍后再试。",
      emptyHelp: "若看不到预订，请联系我们。",
      reportBug: "报告问题",
      ctaTravel: {
        eyebrow: "预订用车",
        title: "需要私人接送？",
        body: "机场接送、市内用车和包车 — 固定价格，即时确认。",
        button: "预订接送",
      },
      ctaTour: {
        eyebrow: "探索行程",
        title: "规划下一次体验",
        body: "一日游、观光和全球免排队门票。",
        button: "浏览行程",
      },
      list: {
        reference: "参考号",
        pickup: "上车点",
        destination: "目的地",
        passengers: "乘客",
        vehicle: "车型",
        tourTitle: "行程",
        tourLocation: "地点",
        tourCategory: "类别",
        guests: "人数",
        viewDetails: "查看详情",
      },
      detail: {
        backToBookings: "返回订单",
        title: "订单详情",
        tabStatus: "状态",
        tabs: { upcoming: "即将到来", completed: "已完成", canceled: "已取消" },
      },
    },
    profile: {
      title: "个人资料",
      subtitle: "管理账户、偏好和乘车舒适度",
      accountInfo: {
        title: "账户信息",
        hint: "个人资料与偏好",
        name: "名",
        lastName: "姓",
        email: "邮箱",
        phone: "电话",
        currency: "货币",
        save: "保存",
      },
      notifications: {
        title: "通知",
        hint: "我们如何就您的行程联系您",
        email: "邮件",
        sms: "短信",
        push: "推送",
        save: "保存",
      },
      rideComfort: {
        title: "乘车舒适",
        hint: "这些偏好会默认应用于每次预订。",
        cabinTemp: "车内温度",
        driverChat: "与司机交流",
        options: {
          cold: "偏冷",
          warm: "偏暖",
          off: "关闭",
          noPreference: "无偏好",
          talkative: "健谈",
          quiet: "安静",
        },
      },
      currencies: { eur: "欧元 €", usd: "美元 $", gbp: "英镑 £" },
      deleteAccount: {
        title: "删除账户及个人数据",
        warning: "此操作不可撤销。未来行程不会因此取消，但您将无法再访问。",
        button: "删除账户",
        confirm: "确定删除账户？此操作无法恢复。",
      },
    },
  }),
};

function authPatch(strings: {
  backHome: string;
  loginTitle: string;
  loginSub: string;
  signIn: string;
  signOut: string;
  register: string;
  myProfile: string;
  bookings: string;
  dashboard: string;
}): Patch {
  return {
    auth: {
      backHome: strings.backHome,
      login: {
        welcomeTitle: strings.loginTitle,
        welcomeSubtitle: strings.loginSub,
        submit: strings.signIn,
        registerLink: strings.register,
      },
      session: {
        signOut: strings.signOut,
        myProfile: strings.myProfile,
        bookings: strings.bookings,
        dashboard: strings.dashboard,
      },
    },
  } as Patch;
}

const authStrings = {
  fr: {
    backHome: "Retour à l'accueil",
    loginTitle: "Bon retour.",
    loginSub: "Connectez-vous à votre compte.",
    signIn: "Se connecter",
    signOut: "Se déconnecter",
    register: "S'inscrire",
    myProfile: "Mon profil",
    bookings: "Réservations",
    dashboard: "Tableau de bord",
  },
  ar: {
    backHome: "العودة للرئيسية",
    loginTitle: "مرحباً بعودتك.",
    loginSub: "سجّل الدخول إلى حسابك.",
    signIn: "تسجيل الدخول",
    signOut: "تسجيل الخروج",
    register: "إنشاء حساب",
    myProfile: "ملفي",
    bookings: "الحجوزات",
    dashboard: "لوحة التحكم",
  },
  de: {
    backHome: "Zur Startseite",
    loginTitle: "Willkommen zurück.",
    loginSub: "Melden Sie sich in Ihrem Konto an.",
    signIn: "Anmelden",
    signOut: "Abmelden",
    register: "Registrieren",
    myProfile: "Mein Profil",
    bookings: "Buchungen",
    dashboard: "Dashboard",
  },
  es: {
    backHome: "Volver al inicio",
    loginTitle: "Bienvenido de nuevo.",
    loginSub: "Inicia sesión en tu cuenta.",
    signIn: "Iniciar sesión",
    signOut: "Cerrar sesión",
    register: "Registrarse",
    myProfile: "Mi perfil",
    bookings: "Reservas",
    dashboard: "Panel de control",
  },
  it: {
    backHome: "Torna alla home",
    loginTitle: "Bentornato.",
    loginSub: "Accedi al tuo account.",
    signIn: "Accedi",
    signOut: "Esci",
    register: "Registrati",
    myProfile: "Il mio profilo",
    bookings: "Prenotazioni",
    dashboard: "Pannello di controllo",
  },
  zh: {
    backHome: "返回首页",
    loginTitle: "欢迎回来。",
    loginSub: "登录您的账户。",
    signIn: "登录",
    signOut: "退出登录",
    register: "注册",
    myProfile: "我的资料",
    bookings: "订单",
    dashboard: "管理后台",
  },
} as const;

function tourPagePatch(title: string, backToTours: string, lang: keyof typeof tourTitles): Patch {
  const copy = tourListingLocaleCopy(lang);
  const detailBundle = tourDetailLocaleCopy(lang);
  const { bookingUi: _bookingUi, ...detail } = detailBundle;
  return {
    tourPage: {
      title,
      listing: (copy?.listing ?? {}) as Dictionary["tourPage"]["listing"],
      filters: (copy?.filters ?? {}) as Dictionary["tourPage"]["filters"],
      fields: (copy?.fields ?? {}) as Dictionary["tourPage"]["fields"],
      sortOptions: (copy?.sortOptions ?? {}) as Dictionary["tourPage"]["sortOptions"],
      detail: {
        ...detail,
        backToTours,
      } as Dictionary["tourPage"]["detail"],
      checkout: tourCheckoutLocaleCopy(lang),
    },
  } as Patch;
}

const tourTitles = {
  fr: { title: "Tours", back: "Retour à tous les tours" },
  ar: { title: "الجولات", back: "العودة إلى كل الجولات" },
  de: { title: "Touren", back: "Zurück zu allen Touren" },
  es: { title: "Tours", back: "Volver a todos los tours" },
  it: { title: "Tour", back: "Torna a tutti i tour" },
  zh: { title: "行程", back: "返回全部行程" },
} as const;

export function mergeLocaleOverrides(
  lang: keyof typeof accountAuthTourOverrides,
): Patch {
  return deepMergePatches(
    accountAuthTourOverrides[lang],
    authPatch(authStrings[lang]),
    tourPagePatch(tourTitles[lang].title, tourTitles[lang].back, lang),
  );
}

function deepMergePatches(...patches: Patch[]): Patch {
  let out: Patch = {};
  for (const p of patches) {
    out = deepMerge(out, p) as Patch;
  }
  return out;
}

function deepMerge<T extends Record<string, unknown>>(base: T, patch: Partial<T>): T {
  const result = { ...base };
  for (const key of Object.keys(patch) as (keyof T)[]) {
    const patchVal = patch[key];
    if (patchVal === undefined) continue;
    const baseVal = base[key];
    if (
      typeof patchVal === "object" &&
      patchVal !== null &&
      !Array.isArray(patchVal) &&
      typeof baseVal === "object" &&
      baseVal !== null &&
      !Array.isArray(baseVal)
    ) {
      result[key] = deepMerge(baseVal as Record<string, unknown>, patchVal as Record<string, unknown>) as T[keyof T];
    } else {
      result[key] = patchVal as T[keyof T];
    }
  }
  return result;
}
