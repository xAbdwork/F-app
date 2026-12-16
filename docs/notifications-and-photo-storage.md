# Farooqies notifications and photo storage

## Farooqies

- **Photos and videos:** The files are stored in a private Cloudflare R2 bucket. Neon PostgreSQL stores the family, album, event, and file records—not the photo bytes. The API checks access and gives an authorized member a short-lived link to view a file.
- **Notifications:** Events and shared moments create in-app notification records. Firebase Cloud Messaging sends phone alerts to registered devices that have opted in. Each phone must allow notifications. Birthday reminders are scheduled by Vercel; adding a birthday to a profile can also create a family notification when it is shared with the family.
- **Privacy:** Access is limited through family sign-in, API authorization, and private storage links. Photos are **not end-to-end encrypted**: the app’s backend and storage provider handle the files to deliver them.

## WhatsApp photo storage

WhatsApp keeps chat messages and media on users’ devices. People can optionally save received photos to their phone’s gallery. Chat backups can also store messages and media in Google Account storage on Android or iCloud on iPhone. WhatsApp offers end-to-end encrypted backups, which must be enabled and protected with a passkey, password, or 64-digit key. [WhatsApp: encrypted backups](https://faq.whatsapp.com/490592613091019/), [WhatsApp: manage storage](https://faq.whatsapp.com/5503646096388294/).

WhatsApp is organized around chats; Farooqies is organized around shared family albums and memories. Farooqies currently stores those shared files in R2, not on each family member’s phone. [WhatsApp: restore chat history](https://faq.whatsapp.com/618575946635920/).
