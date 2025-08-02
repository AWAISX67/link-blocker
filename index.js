require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

const jailedRoleId = '1399063443688132789';
const exemptRoleIds = ['1399062576289288413', '1399252489303490652'];
const inviteRegex = /(discord\.gg\/|discord\.com\/invite\/|discordapp\.com\/invite\/)/i;
const ignoredSites = [/tenor\.com\/view/i, /giphy\.com/i, /media\.giphy\.com/i];

const userLinkCount = new Map();

client.once('ready', () => {
  console.log(`✅ Logged in as ${client.user.tag}`);
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;

  // Exempt users with certain roles
  if (message.member.roles.cache.some(role => exemptRoleIds.includes(role.id))) return;

  const content = message.content;

  // Ignore if message includes allowed GIF domains
  if (ignoredSites.some(regex => regex.test(content))) return;

  // Detect invite link
  if (inviteRegex.test(content)) {
    console.log(`⚠️ Detected invite from ${message.author.tag}: "${content}"`);
    await message.delete().catch(() => {});

    const count = (userLinkCount.get(message.author.id) || 0) + 1;
    userLinkCount.set(message.author.id, count);

    if (count >= 10) {
      const jailRole = message.guild.roles.cache.get(jailedRoleId);
      if (!jailRole) return console.warn('❌ Jailed role not found!');

      await message.member.roles.add(jailRole).catch(() => {});
      userLinkCount.set(message.author.id, 0);

      console.log(`🚫 ${message.author.tag} jailed for spamming invites.`);

      // Unjail after 30 minutes
      setTimeout(async () => {
        const refreshedMember = await message.guild.members.fetch(message.author.id).catch(() => null);
        if (refreshedMember) {
          await refreshedMember.roles.remove(jailRole).catch(() => {});
          console.log(`⏱️ Unjailed ${message.author.tag} after 30 minutes.`);
        }
      }, 30 * 60 * 1000);
    }
  }
});

client.login(process.env.TOKEN);
