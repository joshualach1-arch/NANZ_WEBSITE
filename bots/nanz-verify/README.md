# NANZ VERIFY Discord Bot

A small, dedicated Discord bot for posting the official NANZ LINK verification panel. OAuth, identity storage and Verified-role/nickname synchronization are performed by the website's Supabase Edge Function — not by this bot.

## Requirements

- Windows 10/11 and Python 3.10+
- A separate Discord application and bot user named **NANZ VERIFY**
- Bot invited to the official NANZ server
- Website verification page deployed at https://nanz-clan.com/verify

## 1. Create the Discord bot

1. Open https://discord.com/developers/applications
2. Click **New Application** and name it `NANZ VERIFY`.
3. Open **Bot** → **Reset Token** / **Copy Token**. Store it privately.
4. Under **OAuth2 → URL Generator**, select the `bot` scope.
5. Select these bot permissions only: **View Channels**, **Send Messages**, **Embed Links**, **Read Message History**.
6. Open the generated invite URL and add NANZ VERIFY to **NANZ | CLAN BATTLES**.
7. No privileged Gateway intents are required for this bot.

Never share the token or commit your .env file.

## 2. Configure and start (Windows)

1. Copy `.env.example` to `.env`.
2. Paste the token into `DISCORD_BOT_TOKEN`.
3. Keep the configured NANZ guild ID, and keep `VERIFY_URL=https://nanz-clan.com/verify`.
4. Optional: set `BOT_OWNER_ID` to your numeric Discord user ID for an owner-only setup command.
5. Double-click `START_NANZ_VERIFY.bat`.

The first start creates a local virtual environment and installs the dependencies. Keep the console window running.

## 3. Post the verification panel

1. Create or choose the public `#🛡️・verify` channel.
2. Give NANZ VERIFY View Channel, Send Messages and Embed Links in that channel.
3. Run `/setup-verify` and select the channel.
4. The bot posts the official NANZ LINK security explanation and a button linking to the website.
5. Pin the panel and restrict ordinary members from sending messages in that channel if desired.

The bot also provides `/verify-info`.

## 4. OAuth and role synchronization

The website backend handles Discord OAuth, Roblox OAuth, identity uniqueness, and server role synchronization. The Edge Function must use this bot's token in the secret `NANZ_DISCORD_BOT_TOKEN` (the secret name is retained for compatibility). Give this bot **Manage Roles** and **Manage Nicknames** and move its highest role above the new `NANZ LINK VERIFIED` role. It should not be given Administrator.

The role ID and guild ID are configured as Supabase Edge Function secrets, not in this bot's .env. The user must already be a member of NANZ; the backend does not invite users automatically.

## 5. Important behavior

- The bot only posts the verification panel and answers the info command.
- It does not collect passwords, tokens or Roblox credentials.
- It does not grant roles directly from button clicks; the server-side OAuth flow does that after account verification.
- Do not remove Bloxlink or old verification roles until staff have tested the new system and migrated members.

## Troubleshooting

- Command missing: wait a moment, restart the bot, and confirm it is invited to the right server.
- Panel not posting: check channel permissions (View Channel, Send Messages, Embed Links).
- Role not assigned: check the Supabase secret token, guild ID, role ID and bot role hierarchy.
- Nickname not changed: ensure Manage Nicknames is enabled. Discord may prevent changing the server owner's nickname.
