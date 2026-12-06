/** Centralized configuration constants */
export const config = {
  /** Company contact details */
  whatsapp: {
    number: '+2348023392388',
    get link() {
      return `https://wa.me/${this.number.replace('+', '')}`
    },
    getEncodedMessage(text: string) {
      return encodeURIComponent(text)
    },
    getDeepLink(text: string) {
      return `${this.link}?text=${this.getEncodedMessage(text)}`
    },
  },

  /** Company details */
  company: {
    name: 'Empathon Autos',
    email: 'empathonautos@gmail.com',
    phone1: '+234 802 339 2388',
    phone2: '+234 810 383 2403',
    address: '123 Ajao Road, off Awolowo Way, Ikeja, Lagos',
    hours: 'Mon–Sat, 8:00 AM – 6:00 PM',
    website: 'https://www.emphatonautos.com',
    estYear: 2019,
    /** Google Maps deep link for the showroom address */
    get mapsLink() {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(this.address)}`
    },
  },

  /** SEO defaults */
  seo: {
    defaultTitle: 'Empathon Autos — Premium Vehicles, Nigeria',
    defaultDescription: 'Premium vehicle imports, pre-orders, and sales. Your trusted automotive partner in Lagos, Nigeria.',
    defaultImage: '/og-image.svg',
    siteUrl: 'https://www.emphatonautos.com',
  },

  /**
   * Social profiles. Only accounts we actually have are listed here — empty
   * entries are omitted from the footer, so a visitor never sees a dead button.
   * Add TikTok / X once the official handles are confirmed.
   */
  social: {
    instagram: 'https://www.instagram.com/empathonautos/',
    facebook: 'https://www.facebook.com/empathonautos',
    tiktok: '',
    x: '',
  },

  /** Rate limiting (ms) */
  rateLimit: {
    formSubmission: 2000, // 2 seconds between form submissions
  },
} as const
