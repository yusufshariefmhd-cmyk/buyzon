# BuyZen - Complete UX Architecture Specification

## 1. INFORMATION ARCHITECTURE (IA)

**Primary Navigation Pattern:** Bottom Navigation (Mobile) & Top Navigation Navbar (Desktop/Web)
*Reasoning:* E-commerce requires quick switching between Core Actions (Home/Explore, Search, Cart, Profile). A top navigation bar works best for wide web views, while a bottom nav bar minimizes reach effort for mobile users.

### Full Sitemap

*   **Public / Unauthenticated Area**
    *   Landing Page (Hero, Value Prop, Mood/Vibe toggle teaser)
    *   Authentication
        *   Login
        *   Signup
        *   Forgot Password
*   **Main App (Authenticated)**
    *   **Home (Explore & Discover)**
        *   Personalized Feed (Hero Carousel, "Picked for You")
        *   Explore Mode (Trending/Random) vs. Focus Mode (Strictly Personalized)
        *   Mood Selector (`Party`, `Workout`, `Casual`)
    *   **Conversational Shopping (AI Chat Interface)**
        *   Chat Interface
        *   AI Suggestion Panels (Bundles, Dynamic Pricing Deals)
    *   **Catalog / Search**
        *   Dynamic Search Bar with Auto-predict
        *   Search Results (with "Why" confidence scores)
        *   Filtering & Sorting Panel
    *   **Product Details Page (PDP)**
        *   Image Gallery
        *   Dynamic Pricing & Urgency Banner ("Price increasing soon")
        *   Product Details & Reviews
        *   "Why we recommend this" Match Score breakdown (e.g., "85% Match")
        *   Smart Bundle Widget ("Complete the outfit")
    *   **Cart & Checkout**
        *   Shopping Cart View
        *   Delivery Information
        *   Payment Hub
        *   Order Success / Confirmation
    *   **User Dashboard & Profile**
        *   Digital Twin / Style Profile settings
        *   Order History & Tracking
        *   Wishlist
        *   Account Settings & Payment Methods

---

## 2. USER FLOWS

### A. Onboarding & Account Creation
1.  **Splash Screen / Landing:** User opens the application.
2.  **Signup:** Enters Email and Password or using SSO (Google). 
    *   *Path 1 (Success):* Email validated → Account created.
    *   *Path 2 (Error):* Email exists → Redirects to Login.
3.  **Initial Preference Survey (Digital Twin Setup):** 
    *   User selects primary interests (Tech, Fashion, Fitness).
    *   User sets baseline "Mood" preference.
4.  **Completion:** Directed to Personalized Home Dashboard.

### B. Core Action Flow: AI-Driven Product Discovery to Purchase
1.  **Home Feed:** User views personalized recommendations.
2.  **Intent Shift:** User types in Search/Chat: "I want a budget gaming phone".
    *   *Path 1 (AI Context matching):* System adapts feed instantly, displaying "Gaming Phones under X".
3.  **Product Selection:** User clicks a phone.
4.  **PDP View:** User reads the "90% Match" explanation and sees the urgency trigger ("2 left at this price").
5.  **Add to Cart:** Clicks Add to cart.
6.  **Checkout Flow:** Navigates to Cart → Confirms AI Smart Bundle addition (optional) → Selects Payment → Success.

### C. Error Recovery Flow: Payment Failure
1.  **Checkout Action:** User confirms the order.
2.  **Processing:** Loading spinner with "Securing your items..."
3.  **Error Triggered:** Payment gateway declines the card.
4.  **Error State:** Displays "Payment Failed" modal.
5.  **Recovery:** Gives options: "Try a different card" or "Return to Cart".
6.  **Resolution:** User selects new card → Reprocesses successfully.

---

## 3. FULL SCREEN-BY-SCREEN BREAKDOWN

### Screen 1: Home Dashboard
*   **Purpose:** The central hub for discovery. Adapts instantly based on user data.
*   **Key UI Elements:** Top Navbar (global search, user avatar, cart icon), Mood Selector Pills, Carousel of "Recommended for You", Live behavior shift banner.
*   **Primary Action:** Click on a recommended product.
*   **Secondary Actions:** Change Mood (Explore vs Focus).
*   **Navigation:** Top/Bottom Nav menu.

### Screen 2: Conversational Shopping Agent (ChatTab / Modal)
*   **Purpose:** Allow users to use natural language ("Find me running shoes in blue").
*   **Key UI Elements:** Chat thread, User text input, AI Product Carousels rendered inside chat, "Quick Suggestion" chips.
*   **Primary Action:** Send a message.
*   **Secondary Actions:** Click 'Add to Cart' directly from Chat widget.
*   **Navigation:** Close chat (X), back to Home.

### Screen 3: Product Detail Page (PDP)
*   **Purpose:** Convince the user to buy via rich info and personalization cues.
*   **Key UI Elements:** Sticky Add to Cart bottom bar, Image Gallery, "Confidence Score" Widget (e.g., 85% Match), Dynamic Price Tag, Smart Bundle module.
*   **Primary Action:** `Add to Cart` or `Buy Now`.
*   **Secondary Actions:** Save to Wishlist, Share Product.
*   **Navigation:** Back Arrow, Cart Icon.

### Screen 4: Cart and Checkout
*   **Purpose:** Finalize intent into a completed purchase.
*   **Key UI Elements:** Line items of products, Cart Total breakdown, "You might also need" bundle upsell, Payment method form.
*   **Primary Action:** `Place Order`.
*   **Secondary Actions:** Apply Promo Code, Edit Address.
*   **Navigation:** Back to Shopping.

---

## 4. MICROCOPY FOR EVERY SCREEN

| Screen / Element | Text Element | Copy Provided |
| :--- | :--- | :--- |
| **Home Screen** | Title | "Welcome back, [Name]. Here's your tailored feed." |
| | Mood Selector Label | "What's the vibe today?" |
| | Recommendations Header | "Top picks based on your recent searches." |
| **Chat Assistant** | Subheading | "Your personal AI shopper. Just ask!" |
| | Input Placeholder | "E.g., I need a gaming laptop under $1000..." |
| **Product Page** | Match Widget Title | "Why we picked this for you:" |
| | Match Widget Body | "*85% Match:* Fits your 'Budget Tech' preference." |
| | Urgency Trigger | "High demand! Price may increase in 2 hours." |
| | CTA Button | "Add to Cart - $X.XX" |
| **Bundles** | Bundle Title | "Complete the setup" |
| | Bundle CTA | "Add both for $X.XX" |

---

## 5. ERROR STATES

| Scenario | Headline | Body Copy | CTA to Recover |
| :--- | :--- | :--- | :--- |
| **Form Error** (Invalid Email) | Hmm, that doesn't look right. | Please enter a valid email address so we can secure your account. | "Try Again" |
| **Network Error** (Offline) | No connection found. | We can't reach the servers right now. Check your Wi-Fi and refresh. | "Refresh Page" |
| **Session Expired** | You've been signed out. | For your security, we log you out after inactivity. Let's get you back in. | "Log In" |
| **Payment Failed** | Payment declined. | Your bank declined the transaction. Don't worry, your cart is saved. | "Try Another Card" |
| **No Search Results** | No matches found. | We couldn't find exactly what you're looking for. Want the AI to suggest alternatives? | "Ask AI Assistant" |

---

## 6. EMPTY STATES

1.  **First-Time Home / Explore Area**
    *   *Illustration:* An upbeat, futuristic empty box or magical wand.
    *   *Headline:* Let's build your Digital Twin!
    *   *Supporting Copy:* We need a little bit of information to start customizing your dream feed.
    *   *CTA:* "Setup Profile"
2.  **Empty Cart**
    *   *Illustration:* A minimalist shopping bag looking lonely.
    *   *Headline:* Your cart is waiting for goodies.
    *   *Supporting Copy:* Let's find something perfect for you.
    *   *CTA:* "Explore Recommendations"
3.  **Empty Wishlist**
    *   *Headline:* Nothing saved yet.
    *   *Supporting Copy:* Click the heart icon on any item to save it for later.

---

## 7. LOADING & TRANSITION STATES

1.  **Initial App Load:** 
    *   *Visual:* A skeleton screen mimicking the layout of the product feed, shimmering elegantly. 
    *   *Copy:* (No copy, rely on fast skeleton animations to make it feel swift).
2.  **Generating Recommendations (AI processing shift):**
    *   *Visual:* A subtle, glowing pulse bar at the top or a small rotating geometric icon in the feed area.
    *   *Copy:* "Analyzing your new interests..." → "Updating your feed..."
3.  **Transition After Add to Cart:**
    *   *Visual:* The primary button transforms into a green checkmark `✓`. A small toast notification slides down from the top.
    *   *Copy:* "Added to your cart! 🛍️"
4.  **Checkout Processing:**
    *   *Visual:* A full-screen overlay with a secure lock icon animating.
    *   *Copy:* "Securing your transaction..." → "Order Confirmed!"

---

## 8. STRUCTURAL RECOMMENDATIONS

1.  **Progressive Disclosure:** Do not overwhelm the user with the "Digital Twin" metrics immediately. Let them shop first, then subtly reveal *why* certain items are shown (e.g. adding the "Confidence Score" when hovering or clicking the product).
2.  **Navigation Pattern:** Use a **Top App Bar** for Desktop, and a **Bottom Navigation Bar** for Mobile. Mobile bottom nav should have: `Home | Search | AI Chat (Center Prominent) | Cart | Profile`.
3.  **Focus vs. Explore Mode Toggle:** Keep this toggle persistently accessible (e.g., in the header) so the user can easily break out of the algorithm bubble if they just want to window shop.
4.  **Accessibility (a11y):** Ensure the dynamic price updates announce to screen readers. For the AI Chat, autofocus the chat input cautiously to not trap keyboard navigation. Provide explicit text alternatives for "Mood" visual selectors.
5.  **Simplify Customization:** Ensure that setting up the "Digital Twin" is as low-friction as possible—perhaps a fun, Tinder-style swipe interface for initial product seeding.
