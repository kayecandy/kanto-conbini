import { ProductCategory } from './types';

export type Language = 'en' | 'tl';

export const LANGUAGE_STORAGE_KEY = 'sinag_s100_lang';

export interface StorefrontCopy {
  storeTag: string;
  openNow: string;
  closedNow: string;
  offlinePopupTitle: string;
  offlinePopupBody: string;
  offlinePopupCta: string;
  offlineCheckoutNote: string;
  adminLink: string;
  heroFreeDelivery: string;
  heroEta: string;
  heroTitle: string;
  heroSubtitle: string;
  paymentLabel: string;
  codAccepted: string;
  requestSariSari: string;
  searchPlaceholder: string;
  categories: Record<'all' | ProductCategory, string>;
  sariSariSubcategories: Record<
    'all' | 'drinks' | 'noodles' | 'pantry' | 'personal_care' | 'laundry',
    string
  >;
  sariSariBannerTitle: string;
  sariSariBannerBody: string;
  sariSariBannerCta: string;
  soldOutToday: string;
  voteNotify: string;
  backTomorrow: string;
  orderBtn: string;
  basketTitle: string;
  basketSub: string;
  checkoutConfirmedTitle: string;
  checkoutToPayTitle: string;
  cartModalTitle: string;
  cartCheckoutBtn: (total: number) => string;
  stepAccountLabel: string;
  stepAddressLabel: string;
  stepPaymentLabel: string;
  authStepTitle: string;
  authStepSubtitle: string;
  authLoginTab: string;
  authSignupTab: string;
  createAccountSendOtpBtn: string;
  creatingAccountBtn: string;
  verifyToContinueHint: (phone: string) => string;
  addressStepTitle: string;
  addressStepSubtitle: string;
  dropoffUnitDesc: string;
  dropoffLobbyDesc: string;
  lobbyWhoLabel: string;
  lobbyResidentTab: string;
  lobbyNonResidentTab: string;
  lobbyTowerSelectLabel: string;
  lobbyUnitOptionalPlaceholder: string;
  nonResidentWelcomeTitle: string;
  nonResidentWelcomeBody: string;
  nonResidentLockedLocation: string;
  continueToPaymentBtn: string;
  paymentStepTitle: string;
  paymentStepSubtitle: string;
  deliverToLabel: string;
  pickUpAtLabel: string;
  editAddressBtn: string;
  backBtn: string;
  checkoutTitle: string;
  checkoutSubtitle: string;
  orderCodeLabel: string;
  orderToPayBadge: string;
  orderToPayReminder: string;
  orderEtaPrefix: string;
  orderEtaTime: string;
  orderEtaSuffix: string;
  orderSlipTitle: string;
  copied: string;
  copySlip: string;
  copyNumber: string;
  copy: string;
  viberLabel: string;
  backToMenu: string;
  unitDeliveryLabel: string;
  freeLabel: string;
  totalLabel: string;
  towerUnitLabel: string;
  unitPlaceholder: string;
  namePlaceholder: string;
  contactPlaceholder: string;
  contactCallNote: string;
  dropoffLabel: string;
  dropoffUnit: string;
  dropoffLobby: string;
  kitchenRequestLabel: string;
  quickRequests: string[];
  notesPlaceholder: string;
  paymentMethodLabel: string;
  codPrompt: string;
  codTransferNote: string;
  codExact: string;
  codBill: (bill: string) => string;
  gcashRefPlaceholder: string;
  bankRefPlaceholder: string;
  payLaterLabel: string;
  payLaterHint: string;
  submittingOrder: string;
  submitOrder: (total: number) => string;
  orderErrorFallback: string;
  slipHeader: (code: string) => string;
  slipDropoffLabel: string;
  slipDropoffUnit: string;
  slipDropoffLobby: string;
  slipNotesLabel: string;
  slipDeliveryLine: string;
  slipTotalLabel: string;
  slipPaymentLabel: string;
  slipStatusToPay: string;
  slipCodChange: (bill: string) => string;
  slipCodExact: string;
  slipSendingScreenshot: string;
  slipPayLater: string;
  wishlistTitle: string;
  wishlistSubtitle: string;
  wishlistPlaceholder: string;
  wishlistSubmit: string;
  wishlistRequestedFrom: (tower: string) => string;
  customizeTitle: string;
  eggChoiceLabel: string;
  riceChoiceLabel: string;
  extraEggLabel: string;
  extraRiceLabel: string;
  extraSidesLabel: string;
  addAtcharaLabel: string;
  requiredBadge: string;
  optionalBadge: string;
  quantityLabel: string;
  addToBasket: (total: number) => string;
  selectOptionsHint: string;
  inBasketBadge: (count: number) => string;
  addMoreBtn: string;
  customizeHint: string;
  myOrdersBtn: string;
  loginBtn: string;
  logoutBtn: string;
  accountSectionLabel: string;
  createAccountTab: string;
  returningLoginTab: string;
  usernamePlaceholder: string;
  passwordPlaceholder: string;
  accountSignupHint: string;
  accountLoginHint: string;
  loginModalTitle: string;
  loginModalSubtitle: string;
  loggingIn: string;
  loginSubmit: string;
  loginTabMobile: string;
  loginTabPassword: string;
  mobileLoginHint: string;
  sendLoginOtpBtn: string;
  sendingLoginOtp: string;
  enterLoginOtpHint: (phone: string) => string;
  changeNumberBtn: string;
  verifyLoginOtpBtn: string;
  myOrdersTitle: string;
  myOrdersEmpty: string;
  otpBannerTitle: string;
  otpBannerSubtitle: string;
  otpPlaceholder: string;
  otpVerifyBtn: string;
  otpVerifying: string;
  otpResendBtn: string;
  otpResentNotice: string;
  otpVerifiedBadge: string;
  attachRefTitle: string;
  attachRefSubmit: string;
  switchToCodBtn: string;
  updatingPayment: string;
  statusLabels: Record<'to_pay' | 'pending' | 'preparing' | 'out_for_delivery' | 'delivered' | 'complete' | 'cancelled', string>;
  networkErrorBanner: string;
  retryBtn: string;
  viewMyOrdersBtn: string;
  backToStorefront: string;
  refreshOrdersBtn: string;
  messageKitchenLink: string;
  chatButtonLabel: string;
  chatTitle: string;
  chatSubtitle: string;
  chatWelcome: string;
  chatPlaceholder: string;
  chatSendBtn: string;
  chatRegarding: (code: string) => string;
  chatClearBtn: string;
  reviewsCountLink: (count: number) => string;
  reviewsEmptyLink: string;
  reviewsViewLink: string;
  reviewsSectionTitle: string;
  backToItemBtn: string;
  writeReviewTitle: string;
  editReviewTitle: string;
  reviewCommentPlaceholder: string;
  submitReviewBtn: string;
  updateReviewBtn: string;
  submittingReviewBtn: string;
  loginToReviewHint: string;
  loadingReviews: string;
  noReviewsYetBody: string;
  reviewSavedMsg: string;
  activeOrdersCount: (count: number) => string;
  trackerActiveOrder: string;
  trackerAwaitingRefBadge: string;
  trackerToPayPill: (amount: number) => string;
  trackerPaidPill: (amount: number) => string;
  trackerCodPill: (amount: number) => string;
  trackerStepPlaced: string;
  trackerStepPaymentPending: string;
  trackerStepPaymentSub: string;
  trackerStepPaymentSent: string;
  trackerStepPreparing: string;
  trackerStepOnTheWay: string;
  trackerStepDelivered: string;
  trackerCaptionToPay: string;
  trackerCaptionPending: string;
  trackerCaptionPreparing: string;
  trackerCaptionOnTheWay: (dest: string) => string;
  trackerCaptionDelivered: string;
  trackerAttachPaymentBtn: string;
  trackerCompleteOrderBtn: string;
  trackerCompletingOrder: string;
  trackerMessageKitchenBtn: string;
  trackerViewDetails: string;
  trackerHideDetails: string;
  trackerOpenOrdersPage: string;
  trackerOrderItemsLabel: string;
  trackerOrderItemsCount: (count: number) => string;
  trackerPaymentSummaryTitle: string;
  trackerSubtotalLabel: string;
  trackerDeliveryFeeLabel: string;
  trackerCashOnDeliveryFull: string;
  trackerDeliveryInfoTitle: string;
  trackerDeliveryAddressLabel: string;
  trackerPickupAddressLabel: string;
  trackerContactLabel: string;
  trackerChatWithStoreBtn: string;
  trackerOrderHistoryBtn: string;
  trackerPaymentLabel: string;
  trackerNotesLabel: string;
  trackerDeliverToDoor: string;
  trackerLobbyPickup: string;
  trackerMoreItems: (count: number) => string;
  trackerMinimizeLabel: string;
  trackerExpandLabel: string;
  trackerDismissLabel: string;
  myAccountBtn: string;
  accountPageTitle: string;
  accountPageSubtitle: string;
  editProfileBtn: string;
  editProfileTitle: string;
  editProfileSubtitle: string;
  saveProfileBtn: string;
  savingProfileBtn: string;
  profileSavedMsg: string;
  accountOrdersSubtitle: string;
  ordersCountLabel: (count: number) => string;
  activeBadgeLabel: string;
  toPayBadgeLabel: string;
  paidViaGcash: string;
  paidViaBank: string;
  cashOnDeliveryShort: string;
  riderHeadingTo: (dest: string) => string;
  kitchenPreparingNote: string;
  orderReceivedNote: string;
  awaitingPaymentNote: string;
  reviewsGivenTitle: string;
  reviewsGivenSubtitle: string;
  reviewsCountBadge: (count: number) => string;
  reviewsGivenEmpty: string;
  browseMenuBtn: string;
  addReviewBtn: string;
  editYourReviewBtn: string;
  reviewedBadge: string;
  orderCompletedReviewBanner: string;
  rateOrderModalTitle: string;
  rateOrderModalSubtitle: string;
  tapStarToRate: string;
  submitReviewsBtn: (count: number) => string;
  maybeLaterBtn: string;
  noReviewableItemsMsg: string;
  reviewPhotosLabel: string;
  addPhotosBtn: string;
  uploadingPhotosBtn: string;
  reviewPhotosHint: string;
  reviewPhotoTypeError: string;
  reviewPhotoSizeError: string;
  reviewPhotoLimitError: string;
  promoBannerSlides: {
    badge: string;
    title: string;
    body: string;
    footer: string;
  }[];
}

export const STOREFRONT_COPY: Record<Language, StorefrontCopy> = {
  en: {
    storeTag: 'Breakfast & Pantry',
    openNow: 'Open Now',
    closedNow: 'Closed',
    offlinePopupTitle: 'Store Is Currently Offline',
    offlinePopupBody:
      'We’re closed right now, so ordering is paused — but feel free to explore the site and browse our menu!',
    offlinePopupCta: 'Explore the Site',
    offlineCheckoutNote:
      'The store is currently offline. Ordering will reopen once we’re back.',
    adminLink: 'Kitchen Admin',
    heroFreeDelivery: '🛵 Free Delivery Right to Your Unit Door',
    heroEta: '15–20 mins • Towers 1, 2 & 3',
    heroTitle: 'Good morning, Neighbor! Hot Silog, Pandesal & Batangas Barako.',
    heroSubtitle:
      'Freshly cooked right inside Sunshine 100 — no need to head down to the lobby. Free door-to-door condo delivery with no minimum order.',
    paymentLabel: 'Payment:',
    codAccepted: '💵 COD Accepted',
    requestSariSari: 'Request Sari-Sari Items',
    searchPlaceholder: 'Search: tapsilog, longsilog, bangsilog, baconsilog, barako, taho...',
    categories: {
      all: 'Full Menu',
      silog: 'Silog Meals',
      inumin: 'Coffee & Drinks',
      sari_sari: 'Sari-Sari Pantry',
    },
    sariSariSubcategories: {
      all: 'All',
      drinks: 'Drinks & Coffee',
      noodles: 'Noodles & Pasta',
      pantry: 'Cooking & Pantry',
      personal_care: 'Personal Care',
      laundry: 'Laundry',
    },
    sariSariBannerTitle: '🏪 Condo Sari-Sari Pantry Coming Soon!',
    sariSariBannerBody:
      'Which everyday essentials, cooking staples, or drinks do you want stocked right inside Sunshine 100?',
    sariSariBannerCta: 'Suggest Pantry Items',
    soldOutToday: 'Sold Out Today',
    voteNotify: 'Vote / Notify',
    backTomorrow: 'Back Tomorrow',
    orderBtn: 'Add to Cart',
    basketTitle: 'Your Basket • Free Unit Delivery',
    basketSub: 'Sunshine 100 Towers 1, 2 & 3 • COD / GCash / Bank',
    checkoutConfirmedTitle: 'Thank you, Neighbor! Your order is in the kitchen',
    checkoutToPayTitle: 'Order Saved — Awaiting Payment',
    cartModalTitle: 'Your Cart',
    cartCheckoutBtn: (total) => `Checkout • ₱${total}`,
    stepAccountLabel: 'Account',
    stepAddressLabel: 'Address',
    stepPaymentLabel: 'Payment',
    authStepTitle: 'Log In or Sign Up',
    authStepSubtitle: 'Quick sign-in & mobile verification before checkout',
    authLoginTab: 'Log In',
    authSignupTab: 'Create Account',
    createAccountSendOtpBtn: 'Create Account & Send OTP',
    creatingAccountBtn: 'Creating account...',
    verifyToContinueHint: (phone) =>
      `Almost there! Verify ${phone} with the 6-digit OTP to continue to delivery.`,
    addressStepTitle: 'Delivery or Lobby Pick-Up',
    addressStepSubtitle: 'Choose how you would like to receive your order',
    dropoffUnitDesc: 'Free delivery right to your Sunshine 100 unit door',
    dropoffLobbyDesc: 'Pick up at the lobby (residents & non-residents welcome)',
    lobbyWhoLabel: 'Are you a Sunshine 100 resident?',
    lobbyResidentTab: '🏠 Resident',
    lobbyNonResidentTab: '👋 Non-Resident',
    lobbyTowerSelectLabel: 'Choose Lobby Tower',
    lobbyUnitOptionalPlaceholder: 'Unit # (optional)',
    nonResidentWelcomeTitle: 'Non-residents are warmly welcome!',
    nonResidentWelcomeBody:
      'Orders for non-residents and visitors are available for pick-up at the Tower 3 Lobby.',
    nonResidentLockedLocation: 'Pick-up Location: Sunshine 100 • Tower 3 Lobby',
    continueToPaymentBtn: 'Continue to Payment',
    paymentStepTitle: 'Payment & Kitchen Requests',
    paymentStepSubtitle: 'Review your payment method and place your order',
    deliverToLabel: 'Deliver to',
    pickUpAtLabel: 'Pick up at',
    editAddressBtn: 'Edit',
    backBtn: 'Back',
    checkoutTitle: 'Unit Delivery • Sunshine 100',
    checkoutSubtitle: '🛵 Free Door-to-Door Condo Delivery • Pioneer St.',
    orderCodeLabel: 'Breakfast Order Code',
    orderToPayBadge: 'Status: To Pay',
    orderToPayReminder:
      'Thank you for your order! Please note that your order will not be prepared until payment is received and confirmed. You may also opt for Cash on Delivery (COD) if you prefer.',
    orderEtaPrefix: 'Delivered hot to your unit door in',
    orderEtaTime: '15–20 mins',
    orderEtaSuffix: '!',
    orderSlipTitle: 'Order Slip (Optional to send via Viber)',
    copied: 'Copied!',
    copySlip: 'Copy Slip',
    copyNumber: 'Copy #',
    copy: 'Copy',
    viberLabel: 'Sinag S100 Viber / SMS:',
    backToMenu: 'Back to Breakfast Menu',
    unitDeliveryLabel: 'Sunshine 100 Unit-to-Unit Delivery',
    freeLabel: 'FREE (₱0)',
    totalLabel: 'Total',
    towerUnitLabel: 'Sunshine 100 Tower & Unit',
    unitPlaceholder: 'Unit # (e.g. 1812)',
    namePlaceholder: 'Name / Nickname',
    contactPlaceholder: 'Mobile / Viber # (0917...)',
    contactCallNote: '📞 Please expect a quick call from us to confirm your order.',
    dropoffLabel: 'Drop-off Preference',
    dropoffUnit: '🚪 Deliver to Unit Door',
    dropoffLobby: '🏢 Drop off at Lobby',
    kitchenRequestLabel: '🍳 Kitchen Requests (One-tap)',
    quickRequests: [
      'Runny (malasado) egg',
      'Well-done egg',
      'Extra spiced vinegar',
      'Extra garlic bits',
      'Chili oil on side',
    ],
    notesPlaceholder: 'Other notes (e.g. less sweet coffee, extra vinegar)',
    paymentMethodLabel: 'Payment Method',
    codPrompt: 'What bill will you pay with so we can bring change?',
    codTransferNote:
      '💡 GCash or bank transfer upon delivery is also accepted — just select "Exact Cash".',
    codExact: 'Exact Cash',
    codBill: (bill) => `₱${bill} bill`,
    gcashRefPlaceholder: 'Last 4 digits of GCash Ref #',
    bankRefPlaceholder: 'InstaPay / Bank Transfer Ref #',
    payLaterLabel: 'Attach payment reference later',
    payLaterHint:
      'Your order will be saved as "To Pay" and prepared once payment is sent.',
    submittingOrder: 'Sending to the kitchen...',
    submitOrder: (total) => `Place Breakfast Order • ₱${total}`,
    orderErrorFallback: 'Something went wrong placing your order.',
    slipHeader: (code) => `☀️ SINAG S100 BREAKFAST ORDER #${code}`,
    slipDropoffLabel: '🚪 Drop-off:',
    slipDropoffUnit: 'Deliver to Unit Door',
    slipDropoffLobby: 'Drop off at Lobby',
    slipNotesLabel: '📝 Request:',
    slipDeliveryLine: '🛵 Condo Unit Delivery: FREE',
    slipTotalLabel: '💰 TOTAL:',
    slipPaymentLabel: '💳 Payment:',
    slipStatusToPay: '⏳ Status: TO PAY (Will prepare once paid)',
    slipCodChange: (bill) => ` (Change for ₱${bill})`,
    slipCodExact: ' (Exact cash / Transfer on delivery)',
    slipSendingScreenshot: 'Sending screenshot',
    slipPayLater: 'To pay — will send reference later',
    wishlistTitle: '🏪 Neighbor Pantry Wishlist',
    wishlistSubtitle:
      'Vote or request sari-sari items you want stocked inside Sunshine 100',
    wishlistPlaceholder: 'e.g. Soy sauce/vinegar, SkyFlakes, Yakult, oil...',
    wishlistSubmit: '+ Add to Pantry Wishlist',
    wishlistRequestedFrom: (tower) => `Requested from ${tower}`,
    customizeTitle: 'Choose Your Egg & Rice',
    eggChoiceLabel: '🍳 Choice of Egg',
    riceChoiceLabel: '🍚 Choice of Rice',
    extraEggLabel: '➕ Extra Egg (+₱25)',
    extraRiceLabel: '➕ Extra Rice',
    extraSidesLabel: '🥗 Side Add-On',
    addAtcharaLabel: 'Add Atchara (Pickled Papaya)',
    requiredBadge: 'Required • Pick 1',
    optionalBadge: 'Optional',
    quantityLabel: 'Quantity',
    addToBasket: (total) => `Add to Basket • ₱${total}`,
    selectOptionsHint: 'Pick both egg and rice to continue',
    inBasketBadge: (count) => `${count} in basket`,
    addMoreBtn: 'Add',
    customizeHint: 'Choose egg & rice',
    myOrdersBtn: 'My Orders',
    loginBtn: 'Log In',
    logoutBtn: 'Log Out',
    accountSectionLabel: '🔐 Your Account (to Track Orders)',
    createAccountTab: 'First-Time Checkout',
    returningLoginTab: 'Already Have an Account',
    usernamePlaceholder: 'Username (e.g. juan1812)',
    passwordPlaceholder: 'Password (min. 6 chars)',
    accountSignupHint:
      'Create a quick login so you can track orders & attach payment refs anytime. We will text a 6-digit OTP to verify your number.',
    accountLoginHint:
      'Enter your existing username & password to link this order to your account.',
    loginModalTitle: 'Log In to Sinag S100',
    loginModalSubtitle: 'Track your orders & submit payment references',
    loggingIn: 'Logging in...',
    loginSubmit: 'Log In',
    loginTabMobile: '📱 Mobile OTP',
    loginTabPassword: '🔑 Username',
    mobileLoginHint:
      'Enter the mobile number linked to your account. We will text you a 6-digit login OTP.',
    sendLoginOtpBtn: 'Send Login OTP',
    sendingLoginOtp: 'Sending OTP...',
    enterLoginOtpHint: (phone) =>
      `We will text a 6-digit login OTP to ${phone} shortly. Enter it below once received:`,
    changeNumberBtn: 'Change',
    verifyLoginOtpBtn: 'Verify & Log In',
    myOrdersTitle: 'My Orders',
    myOrdersEmpty: 'You have no orders yet. Browse the menu to place your first order!',
    otpBannerTitle: 'Verify Your Mobile Number',
    otpBannerSubtitle:
      'We will text a 6-digit OTP to your mobile number shortly. Enter it below once received:',
    otpPlaceholder: '6-digit OTP',
    otpVerifyBtn: 'Verify',
    otpVerifying: 'Verifying...',
    otpResendBtn: 'Resend OTP',
    otpResentNotice: 'New OTP request sent! Please wait for our text.',
    otpVerifiedBadge: 'Verified Neighbor',
    attachRefTitle: 'Attach Payment Reference',
    attachRefSubmit: 'Submit Ref #',
    switchToCodBtn: 'Switch to COD instead',
    updatingPayment: 'Updating...',
    statusLabels: {
      to_pay: 'To Pay',
      pending: 'Order Received',
      preparing: 'Cooking in Kitchen',
      out_for_delivery: 'On the Way',
      delivered: 'Delivered',
      complete: 'Complete',
      cancelled: 'Cancelled',
    },
    networkErrorBanner:
      'Connection issue: Could not reach the server within 2s. Showing cached menu — please check your internet and retry.',
    retryBtn: 'Retry',
    viewMyOrdersBtn: 'Go to My Account',
    backToStorefront: 'Back to Menu',
    refreshOrdersBtn: 'Refresh',
    messageKitchenLink: 'Message the Kitchen',
    chatButtonLabel: 'Chat',
    chatTitle: 'Sinag S100 Live Chat',
    chatSubtitle: 'Replies live from our kitchen • Auto-clears after 24h',
    chatWelcome:
      'Hi Neighbor! Ask us anything about the menu, delivery, or your order — we reply live!',
    chatPlaceholder: 'Type a message...',
    chatSendBtn: 'Send',
    chatRegarding: (code) => `Regarding Order #${code}`,
    chatClearBtn: 'Clear',
    reviewsCountLink: (count) =>
      count === 1 ? '1 review' : `${count} reviews`,
    reviewsEmptyLink: 'No reviews yet • Be the first to review',
    reviewsViewLink: 'See reviews',
    reviewsSectionTitle: 'Neighbor Reviews',
    backToItemBtn: 'Back to Item',
    writeReviewTitle: 'Leave a Review',
    editReviewTitle: 'Update Your Review',
    reviewCommentPlaceholder: 'How was it? Share a quick note for neighbors...',
    submitReviewBtn: 'Post Review',
    updateReviewBtn: 'Update Review',
    submittingReviewBtn: 'Saving...',
    loginToReviewHint: 'Log in to rate and leave a review.',
    loadingReviews: 'Loading reviews...',
    noReviewsYetBody: 'No reviews for this item yet. Be the first neighbor to share how it tastes!',
    reviewSavedMsg: 'Thanks for your review!',
    activeOrdersCount: (count) => `${count} Active`,
    trackerActiveOrder: 'ACTIVE ORDER',
    trackerAwaitingRefBadge: 'Awaiting Payment Reference',
    trackerToPayPill: (amount) => `To Pay • ₱${amount}`,
    trackerPaidPill: (amount) => `Paid • ₱${amount}`,
    trackerCodPill: (amount) => `COD • ₱${amount}`,
    trackerStepPlaced: 'Order Placed',
    trackerStepPaymentPending: 'Payment Pending',
    trackerStepPaymentSub: 'Attach Reference',
    trackerStepPaymentSent: 'Payment Sent',
    trackerStepPreparing: 'Preparing',
    trackerStepOnTheWay: 'On the Way',
    trackerStepDelivered: 'Delivered',
    trackerCaptionToPay: 'Est. Delivery: 15–20 mins • Waiting for Bank/GCash verification',
    trackerCaptionPending: 'Est. Delivery: 15–20 mins • Order received in our kitchen',
    trackerCaptionPreparing: 'Est. Delivery: 15–20 mins • Freshly cooking your breakfast',
    trackerCaptionOnTheWay: (dest) => `Arriving soon • On the way to ${dest}`,
    trackerCaptionDelivered: 'Order delivered • Tap details to mark complete',
    trackerAttachPaymentBtn: 'Attach Payment',
    trackerCompleteOrderBtn: 'Complete Order',
    trackerCompletingOrder: 'Completing...',
    trackerMessageKitchenBtn: 'Message Kitchen',
    trackerViewDetails: 'View Details',
    trackerHideDetails: 'Hide Details',
    trackerOpenOrdersPage: 'View in My Account',
    trackerOrderItemsLabel: 'Order Items',
    trackerOrderItemsCount: (count) =>
      count === 1 ? 'Order Items (1 item)' : `Order Items (${count} items)`,
    trackerPaymentSummaryTitle: 'Payment Summary',
    trackerSubtotalLabel: 'Subtotal',
    trackerDeliveryFeeLabel: 'Delivery Fee',
    trackerCashOnDeliveryFull: 'Cash on Delivery',
    trackerDeliveryInfoTitle: 'Delivery Information',
    trackerDeliveryAddressLabel: 'Delivery Address:',
    trackerPickupAddressLabel: 'Pickup Location:',
    trackerContactLabel: 'Contact:',
    trackerChatWithStoreBtn: 'Chat with Store',
    trackerOrderHistoryBtn: 'Order History',
    trackerPaymentLabel: 'Payment',
    trackerNotesLabel: 'Kitchen Notes',
    trackerDeliverToDoor: 'Deliver to Door',
    trackerLobbyPickup: 'Lobby Pickup',
    trackerMoreItems: (count) => `+${count} more`,
    trackerMinimizeLabel: 'Minimize order tracker',
    trackerExpandLabel: 'Expand order tracker',
    trackerDismissLabel: 'Dismiss order tracker',
    myAccountBtn: 'My Account',
    accountPageTitle: 'My Account',
    accountPageSubtitle: 'Aking Account',
    editProfileBtn: 'Edit Profile',
    editProfileTitle: 'Edit Profile',
    editProfileSubtitle: 'Update your Sunshine 100 delivery details',
    saveProfileBtn: 'Save Changes',
    savingProfileBtn: 'Saving...',
    profileSavedMsg: 'Profile updated!',
    accountOrdersSubtitle: 'Active status & Order History',
    ordersCountLabel: (count) =>
      count === 1 ? '(1 Order)' : `(${count} Orders)`,
    activeBadgeLabel: 'ACTIVE',
    toPayBadgeLabel: 'TO PAY',
    paidViaGcash: 'Paid via GCash',
    paidViaBank: 'Paid via Bank Transfer',
    cashOnDeliveryShort: 'Cash on Delivery',
    riderHeadingTo: (dest) => `Rider is heading to ${dest}`,
    kitchenPreparingNote: 'Freshly cooking your breakfast in our kitchen',
    orderReceivedNote: 'Order received — queued in our kitchen',
    awaitingPaymentNote: 'Waiting for payment reference to start cooking',
    reviewsGivenTitle: 'Reviews Given',
    reviewsGivenSubtitle: 'Mga Review na Binigay',
    reviewsCountBadge: (count) =>
      count === 1 ? '(1 Review)' : `(${count} Reviews)`,
    reviewsGivenEmpty:
      'You haven’t reviewed any menu items yet. Try a silog or drink and share your rating!',
    browseMenuBtn: 'Browse Menu',
    addReviewBtn: 'Add Review',
    editYourReviewBtn: 'Edit Review',
    reviewedBadge: 'Reviewed',
    orderCompletedReviewBanner: 'Order marked complete! Thank you, Neighbor.',
    rateOrderModalTitle: 'How was your almusal?',
    rateOrderModalSubtitle: 'Share a quick rating for the items in this order',
    tapStarToRate: 'Tap a star to rate',
    submitReviewsBtn: (count) =>
      count > 1 ? `Post ${count} Reviews` : 'Post Review',
    maybeLaterBtn: 'Maybe Later',
    noReviewableItemsMsg:
      'These items are no longer on the menu to review.',
    reviewPhotosLabel: 'Photos (1–3 optional)',
    addPhotosBtn: 'Add Photo',
    uploadingPhotosBtn: 'Uploading...',
    reviewPhotosHint: 'JPG, PNG or WebP • up to 3 photos (max 5MB each)',
    reviewPhotoTypeError: 'Please upload JPG, PNG, or WebP images only.',
    reviewPhotoSizeError: 'Each photo must be 5MB or smaller.',
    reviewPhotoLimitError: 'You can upload up to 3 photos per review.',
    promoBannerSlides: [
      {
        badge: 'FREE DELIVERY RIGHT TO YOUR UNIT DOOR!',
        title: 'Good morning, Neighbor!',
        body: 'Hot Silog, Pandesal & Batangas Barako door-to-door delivery. 15–20 mins • Towers 1, 2 & 3',
        footer: 'Freshly cooked inside Sunshine 100 • No minimum order',
      },
      {
        badge: 'EASY CONDO PAYMENTS',
        title: 'COD, GCash & Bank Transfer',
        body: 'Pay with cash at your door or attach your GCash / InstaPay reference anytime right from your account.',
        footer: 'Zero delivery fee across Towers 1, 2 & 3',
      },
      {
        badge: 'SARI-SARI PANTRY COMING SOON',
        title: 'Everyday Essentials, Delivered',
        body: 'Vote for the snacks, drinks, and cooking staples you want stocked inside Sunshine 100.',
        footer: 'Tap Back to Menu to add to the Neighbor Wishlist',
      },
    ],
  },
  tl: {
    storeTag: 'Almusal & Tindahan',
    openNow: 'Bukas Na',
    closedNow: 'Sarado',
    offlinePopupTitle: 'Offline Muna ang Tindahan',
    offlinePopupBody:
      'Sarado kami ngayon kaya naka-pause muna ang pag-order — pero feel free na i-explore ang site at tingnan ang menu namin!',
    offlinePopupCta: 'I-explore ang Site',
    offlineCheckoutNote:
      'Offline muna ang tindahan. Bubukas muli ang pag-order kapag balik na kami.',
    adminLink: 'Kusina Admin',
    heroFreeDelivery: '🛵 Libre Hatid Hanggang Pinto ng Unit',
    heroEta: '15–20 mins • Towers 1, 2 & 3',
    heroTitle: 'Magandang umaga, Kapitbahay! Mainit na Silog, Pandesal at Kapeng Barako.',
    heroSubtitle:
      'Bagong luto sa loob mismo ng Sunshine 100 — hindi na kailangang bumaba sa lobby. Free door-to-door condo delivery, walang minimum order.',
    paymentLabel: 'Bayad:',
    codAccepted: '💵 COD Accepted',
    requestSariSari: 'Request sa Sari-Sari Store',
    searchPlaceholder: 'Hanapin: tapsilog, longsilog, bangsilog, baconsilog, barako, taho...',
    categories: {
      all: 'Lahat ng Menu',
      silog: 'Silog Meals',
      inumin: 'Barako & Taho',
      sari_sari: 'Sari-Sari Tindahan',
    },
    sariSariSubcategories: {
      all: 'Lahat',
      drinks: 'Inumin & Kape',
      noodles: 'Noodles & Pasta',
      pantry: 'Panluto & Pantry',
      personal_care: 'Personal Care',
      laundry: 'Panlaba',
    },
    sariSariBannerTitle: '🏪 Parating na ang Sari-Sari Tindahan sa Condo!',
    sariSariBannerBody:
      'Anong tingi essentials, lutong-bahay sangkap, o inumin ang gusto mong laging available sa Sunshine 100?',
    sariSariBannerCta: 'Mag-suggest sa Tindahan',
    soldOutToday: 'Ubos Na Today',
    voteNotify: 'Iboto / Notify',
    backTomorrow: 'Bukas Ulit',
    orderBtn: 'Idagdag',
    basketTitle: 'Bayong Mo • Libre Hatid sa Unit',
    basketSub: 'Sunshine 100 Towers 1, 2 & 3 • COD / GCash / Bank',
    checkoutConfirmedTitle: 'Salamat, Kapitbahay! Nakapila na sa Kusina',
    checkoutToPayTitle: 'Naka-save ang Order — Naghihintay ng Bayad',
    cartModalTitle: 'Bayong Mo',
    cartCheckoutBtn: (total) => `Mag-Checkout • ₱${total}`,
    stepAccountLabel: 'Account',
    stepAddressLabel: 'Address',
    stepPaymentLabel: 'Bayad',
    authStepTitle: 'Mag-Log In o Gumawa ng Account',
    authStepSubtitle: 'Mabilis na log-in at mobile verification bago mag-checkout',
    authLoginTab: 'Log In',
    authSignupTab: 'Gumawa ng Account',
    createAccountSendOtpBtn: 'Gumawa ng Account at Magpadala ng OTP',
    creatingAccountBtn: 'Ginagawa ang account...',
    verifyToContinueHint: (phone) =>
      `Konti na lang! I-verify ang ${phone} gamit ang 6-digit OTP para magpatuloy.`,
    addressStepTitle: 'Delivery o Pick-Up sa Lobby',
    addressStepSubtitle: 'Piliin kung paano mo gustong matanggap ang order mo',
    dropoffUnitDesc: 'Libreng hatid hanggang sa pinto ng unit mo sa Sunshine 100',
    dropoffLobbyDesc: 'Pick-up sa lobby (welcome ang residents at non-residents)',
    lobbyWhoLabel: 'Residente ka ba ng Sunshine 100?',
    lobbyResidentTab: '🏠 Resident',
    lobbyNonResidentTab: '👋 Non-Resident',
    lobbyTowerSelectLabel: 'Pumili ng Tower Lobby',
    lobbyUnitOptionalPlaceholder: 'Unit # (optional)',
    nonResidentWelcomeTitle: 'Welcome po ang mga non-resident!',
    nonResidentWelcomeBody:
      'Para sa mga non-resident at bisita, sa Tower 3 Lobby po ang pick-up ng inyong order.',
    nonResidentLockedLocation: 'Pick-up Location: Sunshine 100 • Tower 3 Lobby',
    continueToPaymentBtn: 'Magpatuloy sa Bayad',
    paymentStepTitle: 'Bayad at Request sa Kusina',
    paymentStepSubtitle: 'Piliin ang paraan ng bayad at i-confirm ang order',
    deliverToLabel: 'Ihahatid sa',
    pickUpAtLabel: 'Pick-up sa',
    editAddressBtn: 'Palitan',
    backBtn: 'Bumalik',
    checkoutTitle: 'Hatid sa Unit • Sunshine 100',
    checkoutSubtitle: '🛵 Libre Door-to-Door Condo Delivery • Pioneer St.',
    orderCodeLabel: 'Almusal Order Code',
    orderToPayBadge: 'Status: To Pay (Naghihintay ng Bayad)',
    orderToPayReminder:
      'Salamat sa iyong order! Paalala lang na sisimulan lamang itong iluto kapag nabayaran at na-confirm na ang bayad. Maaari ka ring mag-Cash on Delivery (COD) kung gusto mo.',
    orderEtaPrefix: 'Mainit pang ihahatid sa pinto ng unit mo in',
    orderEtaTime: '15–20 mins',
    orderEtaSuffix: '!',
    orderSlipTitle: 'Resibo / Order Slip (Optional i-send sa Viber)',
    copied: 'Nakopya!',
    copySlip: 'Copy Slip',
    copyNumber: 'Copy #',
    copy: 'Copy',
    viberLabel: 'Sinag S100 Viber / SMS:',
    backToMenu: 'Balik sa Almusal Menu',
    unitDeliveryLabel: 'Sunshine 100 Unit-to-Unit Hatid',
    freeLabel: 'LIBRE (₱0)',
    totalLabel: 'Kabuuan (Total)',
    towerUnitLabel: 'Sunshine 100 Tower & Unit',
    unitPlaceholder: 'Unit # (hal. 1812)',
    namePlaceholder: 'Pangalan / Nickname',
    contactPlaceholder: 'Mobile / Viber # (0917...)',
    contactCallNote: '📞 Makakaasa ng mabilis na tawag mula sa amin para ma-confirm ang order mo.',
    dropoffLabel: 'Saan Ihahatid?',
    dropoffUnit: '🚪 Hatid sa Pinto ng Unit',
    dropoffLobby: '🏢 Iwan / Pick-up sa Lobby',
    kitchenRequestLabel: '🍳 Kusina Request (One-tap)',
    quickRequests: [
      'Malasado (runny) egg',
      'Well-done egg',
      'Extra spiced suka',
      'Extra garlic bits',
      'Chili oil on side',
    ],
    notesPlaceholder: 'Iba pang bilin (hal. bawas tamis sa barako, dagdag suka)',
    paymentMethodLabel: 'Paraan ng Bayad',
    codPrompt: 'Magkano ang perang ibabayad para may handang panukli?',
    codTransferNote:
      '💡 Pwede rin ang GCash o Bank Transfer pagdating ng delivery — piliin lang ang "Sakto / Exact Cash".',
    codExact: 'Sakto / Exact Cash',
    codBill: (bill) => `May ₱${bill} bill`,
    gcashRefPlaceholder: 'Last 4 digits ng GCash Ref #',
    bankRefPlaceholder: 'InstaPay / Bank Transfer Ref #',
    payLaterLabel: 'Mamaya na mag-attach ng payment reference',
    payLaterHint:
      'Malalagay muna sa "To Pay" ang order at iluluto kapag nabayaran na.',
    submittingOrder: 'Pinapadala na sa Kusina...',
    submitOrder: (total) => `I-order na ang Almusal • ₱${total}`,
    orderErrorFallback: 'May error sa pag-place ng order mo.',
    slipHeader: (code) => `☀️ SINAG S100 ALMUSAL ORDER #${code}`,
    slipDropoffLabel: '🚪 Hatid:',
    slipDropoffUnit: 'Hatid sa Pinto ng Unit',
    slipDropoffLobby: 'Iwan / Pick-up sa Lobby',
    slipNotesLabel: '📝 Request:',
    slipDeliveryLine: '🛵 Condo Unit Delivery: LIBRE (FREE)',
    slipTotalLabel: '💰 KABUUAN:',
    slipPaymentLabel: '💳 Bayad:',
    slipStatusToPay: '⏳ Status: TO PAY (Iluluto kapag nabayaran na)',
    slipCodChange: (bill) => ` (Sukli para sa ₱${bill})`,
    slipCodExact: ' (Sakto / Transfer on delivery)',
    slipSendingScreenshot: 'Sending screenshot',
    slipPayLater: 'To pay — mamaya magpapadala ng reference',
    wishlistTitle: '🏪 Tindahan Wishlist ng Kapitbahay',
    wishlistSubtitle:
      'Iboto o i-request ang sari-sari items na gusto mong ma-stock sa Sunshine 100',
    wishlistPlaceholder: 'Hal. Toyo/suka, SkyFlakes, Yakult, mantika...',
    wishlistSubmit: '+ Idagdag sa Listahan ng Tindahan',
    wishlistRequestedFrom: (tower) => `Request mula sa ${tower}`,
    customizeTitle: 'Piliin ang Itlog at Kanin',
    eggChoiceLabel: '🍳 Pili ng Itlog',
    riceChoiceLabel: '🍚 Pili ng Kanin',
    extraEggLabel: '➕ Extra Itlog (+₱25)',
    extraRiceLabel: '➕ Extra Kanin',
    extraSidesLabel: '🥗 Dagdag Side',
    addAtcharaLabel: 'Dagdag Atchara (Add Atchara)',
    requiredBadge: 'Required • Pumili ng 1',
    optionalBadge: 'Optional',
    quantityLabel: 'Dami',
    addToBasket: (total) => `Idagdag sa Basket • ₱${total}`,
    selectOptionsHint: 'Pumili muna ng itlog at kanin',
    inBasketBadge: (count) => `${count} sa bayong`,
    addMoreBtn: 'Dagdag',
    customizeHint: 'May pili ng itlog at kanin',
    myOrdersBtn: 'Orders Ko',
    loginBtn: 'Log In',
    logoutBtn: 'Log Out',
    accountSectionLabel: '🔐 Account Mo (Para Ma-track ang Order)',
    createAccountTab: 'Unang Order / Sign Up',
    returningLoginTab: 'May Account Na',
    usernamePlaceholder: 'Username (hal. juan1812)',
    passwordPlaceholder: 'Password (min. 6 characters)',
    accountSignupHint:
      'Gumawa ng account para ma-track ang order at makapag-submit ng payment ref. Magte-text kami ng 6-digit OTP sa number mo.',
    accountLoginHint:
      'Ilagay ang username at password mo para ma-link ang order na ito sa account mo.',
    loginModalTitle: 'Mag-Log In sa Sinag S100',
    loginModalSubtitle: 'I-track ang mga order at mag-submit ng payment reference',
    loggingIn: 'Nagla-log in...',
    loginSubmit: 'Log In',
    loginTabMobile: '📱 Mobile OTP',
    loginTabPassword: '🔑 Username',
    mobileLoginHint:
      'Ilagay ang mobile number na naka-link sa account mo. Magte-text kami ng 6-digit login OTP.',
    sendLoginOtpBtn: 'Magpadala ng Login OTP',
    sendingLoginOtp: 'Nagpapadala...',
    enterLoginOtpHint: (phone) =>
      `Magte-text kami ng 6-digit login OTP sa ${phone} maya-maya. Ilagay ito dito kapag natanggap na:`,
    changeNumberBtn: 'Palitan',
    verifyLoginOtpBtn: 'I-verify at Mag-Log In',
    myOrdersTitle: 'Mga Order Ko',
    myOrdersEmpty: 'Wala ka pang order. Pumili na sa menu para mag-order!',
    otpBannerTitle: 'I-verify ang Mobile Number Mo',
    otpBannerSubtitle:
      'Magte-text kami ng 6-digit OTP sa number mo maya-maya. Ilagay ito dito kapag natanggap na:',
    otpPlaceholder: '6-digit OTP',
    otpVerifyBtn: 'I-verify',
    otpVerifying: 'Vine-verify...',
    otpResendBtn: 'Magpa-send Ulit ng OTP',
    otpResentNotice: 'Naipadala na ang request para sa bagong OTP! Hintayin ang text namin.',
    otpVerifiedBadge: 'Verified Kapitbahay',
    attachRefTitle: 'Mag-attach ng Payment Reference',
    attachRefSubmit: 'I-submit ang Ref #',
    switchToCodBtn: 'Gawing COD na lang',
    updatingPayment: 'Ina-update...',
    statusLabels: {
      to_pay: 'To Pay (Babayaran Pa)',
      pending: 'Natanggap na ang Order',
      preparing: 'Niluluto sa Kusina',
      out_for_delivery: 'Paakyat na sa Unit',
      delivered: 'Nahatid Na',
      complete: 'Kumpleto Na',
      cancelled: 'Cancelled',
    },
    networkErrorBanner:
      'May problema sa internet: Hindi maka-connect sa server sa loob ng 2s. Paki-check ang connection at i-retry.',
    retryBtn: 'I-retry',
    viewMyOrdersBtn: 'Pumunta sa Account Ko',
    backToStorefront: 'Balik sa Menu',
    refreshOrdersBtn: 'I-refresh',
    messageKitchenLink: 'Mag-message sa Kusina',
    chatButtonLabel: 'Chat',
    chatTitle: 'Sinag S100 Live Chat',
    chatSubtitle: 'Live na sagot mula sa kusina • Kusang nabubura after 24h',
    chatWelcome:
      'Hi Kapitbahay! May tanong ka ba sa menu, delivery, o order mo? Mag-message lang dito!',
    chatPlaceholder: 'Mag-type ng message...',
    chatSendBtn: 'Send',
    chatRegarding: (code) => `Tungkol sa Order #${code}`,
    chatClearBtn: 'Clear',
    reviewsCountLink: (count) =>
      count === 1 ? '1 review' : `${count} reviews`,
    reviewsEmptyLink: 'Wala pang review • Maunang mag-review',
    reviewsViewLink: 'Tingnan ang mga review',
    reviewsSectionTitle: 'Reviews ng mga Kapitbahay',
    backToItemBtn: 'Balik sa Item',
    writeReviewTitle: 'Mag-iwan ng Review',
    editReviewTitle: 'I-update ang Review Mo',
    reviewCommentPlaceholder: 'Kumusta ang lasa? Mag-share ng review para sa kapitbahay...',
    submitReviewBtn: 'I-post ang Review',
    updateReviewBtn: 'I-update ang Review',
    submittingReviewBtn: 'Sine-save...',
    loginToReviewHint: 'Mag-log in muna para makapag-rate at makapag-review.',
    loadingReviews: 'Kinukuha ang reviews...',
    noReviewsYetBody: 'Wala pang review para dito. Ikaw na ang maunang mag-share ng feedback!',
    reviewSavedMsg: 'Salamat sa review mo!',
    activeOrdersCount: (count) => `${count} Active`,
    trackerActiveOrder: 'ACTIVE ORDER',
    trackerAwaitingRefBadge: 'Naghihintay ng Payment Ref',
    trackerToPayPill: (amount) => `To Pay • ₱${amount}`,
    trackerPaidPill: (amount) => `Bayad • ₱${amount}`,
    trackerCodPill: (amount) => `COD • ₱${amount}`,
    trackerStepPlaced: 'Order Placed',
    trackerStepPaymentPending: 'Payment Pending',
    trackerStepPaymentSub: 'Mag-attach ng Ref',
    trackerStepPaymentSent: 'Naipadala ang Bayad',
    trackerStepPreparing: 'Niluluto',
    trackerStepOnTheWay: 'Paakyat Na',
    trackerStepDelivered: 'Nahatid Na',
    trackerCaptionToPay: 'Est. Delivery: 15–20 mins • Naghihintay ng Bank/GCash verification',
    trackerCaptionPending: 'Est. Delivery: 15–20 mins • Natanggap na sa aming kusina',
    trackerCaptionPreparing: 'Est. Delivery: 15–20 mins • Bagong niluluto ang almusal mo',
    trackerCaptionOnTheWay: (dest) => `Malapit na • Papunta na sa ${dest}`,
    trackerCaptionDelivered: 'Nahatid na • Buksan ang detalye para makumpleto',
    trackerAttachPaymentBtn: 'Mag-attach ng Bayad',
    trackerCompleteOrderBtn: 'Kumpletuhin ang Order',
    trackerCompletingOrder: 'Kinukumpleto...',
    trackerMessageKitchenBtn: 'Message Kusina',
    trackerViewDetails: 'Tingnan ang Detalye',
    trackerHideDetails: 'Itago ang Detalye',
    trackerOpenOrdersPage: 'Tingnan sa Account Ko',
    trackerOrderItemsLabel: 'Mga Order',
    trackerOrderItemsCount: (count) =>
      count === 1 ? 'Mga Order (1 item)' : `Mga Order (${count} items)`,
    trackerPaymentSummaryTitle: 'Buod ng Bayad',
    trackerSubtotalLabel: 'Subtotal',
    trackerDeliveryFeeLabel: 'Delivery Fee',
    trackerCashOnDeliveryFull: 'Cash on Delivery',
    trackerDeliveryInfoTitle: 'Impormasyon ng Delivery',
    trackerDeliveryAddressLabel: 'Address ng Delivery:',
    trackerPickupAddressLabel: 'Lokasyon ng Pick-up:',
    trackerContactLabel: 'Contact:',
    trackerChatWithStoreBtn: 'Chat sa Kusina',
    trackerOrderHistoryBtn: 'Mga Order',
    trackerPaymentLabel: 'Bayad',
    trackerNotesLabel: 'Request sa Kusina',
    trackerDeliverToDoor: 'Hatid sa Pinto',
    trackerLobbyPickup: 'Lobby Pick-up',
    trackerMoreItems: (count) => `+${count} pa`,
    trackerMinimizeLabel: 'I-minimize ang order tracker',
    trackerExpandLabel: 'Buksan ang order tracker',
    trackerDismissLabel: 'Isara ang order tracker',
    myAccountBtn: 'Account Ko',
    accountPageTitle: 'Aking Account',
    accountPageSubtitle: 'My Account',
    editProfileBtn: 'Edit Profile',
    editProfileTitle: 'I-edit ang Profile',
    editProfileSubtitle: 'I-update ang delivery details mo sa Sunshine 100',
    saveProfileBtn: 'I-save',
    savingProfileBtn: 'Sine-save...',
    profileSavedMsg: 'Na-update na ang profile mo!',
    accountOrdersSubtitle: 'Active status vs. Order History',
    ordersCountLabel: (count) =>
      count === 1 ? '(1 Order)' : `(${count} Orders)`,
    activeBadgeLabel: 'ACTIVE',
    toPayBadgeLabel: 'TO PAY',
    paidViaGcash: 'Paid via GCash',
    paidViaBank: 'Paid via Bank Transfer',
    cashOnDeliveryShort: 'Cash on Delivery',
    riderHeadingTo: (dest) => `Papunta na ang rider sa ${dest}`,
    kitchenPreparingNote: 'Bagong niluluto ang almusal mo sa kusina',
    orderReceivedNote: 'Natanggap na ang order at nakapila sa kusina',
    awaitingPaymentNote: 'Naghihintay ng payment reference bago iluto',
    reviewsGivenTitle: 'Mga Review na Binigay',
    reviewsGivenSubtitle: 'Reviews Given',
    reviewsCountBadge: (count) =>
      count === 1 ? '(1 Review)' : `(${count} Reviews)`,
    reviewsGivenEmpty:
      'Wala ka pang review sa menu. Mag-order ng paboritong almusal at i-share ang rating mo!',
    browseMenuBtn: 'Tingnan ang Menu',
    addReviewBtn: 'Mag-review',
    editYourReviewBtn: 'I-edit ang Review',
    reviewedBadge: 'Na-review na',
    orderCompletedReviewBanner: 'Kumpleto na ang order! Salamat, Kapitbahay.',
    rateOrderModalTitle: 'Kumusta ang almusal mo?',
    rateOrderModalSubtitle: 'Mag-iwan ng rating para sa mga item sa order na ito',
    tapStarToRate: 'Pindutin ang star para mag-rate',
    submitReviewsBtn: (count) =>
      count > 1 ? `I-post ang ${count} Reviews` : 'I-post ang Review',
    maybeLaterBtn: 'Mamaya Na',
    noReviewableItemsMsg:
      'Hindi na available sa menu ang mga item na ito para ma-review.',
    reviewPhotosLabel: 'Mga Larawan (1–3 optional)',
    addPhotosBtn: 'Magdagdag ng Photo',
    uploadingPhotosBtn: 'Ina-upload...',
    reviewPhotosHint: 'JPG, PNG o WebP • hanggang 3 photos (max 5MB bawat isa)',
    reviewPhotoTypeError: 'JPG, PNG, o WebP na larawan lang ang pwede.',
    reviewPhotoSizeError: 'Hanggang 5MB lang bawat larawan.',
    reviewPhotoLimitError: 'Hanggang 3 larawan lang bawat review.',
    promoBannerSlides: [
      {
        badge: 'LIBRE HATID HANGGANG PINTO NG UNIT!',
        title: 'Magandang umaga, Kapitbahay!',
        body: 'Mainit na Silog, Pandesal at Kapeng Barako door-to-door delivery. 15–20 mins • Towers 1, 2 & 3',
        footer: 'Bagong luto mula sa Sunshine 100 • Walang minimum order',
      },
      {
        badge: 'MADALING PARAAN NG BAYAD',
        title: 'COD, GCash o Bank Transfer',
        body: 'Pwede mag-cash sa pinto o mag-attach ng GCash / InstaPay reference anumang oras dito sa account mo.',
        footer: 'Libreng hatid sa Towers 1, 2 & 3',
      },
      {
        badge: 'PARATING NA ANG SARI-SARI TINDAHAN',
        title: 'Tingi Essentials sa Loob ng Condo',
        body: 'Iboto ang mga meryenda, inumin, at sangkap na gusto mong laging available sa Sunshine 100.',
        footer: 'Pumunta sa Menu para mag-suggest sa Wishlist',
      },
    ],
  },
};
