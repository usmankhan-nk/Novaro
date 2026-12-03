import { StoreSettings } from '@/types/settings';

export const DEFAULT_STORE_CONFIG: StoreSettings = {
  brandName: 'NOVARO',
  tagline: 'STEP INTO YOUR IDENTITY',
  orderPlatform: 'whatsapp',
  whatsappNumber: '03122941385',
  instagramUsername: 'novaro.pk',
  instagramUrl: 'https://www.instagram.com/novaro.pk/',
  contactEmail: 'Novaroshoes@gmail.com',
  supportPhone: '+92 312 2941385',
  currency: 'PKR',
  deliveryCharge: 250,
  freeDeliveryThreshold: 7500,
  storeAddress: 'Main Boulevard, Gulberg III',
  city: 'Lahore',
  country: 'Pakistan',
  promoText: 'Complimentary nationwide delivery on orders above PKR 7,500',
  showFeaturedSection: true,
  showCategoriesSection: true,
  showNewArrivalsSection: true,
  showBestsellersSection: true,
  showInstagramSection: true,
  featuredProductIds: [],
  aboutHeroTitle: 'Crafting The Armor\nFor Your Ambition.',
  aboutHeroSubtitle:
    'We believe that every stride you make communicates your standard. NOVARO creates footwear that demands attention without saying a word.',
  aboutStoryTitle: 'Defying Fast Fashion With Perpetual Silhouettes.',
  aboutStoryParagraphOne:
    'In an era dominated by transient trends and disposable mass production, NOVARO champions intentional design. We design each shoe as a self-contained sculpture, honoring traditional bespoke cordwaining while fearlessly adopting industrial and architectural lines.',
  aboutStoryParagraphTwo:
    'Our workshop in Pakistan brings together multi-generational cobblers who treat leather with reverence. By combining this artisanal legacy with rigorous modern inspection standards, each pair delivers exceptional durability, comfort, and an unmistakable silhouette.',
  aboutMissionText:
    'To pioneer a new era of Pakistani footwear architecture where relentless material standard, anatomical comfort, and futuristic aesthetics merge into an undeniable statement of personal identity.',
  aboutVisionText:
    'To establish NOVARO as an internationally recognized luxury footwear house rooted in Pakistan, proving that world-class craftsmanship and avant-garde silhouette design thrive in South Asia.',
  contactIntro:
    'For bespoke sizing inquiries, urgent order assistance, or wholesale partnerships, our private concierge team is at your command.',
};

export const OFFICIAL_CONTACT_DETAILS = {
  whatsappNumber: '03122941385',
  instagramUsername: 'novaro.pk',
  instagramUrl: 'https://www.instagram.com/novaro.pk/',
  contactEmail: 'Novaroshoes@gmail.com',
  supportPhone: '+92 312 2941385',
} as const;

export function withStoreDefaults(partial: Partial<StoreSettings> | null | undefined): StoreSettings {
  return normalizeStoreSettings({ ...DEFAULT_STORE_CONFIG, ...(partial || {}) }).settings;
}

export function normalizeStoreSettings(settings: StoreSettings): { settings: StoreSettings; changed: boolean } {
  const normalized: StoreSettings = { ...settings, ...OFFICIAL_CONTACT_DETAILS };
  const changed = (Object.keys(OFFICIAL_CONTACT_DETAILS) as Array<keyof typeof OFFICIAL_CONTACT_DETAILS>).some(
    (key) => settings[key] !== OFFICIAL_CONTACT_DETAILS[key]
  );
  return { settings: normalized, changed };
}
