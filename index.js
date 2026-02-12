const {
    Client,
    GatewayIntentBits,
    Partials,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    PermissionsBitField
} = require("discord.js");
require("dotenv").config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
});

client.on("ready", () => {
    console.log(`${client.user.tag} is online!`);
});

// ========================
// SETUP TICKET PANEL
// ========================
client.on("messageCreate", async (message) => {
    if (!message.content.startsWith("!setupTicket")) return;

    const infoEmbed = new EmbedBuilder()
        .setTitle("💰 Deal Setup")
        .setDescription(
            "Fees:\nWinner receives **1.95x** what they put in on an even bet,\n" +
            "or otherwise, **95% of the pot**.\n\n" +
            "_Example:_ $50 bet → Winner receives **$95**.\n\n" +
            "**Choose the cryptocurrency below to start the deal.**"
        )
        .setColor("#2b2d31");

    const dropdown = new StringSelectMenuBuilder()
        .setCustomId("create_ticket")
        .setPlaceholder("Select Cryptocurrency")
        .addOptions([
            { label: "Litecoin (LTC)", value: "ltc" },
            { label: "Solana (SOL)", value: "sol" }
        ]);

    const row = new ActionRowBuilder().addComponents(dropdown);

    await message.channel.send({ embeds: [infoEmbed], components: [row] });
});

// ========================
// HANDLE INTERACTIONS
// ========================
client.on("interactionCreate", async (interaction) => {

    // CREATE TICKET ON DROPDOWN SELECT
    if (interaction.isStringSelectMenu() && interaction.customId === "create_ticket") {
        const crypto = interaction.values[0];
        const guild = interaction.guild;
        const user = interaction.user;

        // Defer reply to prevent "interaction failed"
        await interaction.deferReply({ ephemeral: true });

        // CREATE CHANNEL
        const channel = await guild.channels.create({
            name: `deal-${user.username}`,
            type: ChannelType.GuildText,
            permissionOverwrites: [
                { id: guild.id, deny: [PermissionsBitField.Flags.ViewChannel] },
                {
                    id: user.id,
                    allow: [
                        PermissionsBitField.Flags.ViewChannel,
                        PermissionsBitField.Flags.SendMessages,
                        PermissionsBitField.Flags.ReadMessageHistory
                    ]
                }
            ]
        });

        // CLOSE BUTTON
        const closeBtn = new ButtonBuilder()
            .setCustomId("close_ticket")
            .setLabel("Close Ticket")
            .setStyle(ButtonStyle.Danger);

        const btnRow = new ActionRowBuilder().addComponents(closeBtn);

        // EMBED INSIDE TICKET CHANNEL
        const ticketEmbed = new EmbedBuilder()
            .setTitle("📩 Deal Ticket Opened")
            .setDescription(
                `Hello <@${user.id}>, your deal ticket is now open!\n\n` +
                `**Selected Cryptocurrency:** ${crypto.toUpperCase()}\n\n` +
                "A staff member will be with you shortly."
            )
            .setColor("#2b2d31");

        // SEND EMBED
        await channel.send({ embeds: [ticketEmbed] });

        // SEND CODE-BLOCK TEXT BOX
        await channel.send("```Please ping the user you are making this transaction with```", { components: [btnRow] });

        // ✅ Send clickable link in original channel
        await interaction.editReply({
            content: `✅ Your ticket has been created: <#${channel.id}>`
        });

        return;
    }

    // CLOSE TICKET BUTTON
    if (interaction.isButton() && interaction.customId === "close_ticket") {
        await interaction.reply({ content: "Closing ticket...", ephemeral: true });
        await interaction.channel.delete();
    }
});

client.login(process.env.TOKEN);
