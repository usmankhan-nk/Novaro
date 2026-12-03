export type OrderPlatform = 'whatsapp' | 'instagram';

export interface StoreSettings {
  brandName: string;
  tagline: string;
  orderPlatform: OrderPlatform;
  whatsappNumber: string; // local or international, stored as entered by admin
  instagramUsername: string;
  instagramUrl: string;
  contactEmail: string;
  supportPhone: string;
  currency: string; // e.g. "PKR"
  deliveryCharge: number; // e.g. 250
  freeDeliveryThreshold: number; // e.g. 10000
  storeAddress: string;
  city: string;
  country: string;
  promoText: string;
  showFeaturedSection: boolean;
  showCategoriesSection: boolean;
  showNewArrivalsSection: boolean;
  showBestsellersSection: boolean;
  showInstagramSection: boolean;
  featuredProductIds: string[];
  aboutHeroTitle: string;
  aboutHeroSubtitle: string;
  aboutStoryTitle: string;
  aboutStoryParagraphOne: string;
  aboutStoryParagraphTwo: string;
  aboutMissionText: string;
  aboutVisionText: string;
  contactIntro: string;
}
