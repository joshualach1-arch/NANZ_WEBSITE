# NANZ VERIFY — Einrichtung auf Windows

## 1. Bot erstellen

1. Öffne https://discord.com/developers/applications.
2. Klicke **New Application** und nenne sie **NANZ VERIFY**.
3. Öffne **Bot** und erstelle/kopiere den Bot-Token.
4. Unter **OAuth2 → URL Generator** den Scope `bot` auswählen.
5. Nur diese Rechte auswählen: **View Channels**, **Send Messages**, **Embed Links**, **Read Message History**.
6. Den Bot über den generierten Link auf deinen Server **NANZ | CLAN BATTLES** einladen.
7. Privileged Gateway Intents werden nicht benötigt.

## 2. Dateien konfigurieren

1. Kopiere `.env.example` zu `.env`.
2. Trage den Token bei `DISCORD_BOT_TOKEN` ein.
3. Die Server-ID und Website-URL sind bereits eingetragen.
4. Optional deine Discord-Benutzer-ID bei `BOT_OWNER_ID` eintragen.
5. Starte `START_NANZ_VERIFY.bat`.

## 3. Verify-Nachricht senden

1. Erstelle den Kanal `#🛡️・verify`.
2. Gib NANZ VERIFY dort **View Channel**, **Send Messages** und **Embed Links**.
3. Starte den Bot und führe `/setup-verify` aus.
4. Wähle den Verify-Kanal.
5. Der Bot postet die NANZ LINK-Nachricht mit dem Button zur Website.
6. Pinne die Nachricht bei Bedarf.

## 4. Rolle synchronisieren

Der Bot-Token von NANZ VERIFY kommt zusätzlich in Supabase Edge Function Secrets unter `NANZ_DISCORD_BOT_TOKEN`. Die Rolle `NANZ LINK VERIFIED` muss unterhalb der höchsten Bot-Rolle liegen. Gib dem Bot **Manage Roles** und **Manage Nicknames**, aber nicht Administrator.

Die Roblox-/Discord-Verknüpfung und die Rollenvergabe erfolgen sicher im Supabase-Backend, nicht durch den Button.
