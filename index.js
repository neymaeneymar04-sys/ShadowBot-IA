const {
  Client,
  GatewayIntentBits,
  Events,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionsBitField,
  SlashCommandBuilder,
  REST,
  Routes
} = require('discord.js');

const OpenAI = require('openai');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

// ===== CONFIG =====
const TOKEN = process.env.DISCORD_TOKEN;
const OPENAI_KEY = process.env.OPENAI_API_KEY;
const VERIFY_ROLE_ID = "1507158580053283019";
const WELCOME_CHANNEL_ID = "1507167526885392494";
const TICKET_CATEGORY_ID = "1507353284002975775";

const openai = new OpenAI({
  apiKey: OPENAI_KEY
});

// ===== BOT ONLINE =====
client.once(Events.ClientReady, async () => {
  console.log(`Bot online: ${client.user.tag}`);

  const commands = [
    new SlashCommandBuilder()
      .setName('verify')
      .setDescription('Enviar botão de verificação'),

    new SlashCommandBuilder()
      .setName('ticket')
      .setDescription('Criar ticket'),

    new SlashCommandBuilder()
      .setName('ajuda')
      .setDescription('Ajuda do bot'),

    new SlashCommandBuilder()
      .setName('ia')
      .setDescription('Perguntar para IA')
      .addStringOption(option =>
        option
          .setName('pergunta')
          .setDescription('Sua pergunta')
          .setRequired(true)
      )
  ].map(cmd => cmd.toJSON());

  const rest = new REST({ version: '10' }).setToken(TOKEN);

  await rest.put(
  Routes.applicationGuildCommands(
    client.user.id,
    "1507139696122400951"
  ),
  { body: commands }
);

  console.log("Slash commands registrados.");
});

// ===== BOAS VINDAS =====
client.on(Events.GuildMemberAdd, async member => {
  const canal = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
  if (canal) {
    canal.send(
      `🌑 Bem-vindo ${member}! à **Shadow Community**!`
    );
  }
});

// ===== INTERAÇÕES =====
client.on(Events.InteractionCreate, async interaction => {
  if (interaction.isChatInputCommand()) {

    // VERIFY
    if (interaction.commandName === "verify") {
      const botao = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("verificar")
          .setLabel("Verificar")
          .setStyle(ButtonStyle.Success)
      );

      await interaction.reply({
        content: "Clique para verificar:",
        components: [botao]
      });
    }

    // TICKET
    if (interaction.commandName === "ticket") {
      const canal = await interaction.guild.channels.create({
        name: `ticket-${interaction.user.username}`,
        type: ChannelType.GuildText,
        parent: TICKET_CATEGORY_ID,
        permissionOverwrites: [
          {
            id: interaction.guild.id,
            deny: [PermissionsBitField.Flags.ViewChannel]
          },
          {
            id: interaction.user.id,
            allow: [PermissionsBitField.Flags.ViewChannel]
          }
        ]
      });

      interaction.reply({
        content: `Seu ticket foi criado: ${canal}`,
        ephemeral: true
      });
    }

    // AJUDA
    if (interaction.commandName === "ajuda") {
      interaction.reply(`
🌑 **Shadow Bot**
/verify
/ticket
/ia
/ajuda
      `);
    }

    // IA
    if (interaction.commandName === "ia") {
      const pergunta = interaction.options.getString("pergunta");

      await interaction.deferReply();

      const resposta = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "Você é o Shadow Bot da Shadow Community, um servidor FiveM."
          },
          {
            role: "user",
            content: pergunta
          }
        ]
      });

      interaction.editReply(
        resposta.choices[0].message.content
      );
    }
  }

  // BOTÃO VERIFY
  if (interaction.isButton()) {
    if (interaction.customId === "verificar") {
      const role =
        interaction.guild.roles.cache.get(
          VERIFY_ROLE_ID
        );

      await interaction.member.roles.add(role);

      interaction.reply({
        content:
          "✅ Você foi verificado!",
        ephemeral: true
      });
    }
  }
});

client.login(TOKEN);