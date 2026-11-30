import os
import logging
from urllib.parse import urlparse

import discord
from discord import app_commands
from discord.ext import commands
from dotenv import load_dotenv

load_dotenv()

TOKEN = os.getenv("DISCORD_BOT_TOKEN", "").strip()
GUILD_ID = int(os.getenv("DISCORD_GUILD_ID", "0") or "0")
VERIFY_URL = os.getenv("VERIFY_URL", "https://nanz-clan.com/verify").strip()
OWNER_ID = int(os.getenv("BOT_OWNER_ID", "0") or "0")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | NANZ VERIFY | %(levelname)s | %(message)s",
)
log = logging.getLogger("nanz-verify")

intents = discord.Intents.none()
intents.guilds = True


def valid_verify_url(value: str) -> bool:
    parsed = urlparse(value)
    return parsed.scheme == "https" and parsed.netloc == "nanz-clan.com" and parsed.path.rstrip("/") == "/verify"


class NanzVerifyBot(commands.Bot):
    def __init__(self):
        super().__init__(command_prefix="!", intents=intents)

    async def setup_hook(self):
        if GUILD_ID:
            guild = discord.Object(id=GUILD_ID)
            self.tree.copy_global_to(guild=guild)
            synced = await self.tree.sync(guild=guild)
            log.info("Synced %s application commands to guild %s", len(synced), GUILD_ID)
        else:
            synced = await self.tree.sync()
            log.info("Synced %s global application commands", len(synced))

    async def on_ready(self):
        log.info("Logged in as %s (%s)", self.user, self.user.id if self.user else "unknown")


bot = NanzVerifyBot()


def build_verify_embed() -> discord.Embed:
    embed = discord.Embed(
        title="🛡️  NANZ LINK — Official Account Verification",
        description=(
            "Welcome to **NANZ | CLAN BATTLES**.\n"
            "Link your Discord and Roblox accounts to receive your official **NANZ LINK VERIFIED** role.\n\n"
            "Your account data is handled securely. You stay in control and approve each connection yourself."
        ),
        color=discord.Color.from_rgb(30, 104, 255),
    )
    embed.add_field(
        name="🔐 What we receive",
        value=(
            "**Discord:** your Discord user ID and basic account identity.\n"
            "**Roblox:** your Roblox user ID, username, display name and public profile picture."
        ),
        inline=False,
    )
    embed.add_field(
        name="🚫 What we do NOT access",
        value=(
            "We never ask for or receive your Roblox password.\n"
            "We do not request access to your inventory, Robux, friends, private messages, "
            "or the ability to change your Roblox account."
        ),
        inline=False,
    )
    embed.add_field(
        name="⚙️ How it works",
        value=(
            "1. Sign in with Discord.\n"
            "2. Authorize your Roblox profile on the official Roblox page.\n"
            "3. Confirm the NANZ server.\n"
            "4. Return to Discord — your verified role is synchronized."
        ),
        inline=False,
    )
    embed.set_footer(text="NANZ LINK • Secure identity connection • nanz-clan.com")
    return embed


class VerifyView(discord.ui.View):
    def __init__(self):
        super().__init__(timeout=None)
        self.add_item(
            discord.ui.Button(
                label="Continue to NANZ VERIFY",
                style=discord.ButtonStyle.link,
                url=VERIFY_URL,
                emoji="🛡️",
            )
        )
        self.add_item(
            discord.ui.Button(
                label="Read Privacy Information",
                style=discord.ButtonStyle.link,
                url="https://nanz-clan.com/verify",
                emoji="🔒",
            )
        )


@bot.tree.command(
    name="setup-verify",
    description="Post the official NANZ LINK verification panel in a channel.",
)
@app_commands.describe(channel="The channel where the verification panel should be posted.")
@app_commands.default_permissions(manage_guild=True)
@app_commands.guild_only()
async def setup_verify(interaction: discord.Interaction, channel: discord.TextChannel):
    if not interaction.guild or (GUILD_ID and interaction.guild.id != GUILD_ID):
        await interaction.response.send_message(
            "This command is only available in the configured NANZ server.",
            ephemeral=True,
        )
        return

    if OWNER_ID and interaction.user.id != OWNER_ID:
        await interaction.response.send_message(
            "Only the configured NANZ owner can run this setup command.",
            ephemeral=True,
        )
        return

    if not interaction.user.guild_permissions.manage_guild:
        await interaction.response.send_message(
            "You need **Manage Server** permission to use this command.",
            ephemeral=True,
        )
        return

    me = interaction.guild.me
    if me is None:
        me = interaction.guild.get_member(bot.user.id) if bot.user else None
    permissions = channel.permissions_for(me) if me else None
    if not permissions or not permissions.view_channel or not permissions.send_messages or not permissions.embed_links:
        await interaction.response.send_message(
            "I need **View Channel**, **Send Messages** and **Embed Links** in that channel.",
            ephemeral=True,
        )
        return

    await interaction.response.defer(ephemeral=True, thinking=True)
    try:
        message = await channel.send(embed=build_verify_embed(), view=VerifyView())
        await interaction.followup.send(
            f"✅ Official NANZ VERIFY panel posted in {channel.mention}.\n"
            f"Message ID: `{message.id}`",
            ephemeral=True,
        )
        log.info("Verification panel posted by %s in #%s (%s)", interaction.user, channel.name, channel.id)
    except discord.Forbidden:
        await interaction.followup.send(
            "I couldn't post the panel. Check my channel permissions and role hierarchy.",
            ephemeral=True,
        )


@bot.tree.command(name="verify-info", description="Show the official NANZ LINK verification URL.")
@app_commands.guild_only()
async def verify_info(interaction: discord.Interaction):
    await interaction.response.send_message(
        f"Official NANZ verification: {VERIFY_URL}",
        ephemeral=True,
    )


if __name__ == "__main__":
    if not TOKEN:
        raise SystemExit("DISCORD_BOT_TOKEN is missing. Copy .env.example to .env and add your bot token.")
    if not valid_verify_url(VERIFY_URL):
        raise SystemExit("VERIFY_URL must be exactly https://nanz-clan.com/verify")
    if not GUILD_ID:
        raise SystemExit("DISCORD_GUILD_ID is missing or invalid.")
    bot.run(TOKEN, log_handler=None)
