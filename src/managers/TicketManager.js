import { ChannelType, PermissionFlagsBits, EmbedBuilder } from "discord.js";

class TicketManager {
  constructor(
    client,
    configManager,
    dataManager,
    buttonManager,
    panelManager,
    modalManager
  ) {
    this.client = client;
    this.configManager = configManager;
    this.dataManager = dataManager;
    this.buttonManager = buttonManager;
    this.panelManager = panelManager;
    this.modalManager = modalManager;
  }

  async createTicket(
    interaction,
    actionConfig,
    panelId,
    modalResponses = null
  ) {
    if (this.dataManager.isBlacklisted(interaction.user.id)) {
      return await interaction.reply({
        content: "Sei stato bloccato e non puoi aprire ticket.",
        ephemeral: true,
      });
    }

    const maxTickets = this.configManager.getSetting("maxTicketsPerUser") || 3;
    const userTicketCount = this.dataManager.getUserTicketCount(
      interaction.user.id
    );

    if (userTicketCount >= maxTickets) {
      return await interaction.reply({
        content: `Hai già raggiunto il limite di ${maxTickets} ticket aperti.`,
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: true });

    try {
      const guild = interaction.guild;
      const category = actionConfig.categoryId
        ? await guild.channels.fetch(actionConfig.categoryId)
        : null;

      const channelName = actionConfig.channelName
        .replace("{username}", interaction.user.username)
        .replace("{userid}", interaction.user.id)
        .replace("{timestamp}", Date.now());

      const channel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: category?.id,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel],
          },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.AttachFiles,
              PermissionFlagsBits.EmbedLinks,
            ],
          },
          ...this.configManager.getSetting("staffRoles").map((roleId) => ({
            id: roleId,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageMessages,
            ],
          })),
        ],
      });

      this.dataManager.createTicket(
        channel.id,
        interaction.user.id,
        actionConfig.ticketType,
        panelId
      );

      let description = actionConfig.embed.description;

      if (modalResponses && actionConfig.modal?.questions) {
        const formattedResponses = this.modalManager.formatResponses(
          modalResponses,
          actionConfig.modal.questions
        );
        description += `\n\n**Informazioni fornite:**\n${formattedResponses}`;
      }

      const embed = new EmbedBuilder()
        .setTitle(actionConfig.embed.title)
        .setDescription(description)
        .setColor(actionConfig.embed.color || "#00FF00")
        .setTimestamp();

      const actionRows = actionConfig.buttons
        ? this.buttonManager.createActionRows(actionConfig.buttons)
        : [];

      const pingRoles =
        actionConfig.pingRoles?.map((roleId) => `<@&${roleId}>`).join(" ") ||
        "";

      await channel.send({
        content: `${interaction.user} ${pingRoles}`,
        embeds: [embed],
        components: actionRows,
      });

      await this.logAction("ticket_created", {
        userId: interaction.user.id,
        channelId: channel.id,
        ticketType: actionConfig.ticketType,
      });

      await interaction.editReply({
        content: `Ticket creato: ${channel}`,
        ephemeral: true,
      });

      return channel;
    } catch (error) {
      console.error(`Failed to create ticket: ${error.message}`);
      await interaction.editReply({
        content: "Si è verificato un errore durante la creazione del ticket.",
        ephemeral: true,
      });
      return null;
    }
  }

  async closeTicket(interaction, channelId = null) {
    const ticketChannelId = channelId || interaction.channel.id;
    const ticket = this.dataManager.getTicket(ticketChannelId);

    if (!ticket) {
      return await interaction.reply({
        content: "Questo non è un canale ticket valido.",
        ephemeral: true,
      });
    }

    await interaction.deferReply();

    try {
      await this.createTranscript(interaction.channel, ticket);

      this.dataManager.closeTicket(ticketChannelId);

      await this.logAction("ticket_closed", {
        userId: interaction.user.id,
        channelId: ticketChannelId,
        ticketType: ticket.ticketType,
        ticketData: ticket,
      });

      const embed = new EmbedBuilder()
        .setTitle("Ticket Chiuso")
        .setDescription(`Questo ticket verrà eliminato tra 5 secondi.`)
        .setColor("#FF0000")
        .setTimestamp();

      await interaction.editReply({ embeds: [embed] });

      setTimeout(async () => {
        try {
          await interaction.channel.delete();
          this.dataManager.deleteTicket(ticketChannelId);
        } catch (error) {
          console.error(`Failed to delete ticket channel: ${error.message}`);
        }
      }, 5000);
    } catch (error) {
      console.error(`Failed to close ticket: ${error.message}`);
      await interaction.editReply({
        content: "Si è verificato un errore durante la chiusura del ticket.",
      });
    }
  }

  async claimTicket(interaction, actionConfig) {
    const ticket = this.dataManager.getTicket(interaction.channel.id);

    if (!ticket) {
      return await interaction.reply({
        content: "Questo non è un canale ticket valido.",
        ephemeral: true,
      });
    }

    if (actionConfig.allowedRoles && actionConfig.allowedRoles.length > 0) {
      const hasRole = actionConfig.allowedRoles.some((roleId) =>
        interaction.member.roles.cache.has(roleId)
      );

      if (!hasRole) {
        return await interaction.reply({
          content: "Non hai il permesso di prendere in carico questo ticket.",
          ephemeral: true,
        });
      }
    }

    if (ticket.claimedBy) {
      return await interaction.reply({
        content: `Questo ticket è già stato preso in carico da <@${ticket.claimedBy}>.`,
        ephemeral: true,
      });
    }

    this.dataManager.updateTicket(interaction.channel.id, {
      claimedBy: interaction.user.id,
    });

    const embed = new EmbedBuilder()
      .setDescription(
        `✅ ${interaction.user} ha preso in carico questo ticket.`
      )
      .setColor("#00FF00")
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });

    await this.logAction("ticket_claimed", {
      userId: interaction.user.id,
      channelId: interaction.channel.id,
      ticketData: ticket,
    });
  }

  async createTranscript(channel, ticket) {
    const transcriptChannelId = this.configManager.getSetting(
      "transcriptChannelId"
    );
    if (!transcriptChannelId) return;

    try {
      const transcriptChannel = await this.client.channels.fetch(
        transcriptChannelId
      );
      if (!transcriptChannel) return;

      const messages = await channel.messages.fetch({ limit: 100 });
      const sortedMessages = Array.from(messages.values()).reverse();

      let transcript = `Transcript del ticket ${channel.name}\n`;
      transcript += `Tipo: ${ticket.ticketType}\n`;
      transcript += `Creato da: ${ticket.userId}\n`;
      transcript += `Data creazione: ${new Date(
        ticket.createdAt
      ).toLocaleString()}\n`;
      transcript += `Data chiusura: ${new Date().toLocaleString()}\n`;
      transcript += `\n${"=".repeat(50)}\n\n`;

      sortedMessages.forEach((msg) => {
        const timestamp = msg.createdAt.toLocaleString();
        transcript += `[${timestamp}] ${msg.author.tag}: ${msg.content}\n`;
        if (msg.attachments.size > 0) {
          msg.attachments.forEach((att) => {
            transcript += `  [Attachment: ${att.url}]\n`;
          });
        }
        if (msg.embeds.length > 0) {
          transcript += `  [Embed: ${msg.embeds.length} embed(s)]\n`;
        }
        transcript += "\n";
      });

      const buffer = Buffer.from(transcript, "utf-8");
      const filename = `transcript-${channel.name}-${Date.now()}.txt`;

      await transcriptChannel.send({
        files: [
          {
            attachment: buffer,
            name: filename,
          },
        ],
      });
    } catch (error) {
      console.error(`Failed to create transcript: ${error.message}`);
    }
  }

  async logAction(action, data) {
    const logChannelId = this.configManager.getSetting("logChannelId");
    if (!logChannelId) return;

    try {
      const logChannel = await this.client.channels.fetch(logChannelId);
      if (!logChannel) return;

      const actionConfig = {
        ticket_created: {
          emoji: "🎫",
          title: "Ticket Creato",
          color: "#00FF00",
        },
        ticket_closed: {
          emoji: "🔒",
          title: "Ticket Chiuso",
          color: "#FF0000",
        },
        ticket_claimed: {
          emoji: "✋",
          title: "Ticket Preso in Carico",
          color: "#FFA500",
        },
        blacklist_toggle: {
          emoji: "🚫",
          title: "Blacklist Modificata",
          color: "#800080",
        },
      };

      const config = actionConfig[action] || {
        emoji: "📝",
        title: action,
        color: "#0099FF",
      };

      const embed = new EmbedBuilder()
        .setTitle(`${config.emoji} ${config.title}`)
        .setColor(config.color)
        .setTimestamp();

      if (data.userId) {
        embed.addFields({
          name: "👤 Utente",
          value: `<@${data.userId}>`,
          inline: true,
        });
      }

      if (data.moderatorId) {
        embed.addFields({
          name: "🛡️ Moderatore",
          value: `<@${data.moderatorId}>`,
          inline: true,
        });
      }

      if (data.targetUserId) {
        embed.addFields({
          name: "🎯 Target",
          value: `<@${data.targetUserId}>`,
          inline: true,
        });
      }

      if (data.channelId) {
        embed.addFields({
          name: "💬 Canale",
          value: `<#${data.channelId}>`,
          inline: true,
        });
      }

      if (data.ticketType) {
        embed.addFields({
          name: "📋 Tipo",
          value: `\`${data.ticketType}\``,
          inline: true,
        });
      }

      if (data.action) {
        embed.addFields({
          name: "⚡ Azione",
          value: `\`${data.action}\``,
          inline: true,
        });
      }

      if (data.ticketData) {
        const ticket = data.ticketData;
        let ticketInfo = "";
        ticketInfo += `**ID:** \`${ticket.id}\`\n`;
        ticketInfo += `**Tipo:** \`${ticket.ticketType}\`\n`;
        ticketInfo += `**Status:** \`${ticket.status}\`\n`;
        if (ticket.claimedBy) {
          ticketInfo += `**Gestito da:** <@${ticket.claimedBy}>\n`;
        }
        ticketInfo += `**Creato:** <t:${Math.floor(
          ticket.createdAt / 1000
        )}:R>\n`;
        if (ticket.closedAt) {
          ticketInfo += `**Chiuso:** <t:${Math.floor(
            ticket.closedAt / 1000
          )}:R>`;
        }

        embed.addFields({
          name: "📊 Dettagli Ticket",
          value: ticketInfo,
          inline: false,
        });
      }

      await logChannel.send({ embeds: [embed] });
    } catch (error) {
      console.error(`Failed to log action: ${error.message}`);
    }
  }

  async addUserToTicket(channelId, userId) {
    const channel = await this.client.channels.fetch(channelId);
    if (!channel) return false;

    try {
      await channel.permissionOverwrites.create(userId, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true,
      });
      return true;
    } catch (error) {
      console.error(`Failed to add user to ticket: ${error.message}`);
      return false;
    }
  }

  async removeUserFromTicket(channelId, userId) {
    const channel = await this.client.channels.fetch(channelId);
    if (!channel) return false;

    try {
      await channel.permissionOverwrites.delete(userId);
      return true;
    } catch (error) {
      console.error(`Failed to remove user from ticket: ${error.message}`);
      return false;
    }
  }
}

export default TicketManager;
