# Trego App Sharing Feature Setup

## Overview
Professional sharing functionality has been added to both Car and House detail screens. Users can share property details via social media with intelligent deep linking.

## Features Implemented

### 1. Share Button
- ✅ Added to both Car Detail and House Detail screens
- ✅ Available for everyone (owners and users)
- ✅ Professional green styling with share icon
- ✅ Multi-language support (English, French, Spanish)

### 2. Share Content
- ✅ Rich property details in share message
- ✅ Car: Brand, model, price, location
- ✅ House: Type, bedrooms, bathrooms, price, location
- ✅ Professional formatting with emojis
- ✅ Call-to-action to download app

### 3. Deep Linking
- ✅ Custom URL scheme: `trego://type/id`
- ✅ Fallback to app stores if app not installed
- ✅ Landing page for web sharing
- ✅ Mobile detection and auto-redirect

## Files Modified

### Mobile App
- `src/screens/carDetailScreen/CarDetailScreen.js` - Added share functionality
- `src/screens/houseDetailScreen/HouseDetailScreen.js` - Added share functionality
- `src/languages/en.json` - Added "share" translation
- `src/languages/fr.json` - Added "Partager" translation
- `src/languages/es.json` - Added "Compartir" translation

### Web Landing Page
- `public/share-landing.html` - Professional landing page for shared links

## Setup Instructions

### 1. Domain Configuration
Replace `https://yourdomain.com` in the share URLs with your actual domain:
- Car Detail Screen: Line 143
- House Detail Screen: Line 165

### 2. App Store Links
Update the app store links in `share-landing.html`:
- iOS: Replace with your App Store URL
- Android: Replace with your Google Play Store URL

### 3. Deep Link Scheme
Configure your app to handle the `trego://` URL scheme:
- iOS: Add URL scheme in Info.plist
- Android: Add intent filter in AndroidManifest.xml

### 4. Web Hosting
Host the `share-landing.html` file on your domain:
- Upload to your web server
- Ensure HTTPS is enabled
- Test the landing page functionality

## Share URL Format
```
https://yourdomain.com/share-landing.html?type=car&id=PROPERTY_ID
https://yourdomain.com/share-landing.html?type=house&id=PROPERTY_ID
```

## Deep Link Format
```
trego://car/PROPERTY_ID
trego://house/PROPERTY_ID
```

## User Experience Flow

1. **User taps Share button** → Native share sheet opens
2. **User shares link** → Link sent via chosen platform
3. **Recipient clicks link** → Landing page opens
4. **Mobile users** → Auto-attempts to open app
5. **App not installed** → Redirects to app store
6. **App installed** → Opens specific property in app

## Professional Features

- 🎨 Beautiful gradient design
- 📱 Mobile-responsive layout
- 🚀 Fast loading and smooth animations
- 🔄 Intelligent fallback handling
- 🌍 Multi-language support
- 📊 Property details display
- 🎯 Clear call-to-action buttons

## Testing

1. Test share button on both car and house detail screens
2. Verify share content includes all property details
3. Test landing page on mobile and desktop
4. Verify deep linking works with app installed
5. Verify app store redirect when app not installed
6. Test in different languages

## Notes

- Share button is always visible (not just for non-owners)
- Uses native React Native Share API
- Professional styling with success color theme
- Comprehensive error handling
- SEO-friendly landing page

