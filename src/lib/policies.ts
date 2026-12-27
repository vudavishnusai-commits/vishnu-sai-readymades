import type { StoreSettings } from "./types";
import { isPlaceholderValue } from "./utils";

export type PolicySlug =
  | "terms-and-conditions"
  | "privacy-policy"
  | "return-exchange-policy"
  | "refund-policy"
  | "shipping-policy"
  | "cancellation-policy"
  | "cookie-policy"
  | "grievance-policy";

export type PolicyStatus = "draft" | "published";

export interface PolicyRecord {
  id: number | null;
  slug: PolicySlug;
  title: string;
  short_description: string;
  content: string;
  version: string;
  status: PolicyStatus;
  effective_date: string | null;
  requires_owner_review: boolean;
  updated_by: string | null;
  created_at: string | null;
  updated_at: string | null;
  source: "database" | "default_draft";
}

export interface PolicySettings {
  legal_business_name: string;
  gst_number: string;
  jurisdiction_city: string;
  return_window_days: number | null;
  exchange_window_days: number | null;
  refund_processing_days: string;
  grievance_officer_name: string;
  grievance_officer_designation: string;
  grievance_officer_email: string;
  grievance_officer_phone: string;
  grievance_ack_hours: number;
  grievance_resolution_days: number;
  updated_at: string | null;
}

export const DEFAULT_POLICY_SETTINGS: PolicySettings = {
  legal_business_name: "Vishnu Sai Readymades",
  gst_number: "",
  jurisdiction_city: "Ongole, Andhra Pradesh, India",
  return_window_days: null,
  exchange_window_days: null,
  refund_processing_days: "",
  grievance_officer_name: "",
  grievance_officer_designation: "",
  grievance_officer_email: "",
  grievance_officer_phone: "",
  grievance_ack_hours: 48,
  grievance_resolution_days: 30,
  updated_at: null,
};

export interface PolicyNavItem {
  slug: PolicySlug;
  title: string;
  shortTitle: string;
  group: "customer_service" | "legal";
  href: string;
}

export const POLICY_NAV_ITEMS: PolicyNavItem[] = [
  {
    slug: "return-exchange-policy",
    title: "Return and Exchange Policy",
    shortTitle: "Return & Exchange",
    group: "customer_service",
    href: "/return-exchange-policy",
  },
  {
    slug: "refund-policy",
    title: "Refund Policy",
    shortTitle: "Refund Policy",
    group: "customer_service",
    href: "/refund-policy",
  },
  {
    slug: "shipping-policy",
    title: "Shipping and Delivery Policy",
    shortTitle: "Shipping Policy",
    group: "customer_service",
    href: "/shipping-policy",
  },
  {
    slug: "cancellation-policy",
    title: "Cancellation Policy",
    shortTitle: "Cancellation Policy",
    group: "customer_service",
    href: "/cancellation-policy",
  },
  {
    slug: "terms-and-conditions",
    title: "Terms and Conditions",
    shortTitle: "Terms & Conditions",
    group: "legal",
    href: "/terms-and-conditions",
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    shortTitle: "Privacy Policy",
    group: "legal",
    href: "/privacy-policy",
  },
  {
    slug: "cookie-policy",
    title: "Cookie Policy",
    shortTitle: "Cookie Policy",
    group: "legal",
    href: "/cookie-policy",
  },
  {
    slug: "grievance-policy",
    title: "Contact and Grievance Policy",
    shortTitle: "Grievance Policy",
    group: "legal",
    href: "/grievance-policy",
  },
];

export const POLICY_SLUGS: PolicySlug[] = POLICY_NAV_ITEMS.map((i) => i.slug);

export function isPolicySlug(value: string): value is PolicySlug {
  return POLICY_SLUGS.includes(value as PolicySlug);
}

/**
 * Default policy drafts tailored strictly to Vishnu Sai Readymades' real catalog,
 * WhatsApp enquiry, and Ongole physical showroom model.
 * All defaults start as `draft` until reviewed, completed, and published by the store owner.
 */
export const DEFAULT_POLICY_TEMPLATES: Record<
  PolicySlug,
  { title: string; short_description: string; version: string; content: string }
> = {
  "terms-and-conditions": {
    title: "Terms and Conditions",
    short_description:
      "Rules governing catalogue browsing, member accounts, product listings, WhatsApp enquiries, and in-store visits at Vishnu Sai Readymades, Ongole.",
    version: "1.0",
    content: `## 1. Acceptance and Website Usage Rules
By accessing or using the **{{STORE_NAME}}** website ("Platform"), you agree to follow these Terms and Conditions and applicable laws of India. This website operates strictly as an **online product catalogue and showroom enquiry platform** for our retail clothing store located in {{CITY_STATE}}. Currently, the website does **not** process online payments, automated order checkout, or home delivery.

You may browse collections, search products, save items to your wishlist or enquiry bag, request styling suggestions, create a customer account, and initiate WhatsApp or phone enquiries for personal, non-commercial use.

## 2. Account Responsibilities
- You must provide accurate and current information when registering a customer account (by email or optional Google Sign-In).
- You are responsible for keeping your password confidential and for activity carried out through your signed-in account.
- You agree to notify us promptly if you suspect unauthorized access to your account.
- Repeated failed sign-in attempts may trigger temporary security lockouts, and inactive sessions expire automatically.
- Administrator access is strictly restricted to authorized store personnel.

## 3. Product Information
We make reasonable efforts to describe garments accurately, including category, listed fabric details, fit guidance, care instructions, and available sizes. Product details on the website are informational catalogue listings and should be confirmed with our showroom team at the time of purchase or enquiry. Where packaged garments are sold in-store, statutory declarations on the garment label (such as MRP, size, fabric, and manufacturer/packer details under applicable Legal Metrology rules) apply.

## 4. Pricing and Availability
- All prices shown on the Platform are listed in **Indian Rupees (INR / ₹)**.
- Final selling price, applicable taxes, active in-store discounts, and physical stock availability are confirmed at our showroom or via our store team before you complete a purchase.
- Placing an item in your wishlist or enquiry bag does **not** constitute a confirmed order, binding reservation, or sale contract.
- We reserve the right to correct genuine pricing, listing, or typographical errors before confirming any in-store sale.

## 5. Product Colour Variations
Photographs are captured to represent garments as faithfully as possible; however, **actual colours may vary slightly** from images displayed on your phone, tablet, or monitor due to lighting conditions, photography angles, and screen calibration settings. We encourage inspecting garments in person at our Ongole showroom before purchase.

## 6. Clothing Size Variations
Measurements and fit descriptions (such as Slim, Regular, Tailored, or Oversized) are general guidance only. Minor variations can occur between styles, brands, and fabric weaves. AI-assisted size suggestions, when used, are approximate estimates and do **not** guarantee an exact fit.

## 7. Intellectual Property Rights
All original branding, logo artwork, website layout, text, custom photography, and catalog content owned by or licensed to **{{LEGAL_BUSINESS_NAME}}** are protected under applicable Indian intellectual property laws. You may not copy, scrape, reproduce, republish, or use our brand assets or product photographs for commercial purposes without written permission.

## 8. Prohibited Activities
You agree not to:
- Attempt to gain unauthorized access to restricted pages, administrator endpoints, databases, or other customers' accounts.
- Submit false, abusive, spam, or harassing enquiries through WhatsApp, phone, or website forms.
- Upload malicious files, executable scripts, or unlawful content (including through visual search or account forms).
- Use automated bots or scrapers in a way that disrupts website availability or degrades performance for other visitors.
- Misrepresent your identity or impersonate another individual or our store.

## 9. WhatsApp Enquiry Rules
Clicking a WhatsApp button opens a pre-filled enquiry draft on WhatsApp addressed to our store contact number ({{WHATSAPP}}). Sending a WhatsApp message is optional and initiated solely by you. Messages and responses are subject to WhatsApp's own terms and privacy policy. Please do not share sensitive financial credentials (such as card numbers, CVVs, or OTPs) in enquiry chats.

## 10. Account Suspension and Termination
We may restrict or suspend accounts that violate these Terms, engage in abusive or fraudulent behaviour, or pose a security risk to the Platform or other customers. You may request account deletion at any time by contacting us through the Grievance and Support details listed below.

## 11. Limitation of Liability
To the extent permitted under applicable Indian law, **{{LEGAL_BUSINESS_NAME}}** is not liable for indirect, incidental, or consequential losses arising from temporary website downtime, third-party service interruptions (including WhatsApp, hosting, or Google Sign-In), screen-display colour differences, or reliance on non-binding catalogue stock indicators. Nothing in these Terms limits any non-waivable statutory rights you hold as a consumer under Indian law, including the **Consumer Protection Act, 2019**.

## 12. Governing Law and Jurisdiction
These Terms are governed by the laws of **India**. Subject to applicable consumer protection forum rights under Indian law, any disputes arising in connection with these Terms shall fall within the jurisdiction of the competent courts in **{{JURISDICTION}}**.

## 13. Updates to These Terms
We may revise these Terms when store services, features (such as future delivery or online payments), or legal requirements change. The updated version and effective date will be posted on this page.

## 14. Contact Information
- **Store / Legal Name:** {{LEGAL_BUSINESS_NAME}}
- **Address:** {{ADDRESS}}
- **Phone:** {{PHONE}}
- **WhatsApp:** {{WHATSAPP}}
- **Email:** {{EMAIL}}
- **Opening Hours:** {{OPENING_HOURS}}
- **GST Registration:** {{GST_NUMBER}}

> Legal Notice: This policy draft was prepared with consideration for the Consumer Protection Act, 2019, Consumer Protection (E-Commerce) Rules, 2020, and Legal Metrology requirements where applicable. It must be reviewed and confirmed by the store owner (and legal advisor if needed) before publication.`,
  },

  "privacy-policy": {
    title: "Privacy Policy",
    short_description:
      "Transparent summary of what customer data Vishnu Sai Readymades actually collects, how it is stored in Supabase, your DPDP Act rights, and how to delete your account.",
    version: "1.0",
    content: `## 1. Overview and Scope
This Privacy Policy explains how **{{LEGAL_BUSINESS_NAME}}** ("we", "our", "Store"), located in {{CITY_STATE}}, handles personal information when you browse our website, create an account, or send product enquiries. We prepare our practices with consideration for India's **Digital Personal Data Protection Act, 2023 (DPDP Act)** and applicable rules.

Because this website is a **catalogue and in-store enquiry platform**, we do **not** collect debit/credit card details, UPI PINs, bank account numbers, or shipping delivery addresses for online checkout.

## 2. Information We Actually Collect
We collect only the information required to operate the features you choose to use:
- **Account Information (Email Registration):** Your full name, email address, securely hashed password (managed by Supabase Auth — never stored in plain text), email verification status, and the date/version of your Terms and Privacy Policy acceptance.
- **Google Authentication Information (If Enabled and Chosen):** If you voluntarily choose "Continue with Google", we receive your basic Google profile information provided via OAuth — name, email address, and optional profile picture URL — strictly to sign you in and display your customer profile. Google login never grants administrator privileges.
- **Phone Number (Optional):** We do not require a phone number to register or browse. If you choose to contact us via WhatsApp, call our store directly, or optionally include a contact hint for a back-in-stock/price-drop alert, that number is used solely for the enquiry or requested alert.
- **Wishlist, Enquiry Bag, and Browsing Preferences:** On our website, your wishlist items, enquiry bag items, recent searches, product comparison list, and optional personalization history are stored **locally on your own browser/device** (` + "`localStorage`" + `). You can disable personalization or clear browsing history at any time.
- **Customer Enquiries:** When you click WhatsApp, phone, or store-visit enquiry buttons, we may record basic enquiry metadata (product name, selected size/colour, quantity, estimated price, enquiry type, and timestamp) so our store team can track popular styles and respond effectively.
- **Optional Wishlist Alerts:** Only when you are signed in and explicitly opt in with consent, we record your chosen product, alert type (back-in-stock or price-drop), and optional contact hint.
- **First-Party Usage Events:** We record lightweight, aggregated storefront metrics (page, product, or category view counts, general device type such as mobile/tablet/desktop, and search term counts) without advertising profiles or third-party ad tracking.
- **Visual Search Photos:** If you use Visual Product Search, uploaded images are validated and processed **strictly in memory** to match catalogue items and discarded immediately after processing — they are not saved to our database or storage.

## 3. How We Use Your Information
We use collected information strictly to:
- Authenticate your customer account and keep your session secure (including optional two-factor authentication).
- Respond to product enquiries, stock checks, size guidance, and showroom appointment requests.
- Send consented back-in-stock or price-drop alerts when requested.
- Display product recommendations and search results relevant to the store catalogue.
- Understand which categories, sizes, and colours shoppers look for most so we can improve showroom stock.
- Protect the website against abuse, spam, failed-login attacks, and unauthorized access.

We do **not** sell, rent, or trade your personal information to third parties or advertisers.

## 4. Supabase Data Storage
Account records, customer profiles (if configured), enquiry logs, consented wishlist alerts, catalogue products, and store policies are stored in **Supabase** (PostgreSQL database, Auth, and public Storage bucket for product photos), protected by Row Level Security (RLS) policies and server-side access controls.

## 5. Third-Party Service Providers
Our website relies on a minimal set of established infrastructure providers:
- **Supabase:** Authentication, PostgreSQL database, and product image storage.
- **Vercel:** Website hosting and edge/serverless request delivery.
- **Google:** Optional Google OAuth sign-in (only if enabled and selected by you) and Google Fonts for website typography.
- **WhatsApp (Meta):** Used strictly when you click an enquiry button to open a chat with our store; WhatsApp messages are governed by WhatsApp's own privacy policy.

## 6. Data Retention
- **Account data** is retained while your account remains active or until you request deletion.
- **Local browser storage** (wishlist, enquiry bag, recent searches, compare list) remains on your device until you remove items or clear browser data.
- **Visual search images** are discarded immediately after processing.
- **Enquiry and aggregated analytics logs** are kept for reasonable business recordkeeping and inventory planning, or deleted upon verified request where no legal retention obligation applies.

## 7. Your Privacy Rights
Subject to applicable Indian law (including the DPDP Act, 2023), you may request to:
- Access a summary of personal data associated with your account.
- Correct or update inaccurate profile details.
- Withdraw consent for optional alerts or personalization features at any time.
- Request deletion (erasure) of your customer account and associated personal records.
- Lodge a privacy grievance with our designated Grievance Officer.

## 8. Account Deletion Requests
To request deletion of your customer account and associated personal data, contact us by email at **{{EMAIL}}** or via phone/WhatsApp at **{{PHONE}}** from the registered email address (or with sufficient details to verify ownership). We will verify the request and process deletion within applicable statutory timelines, except for records required to be retained by law.

## 9. Data Protection Measures
We apply reasonable technical and organizational safeguards, including HTTPS encryption in transit, ` + "`HttpOnly`" + ` secure session cookies, password hashing managed by Supabase Auth, rate limiting, same-origin CSRF checks, role-based server authorization, and Row Level Security on database tables. No online system can guarantee absolute security, so we encourage using a strong unique password and signing out on shared devices.

## 10. Privacy Contact Information
- **Store / Data Fiduciary:** {{LEGAL_BUSINESS_NAME}}
- **Privacy & Support Email:** {{EMAIL}}
- **Phone / WhatsApp:** {{PHONE}} / {{WHATSAPP}}
- **Address:** {{ADDRESS}}
- **Grievance Officer:** {{GRIEVANCE_NAME}} ({{GRIEVANCE_EMAIL}})

> Legal Notice: This draft reflects the actual data flows verified in the Vishnu Sai Readymades codebase as of the version date above and is subject to store owner review and confirmation prior to publication.`,
  },

  "return-exchange-policy": {
    title: "Return and Exchange Policy",
    short_description:
      "Eligibility rules for in-store returns, size exchanges, damaged or defective garments, original tags and bills, and statutory consumer protections.",
    version: "1.0",
    content: `## 1. Current Retail Model
Purchases from **{{STORE_NAME}}** are completed **in person at our physical showroom in {{CITY_STATE}}**. Online ordering, automated return pickups, and courier returns are not currently offered through the website. All return and exchange requests are handled directly at our store counter.

## 2. Return Eligibility Window
- **Return Request Period:** {{RETURN_WINDOW}}
- **Exchange Request Period:** {{EXCHANGE_WINDOW}}

*If a return or exchange window is marked as pending configuration above, please confirm the active return/exchange period directly with our showroom team before completing your purchase or visit our store with your invoice.*

## 3. Exchange Eligibility and Size Exchanges
Eligible garments may be considered for exchange (for a different size, colour, or equivalent-value garment subject to stock availability at our showroom) when they meet the following conditions:
- Presented within the applicable exchange period stated at purchase / configured by the store.
- **Unused, unworn, and unwashed**, with no stains, odour, perfume, or signs of wear.
- **Original price tags, brand labels, and packaging** remain intact and attached.
- **Original purchase bill / invoice** is presented for verification.

If the requested size or style is temporarily out of stock, our showroom team will assist you with available alternatives or follow the Refund Policy where eligible.

## 4. Damaged Products, Manufacturing Defects, or Wrong Items
If you receive a garment that is **damaged at the time of sale**, has a **genuine manufacturing defect**, or is the **wrong product/size/colour** packed by our store team:
- Please contact us promptly on WhatsApp ({{WHATSAPP}}), by phone ({{PHONE}}), or visit our showroom with the garment and purchase bill.
- Our team will inspect the item at the store to verify the issue (normal wear and tear, accidental damage after sale, or improper washing/care is not a manufacturing defect).
- Verified damaged, defective, or wrong items will be prioritized for replacement, exchange, or refund in accordance with your statutory rights.

## 5. Change-of-Mind Requests
Requests based on change of mind, personal preference, or fit preference after leaving the store are subject to our active in-store return/exchange eligibility window, intact tags, unused/unwashed condition, and management inspection at the showroom counter. Altered garments, innerwear, or specifically marked clearance/final-sale items may not be eligible for change-of-mind returns unless defective or misdescribed.

## 6. Request Procedure and Store Visit Requirements
1. Bring the garment (unused, unwashed, with original tags and packaging) and the **original purchase bill** to our Ongole showroom.
2. You may message us in advance on WhatsApp ({{WHATSAPP}}) with your bill date and a photo of the garment to check exchange size availability before visiting.
3. Our showroom staff will inspect the garment condition and confirm whether an exchange, store credit (if agreed), or refund applies.
4. Keep your copy of any exchange or return slip issued by the store.

## 7. Preservation of Statutory Rights
Nothing in this policy restricts or waives your statutory rights as a consumer under the **Consumer Protection Act, 2019** or applicable Indian consumer protection laws, including remedies for defective goods, wrong items, or goods that do not match the description provided at sale.

## 8. Contact for Return or Exchange Help
- **Store:** {{STORE_NAME}}
- **Address:** {{ADDRESS}}
- **Phone / WhatsApp:** {{PHONE}} / {{WHATSAPP}}
- **Email:** {{EMAIL}}
- **Opening Hours:** {{OPENING_HOURS}}

> Owner Review Required: Please configure the exact return window and exchange window in **Admin → Policy Management** before publishing this policy.`,
  },

  "refund-policy": {
    title: "Refund Policy",
    short_description:
      "How refunds are assessed and processed for eligible in-store purchases, defective items, cash purchases, and payment verification.",
    version: "1.0",
    content: `## 1. No Online Payments on This Website
**{{STORE_NAME}}** does **not** currently accept online payments, card checkout, or payment gateway transactions on this website. All purchases and payment settlements take place directly at our physical showroom in {{CITY_STATE}}.

## 2. Refund Eligibility
A refund may be approved in the following situations:
- **Verified damaged, defective, or wrong product** where an acceptable replacement or exchange is unavailable or declined in accordance with your statutory rights.
- **Eligible return requests** approved under our active Return and Exchange Policy (within the store's configured return period, with original bill, intact tags, and unused/unwashed condition).
- **Cancelled advance/reservation payments**, where applicable and confirmed in writing by the store under our Cancellation Policy.

Nothing in this policy limits statutory refund remedies available under the **Consumer Protection Act, 2019**.

## 3. Refund Request Process
1. Contact our showroom team in person (or notify us first on WhatsApp at {{WHATSAPP}} / phone at {{PHONE}}) with the **original purchase bill** and the garment.
2. Our team will inspect the garment and verify the original payment record (bill number, purchase date, amount paid, and payment method).
3. Once approved, we will confirm the refund method and expected processing timeline in writing or via receipt.

## 4. Payment Verification and Processing
- **Cash Purchases:** Verified eligible refunds for cash purchases are settled in cash directly at our showroom counter upon return of the garment and issuance of a signed refund acknowledgement/slip. For higher-value refunds or where cash float is temporarily unavailable, the store may agree on a verified bank/UPI transfer.
- **In-Store UPI / Card / Bank Transfers:** Where a customer paid in-store using UPI, debit/credit card, or bank transfer, refunds (once approved) are typically returned to the **original payment account/method** after verifying the transaction reference.
- **Processing Timeline:** {{REFUND_DAYS}}

## 5. Non-Refundable Situations
Unless a garment is defective, damaged at the time of sale, wrongly supplied, or otherwise protected by statutory consumer law, refunds generally do **not** apply to:
- Garments that have been **worn, washed, stained, damaged, or altered** after purchase.
- Items missing **original price tags, labels, or purchase proof/bill** (unless store records verify the purchase).
- Items requested outside the store's active return/exchange period without a qualifying defect.
- Items clearly disclosed at the time of purchase as **non-returnable / final sale** (such as custom-altered garments or hygiene-sensitive apparel), except where defective.

## 6. Customer Support
If you have questions about a refund status or bill verification, please contact us:
- **Store:** {{STORE_NAME}}
- **Address:** {{ADDRESS}}
- **Phone / WhatsApp:** {{PHONE}} / {{WHATSAPP}}
- **Email:** {{EMAIL}}
- **Opening Hours:** {{OPENING_HOURS}}

> Owner Review Required: Please confirm your refund processing timeline (e.g., same day in-store cash / X business days for UPI or card reversals) in **Admin → Policy Management** before publishing.`,
  },

  "shipping-policy": {
    title: "Shipping and Delivery Policy",
    short_description:
      "Clear notice that Vishnu Sai Readymades currently operates as an in-store showroom and WhatsApp catalogue with no online shipping or home delivery.",
    version: "1.0",
    content: `## 1. Online Product Catalogue Only
**{{STORE_NAME}}** currently operates this website strictly as a **digital product catalogue and WhatsApp enquiry platform** for our retail clothing showroom in {{CITY_STATE}}.

## 2. No Online Shipping or Home Delivery Currently Available
Please note clearly:
- **Online shipping is NOT currently available** through this website.
- **Home delivery and courier dispatch are NOT currently available** through this website.
- We do **not** collect shipping addresses, charge delivery fees, or generate courier tracking numbers on the website.
- Adding products to your **Wishlist** or **Enquiry Bag** does **not** place a delivery order.

## 3. How to Enquire and Purchase Today
- **WhatsApp Enquiry:** Use any WhatsApp button on our product pages, wishlist, or enquiry bag to send us your selected items, sizes, and colours. Our store team will confirm live showroom stock and price.
- **Visit Our Physical Store:** Come to our showroom in Ongole to inspect fabrics and colours in person, try sizes, and purchase directly at the counter.

## 4. Showroom Details
- **Store Name:** {{STORE_NAME}}
- **Address:** {{ADDRESS}}
- **Phone / WhatsApp:** {{PHONE}} / {{WHATSAPP}}
- **Email:** {{EMAIL}}
- **Opening Hours:** {{OPENING_HOURS}}

## 5. Future Delivery Services
If **{{STORE_NAME}}** introduces local delivery, courier shipping, or online ordering in the future, this Shipping and Delivery Policy will be updated **before** those services go live to clearly explain serviceable pin codes, delivery timelines, applicable charges, tracking, and transit-damage procedures.`,
  },

  "cancellation-policy": {
    title: "Cancellation Policy",
    short_description:
      "Rules for cancelling WhatsApp enquiries, informal product holds or reservations, confirmed in-store purchases, and store-side cancellations.",
    version: "1.0",
    content: `## 1. Overview
Because **{{STORE_NAME}}** operates as an online catalogue with **in-store purchases** (and no online checkout or online payments), cancellations generally relate to **WhatsApp enquiries**, **temporary in-store reservations/holds** (if requested), or **completed showroom purchases**.

## 2. WhatsApp Enquiry Cancellations
Sending a WhatsApp enquiry or adding items to your Enquiry Bag creates **no purchase obligation and no payment commitment**. You may disregard, modify, or cancel an enquiry at any time simply by letting our store team know on WhatsApp ({{WHATSAPP}}) or by not proceeding with the visit.

## 3. Product Reservation / Hold Cancellations
If our showroom team agrees to temporarily hold a garment for you upon request:
- You may cancel the hold at any time before purchase by messaging us on WhatsApp ({{WHATSAPP}}) or calling ({{PHONE}}).
- Uncollected holds without an agreed advance payment may be released back to showroom stock if not picked up within the time communicated by our staff.

## 4. Advance Payment Rules (If Applicable In-Store)
This website does **not** collect advance payments online. If an in-store advance payment is ever voluntarily made directly at the showroom (for example, for a special order or alteration hold):
- The exact hold period, cancellation terms, and refund eligibility must be **clearly written on your in-store receipt** before payment.
- Where a reservation involving a documented advance is cancelled in accordance with the agreed receipt terms, any eligible refund will be handled under our **Refund Policy**.
- Custom alteration work already started at your request may not be cancellable unless defective or not performed as agreed.

## 5. Confirmed Purchase Cancellations
Once a garment has been paid for and handed over at our showroom counter, cancellation is governed by our **Return and Exchange Policy** and **Refund Policy** (plus your non-waivable statutory consumer rights under Indian law).

## 6. Store-Side Cancellations
In rare cases where a held or enquired item becomes unavailable (for example, due to a stock count mismatch, damaged piece discovered during inspection, or listing/pricing error), our team will notify you as soon as possible via WhatsApp or phone, suggest similar alternatives from our showroom, and refund any verified advance payment paid directly to the store for that unavailable item.

## 7. Cancellation Request Procedure
To cancel an enquiry, hold, or raise a question regarding a purchase:
- **WhatsApp:** {{WHATSAPP}}
- **Phone:** {{PHONE}}
- **Email:** {{EMAIL}}
- **In-Store Counter:** {{ADDRESS}} ({{OPENING_HOURS}})`,
  },

  "cookie-policy": {
    title: "Cookie Policy",
    short_description:
      "Exact list of essential authentication cookies, local browser storage keys, and first-party storefront data used by Vishnu Sai Readymades.",
    version: "1.0",
    content: `## 1. What Cookies and Browser Storage Are
Cookies are small text files stored in your browser by websites you visit. Modern web apps also use **local storage** (` + "`localStorage`" + `) and **session storage** (` + "`sessionStorage`" + `) to remember choices directly on your device without sending extra data to advertisers.

## 2. Essential Authentication & Security Cookies
When you sign in to a customer or administrator account, our website uses **strictly necessary ` + "`HttpOnly`" + ` cookies** to keep your session secure and working properly:
- **` + "`vsr_sb_access`" + `:** Stores your short-lived authentication session token (managed with Supabase Auth).
- **` + "`vsr_sb_refresh`" + `:** Used securely on the server to renew an expiring session so you stay logged in seamlessly.
- **` + "`vsr_sb_remember`" + `:** Remembers whether you selected "Remember me" during sign-in to set session duration.
- **` + "`vsr_sb_active`" + `:** Tracks recent activity timestamp to automatically expire inactive sessions for security.
- **` + "`vsr_oauth_verifier`" + `:** Temporary PKCE security cookie used only during the Google OAuth sign-in handshake and cleared immediately afterward.
- **` + "`vsr_admin_session`" + `:** Strictly for authorized store administrators when signing into the private admin panel.

These cookies are **essential** for sign-in and security and cannot be disabled while using account features. They are **not** used for advertising or cross-site tracking.

## 3. Local Browser Storage (Shopping Convenience)
To make your browsing experience smooth without requiring online checkout or tracking cookies, we store the following items **only on your device**:
- **` + "`vsr_wishlist_v1`" + `:** Your saved wishlist items so they persist after refreshing the page.
- **` + "`vsr_enquiry_bag_v1`" + `:** Your Enquiry Bag selections, sizes, colours, and quantities.
- **` + "`vsr_recent_searches_v1`" + `:** Your recent search terms for quicker searching.
- **` + "`vsr_ai_prefs_v1`" + `:** Your personalization toggle and recently viewed product IDs (can be turned off or cleared anytime).
- **` + "`vsr_compare_v1`" + `:** Products you temporarily selected for side-by-side comparison.
- **` + "`vsr_auth_theme`" + `:** Your chosen light or dark display preference on the sign-in page.
- **` + "`vsr_intro_seen`" + ` (` + "`sessionStorage`" + `):** Remembers that the brief welcome intro already played during the current tab session.

## 4. Analytics & Tracking Cookies
This website does **not** currently install Google Analytics, Facebook/Meta Pixel, or third-party advertising/remarketing cookies. We record only lightweight **first-party server-side storefront counts** (such as product views, category views, device type category, and enquiry button clicks) inside our own Supabase database to manage inventory and popular styles.

If non-essential analytics or advertising cookies are ever added in the future, we will update this Cookie Policy and display an explicit **consent banner/control** before activating them.

## 5. Third-Party Cookies & External Services
- **Google Sign-In (Optional):** If you choose to click "Continue with Google", Google may set its own authentication cookies on ` + "`accounts.google.com`" + ` under Google's privacy and cookie policies.
- **Google Fonts:** Fonts may be loaded from Google Fonts CDN; no advertising cookies are used by this site for font loading.
- **WhatsApp:** Clicking a WhatsApp link takes you outside our website to WhatsApp, which operates under its own policies.

## 6. How to Manage or Clear Cookies and Storage
You can clear or block cookies and site storage at any time through your browser settings (Chrome, Safari, Edge, Firefox) — note that blocking essential session cookies will prevent signing in, and clearing site storage will empty your locally saved wishlist and enquiry bag. To turn off storefront personalization and clear browsing history inside the site, use the personalization control available in the catalogue/AI assistant.

## 7. Contact
If you have questions about cookies or browser storage on **{{STORE_NAME}}**, email **{{EMAIL}}** or call **{{PHONE}}**.`,
  },

  "grievance-policy": {
    title: "Contact and Grievance Policy",
    short_description:
      "Verified store contact information, Grievance Officer details, complaint submission steps, and resolution timelines under Indian consumer rules.",
    version: "1.0",
    content: `## 1. Store Contact Details
- **Business / Store Name:** {{LEGAL_BUSINESS_NAME}}
- **Store Address:** {{ADDRESS}}
- **Customer Support Phone:** {{PHONE}}
- **WhatsApp Number:** {{WHATSAPP}}
- **Support Email:** {{EMAIL}}
- **Opening Hours:** {{OPENING_HOURS}}
- **GST Registration:** {{GST_NUMBER}}

## 2. Grievance Officer Details
In accordance with the **Consumer Protection (E-Commerce) Rules, 2020** (where applicable) and India's **Digital Personal Data Protection Act, 2023**, customers may escalate unresolved complaints, product concerns, or privacy requests to our designated Grievance Officer:

- **Name:** {{GRIEVANCE_NAME}}
- **Designation:** {{GRIEVANCE_DESIGNATION}}
- **Email:** {{GRIEVANCE_EMAIL}}
- **Phone:** {{GRIEVANCE_PHONE}}
- **Store Address:** {{ADDRESS}}

> Owner Review Required: Please complete the Grievance Officer's name, designation, email, and phone number (and complete any missing store address/hours fields) in **Admin → Policy Management** and **Admin → Store Settings** before publishing this policy.

## 3. How to Submit a Complaint or Grievance
Please include as much helpful detail as possible so our team can resolve your concern quickly:
1. Your **full name** and preferred contact email or phone number.
2. **Product name**, purchase date, and **bill/invoice number** (if applicable).
3. A brief, factual description of the issue (product defect, wrong item, exchange/refund question, account/privacy request, or website issue).
4. Optional photos (for example, a garment defect photo shared privately via WhatsApp or email).

You may submit a grievance via:
- **Email:** {{GRIEVANCE_EMAIL}} (or general support at {{EMAIL}})
- **WhatsApp / Phone:** {{WHATSAPP}} / {{PHONE}}
- **In Person:** At our showroom counter during {{OPENING_HOURS}}

## 4. Complaint Resolution Process
1. **Acknowledgement:** Upon receiving your complaint, we will acknowledge receipt and assign a reference/follow-up note within **{{GRIEVANCE_ACK_HOURS}} hours** (statutory reference target under Consumer Protection (E-Commerce) Rules, 2020 — to be confirmed by the store owner).
2. **Review & Inspection:** Our showroom manager or Grievance Officer reviews the bill, product details, and (where needed) inspects the garment in store.
3. **Resolution:** We communicate our decision and proposed remedy (exchange, repair/replacement, refund, data correction/deletion, or written explanation) within **{{GRIEVANCE_RESOLUTION_DAYS}} days** (or within shorter timelines where required by applicable Indian law).
4. **External Consumer Remedies:** If you remain dissatisfied with our resolution, nothing in this policy prevents you from approaching the **National Consumer Helpline (1915 / consumerhelpline.gov.in)**, the appropriate **Consumer Disputes Redressal Commission** under the Consumer Protection Act, 2019, or the competent authority under the Digital Personal Data Protection Act, 2023.`,
  },
};

export function buildDefaultPolicyRecord(slug: PolicySlug): PolicyRecord {
  const tpl = DEFAULT_POLICY_TEMPLATES[slug];
  return {
    id: null,
    slug,
    title: tpl.title,
    short_description: tpl.short_description,
    content: tpl.content,
    version: tpl.version,
    status: "draft",
    effective_date: null,
    requires_owner_review: true,
    updated_by: null,
    created_at: null,
    updated_at: null,
    source: "default_draft",
  };
}

function cleanDisplay(value: string | null | undefined, fallback: string): string {
  const trimmed = (value || "").trim();
  if (!trimmed || isPlaceholderValue(trimmed)) return fallback;
  return trimmed;
}

export function buildPolicyPlaceholders(
  store: StoreSettings,
  policySettings: PolicySettings
): Record<string, string> {
  const pending = "[Pending store owner confirmation]";
  const addrParts = [
    cleanDisplay(store.address_line1, ""),
    cleanDisplay(store.address_line2, ""),
    cleanDisplay(store.landmark, ""),
    [store.city, store.state, store.country].filter(Boolean).join(", "),
  ].filter(Boolean);

  const address =
    cleanDisplay(store.address_line1, "").length > 0
      ? addrParts.join(", ")
      : `${store.city}, ${store.state}, ${store.country} (${pending})`;

  return {
    STORE_NAME: cleanDisplay(store.store_name, "Vishnu Sai Readymades"),
    LEGAL_BUSINESS_NAME: cleanDisplay(
      policySettings.legal_business_name,
      cleanDisplay(store.store_name, "Vishnu Sai Readymades")
    ),
    CITY_STATE: [store.city, store.state].filter(Boolean).join(", ") || "Ongole, Andhra Pradesh",
    ADDRESS: address,
    PHONE: cleanDisplay(store.phone_display, pending),
    WHATSAPP: cleanDisplay(
      store.whatsapp_raw ? `+${store.whatsapp_raw.replace(/\D/g, "")}` : store.phone_display,
      pending
    ),
    EMAIL: cleanDisplay(store.email, pending),
    OPENING_HOURS: cleanDisplay(store.opening_hours, pending),
    GST_NUMBER: cleanDisplay(policySettings.gst_number, pending),
    JURISDICTION: cleanDisplay(policySettings.jurisdiction_city, "Ongole, Andhra Pradesh, India"),
    RETURN_WINDOW:
      policySettings.return_window_days !== null && policySettings.return_window_days !== undefined
        ? policySettings.return_window_days === 0
          ? "No general change-of-mind returns (statutory defect/wrong-item rights preserved)"
          : `Within ${policySettings.return_window_days} days of purchase`
        : pending,
    EXCHANGE_WINDOW:
      policySettings.exchange_window_days !== null && policySettings.exchange_window_days !== undefined
        ? policySettings.exchange_window_days === 0
          ? "No general size/colour exchanges (statutory defect/wrong-item rights preserved)"
          : `Within ${policySettings.exchange_window_days} days of purchase`
        : pending,
    REFUND_DAYS: cleanDisplay(policySettings.refund_processing_days, pending),
    GRIEVANCE_NAME: cleanDisplay(policySettings.grievance_officer_name, pending),
    GRIEVANCE_DESIGNATION: cleanDisplay(policySettings.grievance_officer_designation, pending),
    GRIEVANCE_EMAIL: cleanDisplay(
      policySettings.grievance_officer_email,
      cleanDisplay(store.email, pending)
    ),
    GRIEVANCE_PHONE: cleanDisplay(
      policySettings.grievance_officer_phone,
      cleanDisplay(store.phone_display, pending)
    ),
    GRIEVANCE_ACK_HOURS: String(policySettings.grievance_ack_hours || 48),
    GRIEVANCE_RESOLUTION_DAYS: String(policySettings.grievance_resolution_days || 30),
  };
}

export function interpolatePolicyContent(
  content: string,
  store: StoreSettings,
  policySettings: PolicySettings
): string {
  const map = buildPolicyPlaceholders(store, policySettings);
  return content.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_match, key: string) => map[key] ?? _match);
}

export interface PolicySectionHeading {
  id: string;
  title: string;
}

export function slugifyHeading(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64);
}

export function extractPolicyHeadings(content: string): PolicySectionHeading[] {
  const headings: PolicySectionHeading[] = [];
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("## ")) {
      const title = trimmed.slice(3).trim();
      if (title) headings.push({ id: slugifyHeading(title), title });
    }
  }
  return headings;
}
