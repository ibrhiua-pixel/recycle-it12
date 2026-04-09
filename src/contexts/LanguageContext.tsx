import React, { createContext, useContext, useState, useEffect } from "react";

type Language = "en" | "ar" | "fr" | "es";

interface Translations {
  [key: string]: {
    [lang in Language]: string;
  };
}

const translations: Translations = {
  settings: { en: "Settings", ar: "الإعدادات", fr: "Paramètres", es: "Ajustes" },
  profile: { en: "Profile", ar: "الملف الشخصي", fr: "Profil", es: "Perfil" },
  preferences: { en: "Preferences", ar: "التفضيلات", fr: "Préférences", es: "Preferencias" },
  darkMode: { en: "Dark Mode", ar: "الوضع الداكن", fr: "Mode Sombre", es: "Modo Oscuro" },
  language: { en: "Language", ar: "اللغة", fr: "Langue", es: "Idioma" },
  saveChanges: { en: "Save Changes", ar: "حفظ التغييرات", fr: "Sauvegarder", es: "Guardar Cambios" },
  fullName: { en: "Full Name", ar: "الاسم الكامل", fr: "Nom Complet", es: "Nombre Completo" },
  phoneNumber: { en: "Phone Number", ar: "رقم الهاتف", fr: "Numéro de Téléphone", es: "Número de Teléfono" },
  privacy: { en: "Privacy & Security", ar: "الخصوصية والأمان", fr: "Confidentialité", es: "Privacidad" },
  help: { en: "Help & Support", ar: "المساعدة والدعم", fr: "Aide", es: "Ayuda" },
  deleteAccount: { en: "Delete Account", ar: "حذف الحساب", fr: "Supprimer le compte", es: "Eliminar Cuenta" },
  scanItem: { en: "Scan Item", ar: "مسح العنصر", fr: "Scanner l'article", es: "Escanear Artículo" },
  marketplace: { en: "Marketplace", ar: "السوق", fr: "Marché", es: "Mercado" },
  home: { en: "Home", ar: "الرئيسية", fr: "Accueil", es: "Inicio" },
  learn: { en: "Learn", ar: "تعلم", fr: "Apprendre", es: "Aprender" },
  upload: { en: "Upload", ar: "رفع", fr: "Télécharger", es: "Subir" },
  profile_tab: { en: "Profile", ar: "الملف الشخصي", fr: "Profil", es: "Perfil" },
  goodMorning: { en: "Good morning", ar: "صباح الخير", fr: "Bon matin", es: "Buenos días" },
  goodAfternoon: { en: "Good afternoon", ar: "مساء الخير", fr: "Bon après-midi", es: "Buenas tardes" },
  goodEvening: { en: "Good evening", ar: "مساء الخير", fr: "Bonsoir", es: "Buenas noches" },
  categories: { en: "Categories", ar: "الفئات", fr: "Catégories", es: "Categorías" },
  marketTrends: { en: "Market Trends", ar: "اتجاهات السوق", fr: "Tendances du marché", es: "Tendencias del Mercado" },
  viewAll: { en: "View All", ar: "عرض الكل", fr: "Voir tout", es: "Ver Todo" },
  yourImpact: { en: "Your Impact", ar: "تأثيرك", fr: "Votre impact", es: "Tu Impacto" },
  proTips: { en: "Pro Tips", ar: "نصائح الخبراء", fr: "Conseils de pro", es: "Consejos Pro" },
  scanNow: { en: "Scan Now", ar: "امسح الآن", fr: "Scanner maintenant", es: "Escanear Ahora" },
  recyclableScanner: { en: "Recyclable Scanner", ar: "ماسح المواد القابلة للتدوير", fr: "Scanner de recyclables", es: "Escáner de Reciclables" },
  scanInstructions: { 
    en: "Take a photo or upload an image of any recyclable item to get real-time insights.", 
    ar: "التقط صورة أو ارفع صورة لأي مادة قابلة للتدوير للحصول على معلومات فورية.", 
    fr: "Prenez une photo ou téléchargez une image de tout article recyclable pour obtenir des informations en temps réel.", 
    es: "Toma una foto o sube una imagen de cualquier artículo reciclable para obtener información en tiempo real." 
  },
  analyzing: { en: "Analyzing...", ar: "جاري التحليل...", fr: "Analyse en cours...", es: "Analizando..." },
  scanAnother: { en: "Scan Another Item", ar: "مسح عنصر آخر", fr: "Scanner un autre article", es: "Escanear Otro Artículo" },
  marketTrendsTitle: { en: "Market Trends", ar: "اتجاهات السوق", fr: "Tendances du marché", es: "Tendencias del Mercado" },
  searchPlaceholder: { en: "Search materials or categories...", ar: "ابحث عن المواد أو الفئات...", fr: "Rechercher des matériaux ou des categorías...", es: "Buscar materiales o categorías..." },
  currentPrice: { en: "Current Price", ar: "السعر الحالي", fr: "Prix actuel", es: "Precio Actual" },
  priceHistory: { en: "Price History", ar: "تاريخ الأسعار", fr: "Historique des prix", es: "Historial de Precios" },
  findBuyers: { en: "Find Buyers for this Item", ar: "ابحث عن مشترين لهذا العنصر", fr: "Trouver des acheteurs pour cet article", es: "Encontrar Compradores para este Artículo" },
  marketplaceTitle: { en: "Marketplace", ar: "السوق", fr: "Marché", es: "Mercado" },
  buy: { en: "Buy", ar: "شراء", fr: "Acheter", es: "Comprar" },
  sell: { en: "Sell", ar: "بيع", fr: "Vendre", es: "Vender" },
  trade: { en: "Trade", ar: "مقايضة", fr: "Échanger", es: "Intercambiar" },
  searchItems: { en: "Search items...", ar: "ابحث عن العناصر...", fr: "Rechercher des articles...", es: "Buscar artículos..." },
  noListings: { en: "No listings found in this category.", ar: "لم يتم العثور على قوائم في هذه الفئة.", fr: "Aucune annonce trouvée dans cette catégorie.", es: "No se encontraron listados en esta categoría." },
  newListing: { en: "New Listing", ar: "قائمة جديدة", fr: "Nouvelle annonce", es: "Nuevo Listado" },
  itemPhoto: { en: "Item Photo", ar: "صورة العنصر", fr: "Photo de l'article", es: "Foto del Artículo" },
  choosePhoto: { en: "Choose Photo", ar: "اختر صورة", fr: "Choisir une photo", es: "Elegir Foto" },
  itemName: { en: "Item Name", ar: "اسم العنصر", fr: "Nom de l'article", es: "Nombre del Artículo" },
  quantityKg: { en: "Quantity (kg)", ar: "الكمية (كجم)", fr: "Quantité (kg)", es: "Cantidad (kg)" },
  priceUsd: { en: "Price ($)", ar: "السعر ($)", fr: "Prix ($)", es: "Precio ($)" },
  postListing: { en: "Post Listing", ar: "نشر القائمة", fr: "Publier l'annonce", es: "Publicar Listado" },
  details: { en: "Details", ar: "تفاصيل", fr: "Détails", es: "Detalles" },
  profileTitle: { en: "Profile", ar: "الملف الشخصي", fr: "Profil", es: "Perfil" },
  listings: { en: "Listings", ar: "القوائم", fr: "Annonces", es: "Listados" },
  rank: { en: "Rank", ar: "الرتبة", fr: "Rang", es: "Rango" },
  status: { en: "Status", ar: "الحالة", fr: "Statut", es: "Estado" },
  logout: { en: "Logout", ar: "تسجيل الخروج", fr: "Déconnexion", es: "Cerrar Sesión" },
  account: { en: "Account", ar: "الحساب", fr: "Compte", es: "Cuenta" },
  authNotice: { en: "If Google Login fails with a 'request-failed' error, please open the app in a New Tab using the button in the top right. Browser security often blocks auth popups inside iframes.", ar: "إذا فشل تسجيل الدخول عبر Google مع ظهور خطأ 'فشل الطلب'، يرجى فتح التطبيق في علامة تبويب جديدة باستخدام الزر الموجود في أعلى اليمين. غالبًا ما تحظر أمان المتصفح النوافذ المنبثقة للمصادقة داخل إطارات iframe.", fr: "Si la connexion Google échoue avec une erreur 'request-failed', veuillez ouvrir l'application dans un nouvel onglet à l'aide du bouton en haut à droite. La sécurité du navigateur bloque souvent les fenêtres contextuelles d'authentification dans les iframes.", es: "Si el inicio de sesión de Google falla con un error de 'solicitud fallida', abra la aplicación en una nueva pestaña usando el botón en la parte superior derecha. La seguridad del navegador a menudo bloquea las ventanas emergentes de autenticación dentro de los iframes." },
  trade_tab: { en: "Trade", ar: "مقايضة", fr: "Échanger", es: "Intercambiar" },
  connect_tab: { en: "Connect", ar: "تواصل", fr: "Connecter", es: "Conectar" },
  chat_tab: { en: "Guide", ar: "دليل", fr: "Guide", es: "Guía" },
  challenges: { en: "Challenges", ar: "التحديات", fr: "Défis", es: "Desafíos" },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem("app-language") as Language) || "en";
  });

  useEffect(() => {
    localStorage.setItem("app-language", language);
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = language;
  }, [language]);

  const t = (key: string) => {
    return translations[key]?.[language] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
