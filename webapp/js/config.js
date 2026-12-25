/* ==========================================================================
   BiteDash Configuration (config.js)
   Centralized constants — easily switched from Demo localStorage mode
   to live Apache Tomcat Java Servlet API mode when backend is wired.
   ========================================================================== */

const APP_CONFIG = {
  brandName: "BiteDash",
  currency: "₹",
  taxRate: 0.05,            // 5% GST
  deliveryFee: 39,
  freeDeliveryAbove: 499,
  packagingFee: 15,
  // "auto" uses live Java Servlets on HTTP/HTTPS (Tomcat) and local demo mode on file://
  dataMode: "auto",
  apiBaseUrl: "/OnlineFoodOrderingSystem/api",
  defaultLocation: "Indiranagar, Bengaluru",
  savedLocations: [
    "Indiranagar, Bengaluru",
    "Koramangala 4th Block, Bengaluru",
    "Bandra West, Mumbai",
    "Connaught Place, New Delhi",
    "Jubilee Hills, Hyderabad",
    "Anna Nagar, Chennai"
  ],
  storageKeys: {
    user: "bitedash_current_user",
    users: "bitedash_users",
    cart: "bitedash_cart",
    orders: "bitedash_orders",
    addresses: "bitedash_addresses",
    restaurants: "bitedash_restaurants",
    location: "bitedash_location",
    coupon: "bitedash_applied_coupon"
  }
};
