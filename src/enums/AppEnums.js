export const SCREEN = {
  SPLASH: 'SplashScreen',
  LOGIN: 'LoginScreen',
  REGISTER: 'RegisterScreen',
  LEGACY_LOGIN: 'LegacyLoginScreen', // Added for old users (phone login)
  ONBAORDING: 'OnBoardingScreen',
  OTP: 'OtpScreen',
  HOME: 'HomeScreen',
  ADD_PRODUCT: 'AddProductScreen',
  SETTING: 'SettingScreen',
  MY_LISTENING_CAR: 'MyListeningHouseScreen',
  MY_LISTENING_HOUSE: 'MyListeningCarScreen',
  CAR_DETAILS: 'CarDetailScreen',
  SELLER_PROFILE: 'SelelrProfileScreen',
  HOUSE_DETAILS: 'HouseDetailScreen',
  ADD_CAR: 'AddCarScreen',
  ADD_HOUSE: 'AddHouseScreen',
  SELLER_LISTING: 'SellerListingScreen',
  EDIT_PROFILE: 'EditProfileScreen',
  DELETE_ACCOUNT: 'DeleteAccountScreen',
  FORGOT_PASSWORD: 'ForgotPasswordScreen',
  RESET_PASSWORD: 'ResetPasswordScreen',
  REVIEWS: 'ReviewScreen',
  CHAT: 'ChatScreen',
  MESSAGES: 'MessagesScreen',
  RESERVATIONS: 'ReservationsScreen',
  SAVED_OFFERS: 'SavedOffersScreen',
  NOTIFICATIONS: 'NotificationsScreen',
  ORDER: 'OrderScreen',
  PAYMENT: 'PaymentScreen',
  PAYMENT_SUCCESS: 'PaymentSuccessScreen',
  RESERVATIONS_REQUESTS: 'ReservationRequestsScreen',
  SALE_REQUESTS: 'SaleRequestsScreen',
  ITEM_LIST: "ItemListScreen",
  WALLET: 'WalletScreen',
  WITHDRAWAL_METHOD: 'WithdrawalMethodScreen',
  RESERVATION_DETAILS: 'ReservationDetailsScreen'
}

export const TAB = {
  BOTTOM: 'BottomNavigator',
}

export const HomeDetails = {
  HomeTabs : [
    { title: "realEstate", },
    { title: "vehicles", },
  ],
  Sections : [
    { title: "featureforyou", },
    { title: "apartmentsFurnishedRooms", },
    { title: "vehicles", },
  ]
};

export const KEYBOARD_TYPE = {
  DEFAULT: 'default',
  DECIMAL_PAD: 'decimal-pad',
  NUMERIC: 'numeric',
  EMAIL: 'email-address',
  PHONE_PAD: 'phone-pad',
  URL: 'url',
}

export const FIREBASE_COLLECTION = {
  USERS: 'users',
  CARS: 'Cars',
  HOUSES: 'Houses',
  REVIEWS: 'Reviews',
  INTERACTION_LOGS: 'InteractionLogs',
  CHATS: 'chats',
  MESSAGES: 'messages',
  OFFERS: 'offers',
  RESERVATIONS: 'reservations',
  NOTIFICATIONS: 'notifications',
  WALLET_TRANSACTIONS: 'walletTransactions',
  WITHDRAWAL_REQUESTS: 'withdrawal_requests',
}

export const FIREBASE_ERROR = {
  EMAIL_ALREADY_EXISTS: 'auth/email-already-in-use',
  WRONG_PASSWORD: 'auth/wrong-password',
  NO_USER_FOUND: 'auth/user-not-found',
  INVALID_EMAIL: 'auth/invalid-email',
  WEAK_PASSWORD: 'auth/weak-password',
  INVALID_LOGIN: 'auth/invalid-login',
  INVALID_CREDENTIAL: 'auth/invalid-credential',
  PHONE_NOT_FOUND: 'auth/phone-not-found', // Added for legacy users
}

export const STORAGE = {
  IMAGES: 'images',
  USERS: 'users',
  CARS: 'cars',
  HOUSES: 'houses',
  ATTACHMENTS: 'attachments',
  TEST: 'test'
}

export const KEYS = {
  LANGUAGE: '@language',
  USER: '@user',
}

export const BASE_URL = 'https://trego-self.vercel.app/'
export const IMAGE_UPLOAD_URL = "https://us-central1-trego-2.cloudfunctions.net/webApp/"

export const ROUTES = {
  REGISTER: 'register',
  LOGIN: 'login',
  LEGACY_LOGIN: 'legacy-login',
  CHECK_PHONE: 'check-phone',
  ADD_EMAIL_TO_LEGACY: 'add-email-to-legacy', // Added for migration
  VERIFY_OTP: 'verify-otp',
  DELETE_ACCOUNT: 'delete-account',
  SEND_REST_OTP: 'forgot-password/send-otp',
  SEND_OTP : 'send-otp',
  VERIFY_SEND_OTP : 'verify-send-otp',
  VERIFY_RESET_OTP: 'forgot-password/verify-otp',
  RESET_PASSWORD: 'forgot-password/reset-password',
  SEND_NOTIFICATION: 'send-notification',
  SEND_MULTICAST: 'send-multicast',
  UPLOAD_IMAGE: 'upload/upload-image'
}

export const REAL_ESTATE_TYPES = {
  APARTMENT: "apartmentsFurnishedRooms",
  FURNISHED_HOUSE: "FurnishedHouse",
  UNFURNISHED_APARTMENT: "Apartment/UnfurnishedRoom",
  UNFURNISHED_HOUSE: "UnfurnishedHouse",
  MOTEL: "Motel",
  HOTEL: "Hotel",
  OFFICE: "Office/CommercialSpace",
  LAND: "Land"
};

export const VEHICLE_TYPES = {
  CAR: "Car",
  MOTORCYCLE: "Motorcycle",
  TRICYCLE: "Tricycle",
  PICKUP: "Pickup Truck",
  TRUCK: "Truck",
  BUS: "Bus / Minibus",
  TRACTOR: "Tractor",
  CONSTRUCTION: "Construction Vehicle",
  TRAILER: "Trailer",
  JETSKI: "Jetski",
  BOAT: "Boat",
  ATV: "Quad or ATV",
  SCOOTER: "Bicycle or Scooter"
};
