<div align="center">

<img src="assets/corelogo.png" alt="QChat" width="96" />

# QChat

**Quark, your AI assistant, on iOS and Android.**

The mobile app for [QChat](https://www.chatqxt.com), by [OpenQCore](https://www.openqcore.com).

![Expo](https://img.shields.io/badge/Expo-SDK%2057-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.86-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Platforms](https://img.shields.io/badge/platforms-iOS%20%7C%20Android-lightgrey)

</div>

---

## What's inside

| | |
|---|---|
| **Chat with Quark** | Streaming replies, Markdown with syntax-highlighted code, a code panel and a document preview panel. |
| **Models and effort** | Choose the model and how hard it thinks, per message. |
| **Attachments** | Camera, photo library and files, straight into the conversation. |
| **Voice** | Talk to Quark hands-free through the voice orb. |
| **Memory** | See, manage and clear what Quark remembers about you. |
| **Projects and chats** | Folders for chats, search, rename, star, share, delete. |
| **Workspaces** | Switch between personal and team spaces; members and agents per workspace. |
| **Notifications** | Push notifications for replies and an in-app activity feed. |
| **Security** | Optional Face ID / fingerprint lock; tokens kept in the iOS Keychain / Android Keystore. |
| **Export** | Export conversations to Word (.docx). |
| **9 languages** | English, Arabic (full RTL), French, German, Spanish, Italian, Portuguese, Turkish and Albanian. |

## Sign-in

- Email and password, with sign-up
- Google and Microsoft

The app talks to the same OpenQCore API as [chatqxt.com](https://www.chatqxt.com) (`https://api.openqcore.com`), so an account works in both.

## Getting started

**Requirements:** Node.js 20+, and either a phone with a development build, an Android emulator or an iOS simulator (macOS).

```bash
npm install
npx expo start -c
```

Then press `a` for Android, `i` for iOS, or scan the QR code with a development build on your phone.

> Some features (biometric lock, push notifications, audio) need a **development build**, not Expo Go.

### Development build

```bash
npx eas build --profile development --platform android   # or ios
```

### Release build

```bash
npx eas build --profile production --platform all
npx eas submit --profile production --platform all
```

Build profiles live in [`eas.json`](eas.json); app settings in [`app.json`](app.json).

## Project structure

```
src/
├── app/                 # Screens (expo-router): index, login, chat
├── components/
│   ├── chat/            # Messages, Markdown, code and document panels
│   ├── conversations/   # Sidebar: chats, projects, agents, members, workspaces
│   └── settings/        # Appearance, AI behaviour, memory, notifications, security
├── context/             # Theme, language, workspace, security, sound, agent runtime
├── hooks/               # Data and streaming hooks (TanStack Query)
├── lib/
│   └── api/             # OpenQCore API client: auth, chat stream, sessions, voice…
├── i18n/                # Translations (9 locales)
└── constants/           # Colours, sizes, theme tokens
assets/                  # App icon, fonts, sounds, Lottie animations
```

## Tech

[Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/) · React Native 0.86 · React 19 · expo-router · TanStack Query · Reanimated 4 · expo-secure-store · expo-local-authentication · expo-notifications · expo-audio

## Contributing

This is a private OpenQCore repository. Expo's APIs change between SDKs, so check the [SDK 57 docs](https://docs.expo.dev/versions/v57.0.0/) before writing code (see [`AGENTS.md`](AGENTS.md)).

## License

Copyright © 2026 OpenQCore. All rights reserved.

This code is proprietary and confidential. No part of it may be copied, modified or distributed without written permission from OpenQCore.
