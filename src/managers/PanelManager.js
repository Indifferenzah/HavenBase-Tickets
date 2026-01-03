import { EmbedBuilder } from "discord.js";

class PanelManager {
  constructor(client, configManager, buttonManager, selectMenuManager) {
    this.client = client;
    this.configManager = configManager;
    this.buttonManager = buttonManager;
    this.selectMenuManager = selectMenuManager;
  }

  createEmbed(panelConfig) {
    const embed = new EmbedBuilder()
      .setTitle(panelConfig.title)
      .setDescription(panelConfig.description)
      .setColor(panelConfig.color || "#5865F2")
      .setTimestamp();

    if (panelConfig.thumbnail) {
      embed.setThumbnail(panelConfig.thumbnail);
    }

    if (panelConfig.image) {
      embed.setImage(panelConfig.image);
    }

    if (panelConfig.footer) {
      embed.setFooter({ text: panelConfig.footer });
    }

    if (panelConfig.fields) {
      embed.addFields(panelConfig.fields);
    }

    return embed;
  }

  async sendPanel(panelId, target, ephemeral = false) {
    const panelConfig = this.configManager.getPanel(panelId);
    if (!panelConfig) {
      console.error(`Panel ${panelId} not found`);
      return null;
    }

    const embed = this.createEmbed(panelConfig);
    let actionRows = [];

    if (panelConfig.type === "selectMenu" && panelConfig.selectMenus) {
      actionRows = this.selectMenuManager.createActionRows(
        panelConfig.selectMenus
      );
    } else if (panelConfig.buttons) {
      actionRows = this.buttonManager.createActionRows(panelConfig.buttons);
    }

    const messageOptions = {
      embeds: [embed],
      components: actionRows,
    };

    if (ephemeral !== undefined) {
      messageOptions.ephemeral = ephemeral;
    }

    try {
      if (target.reply) {
        return await target.reply(messageOptions);
      } else if (target.send) {
        return await target.send(messageOptions);
      }
    } catch (error) {
      console.error(`Failed to send panel: ${error.message}`);
      return null;
    }
  }

  async deployPanel(panelId) {
    const panelConfig = this.configManager.getPanel(panelId);
    if (!panelConfig || !panelConfig.channelId) {
      console.error(`Panel ${panelId} missing or no channelId`);
      return false;
    }

    try {
      const channel = await this.client.channels.fetch(panelConfig.channelId);
      if (!channel) {
        console.error(`Channel ${panelConfig.channelId} not found`);
        return false;
      }

      if (panelConfig.messageId) {
        try {
          const oldMessage = await channel.messages.fetch(
            panelConfig.messageId
          );
          await oldMessage.delete();
        } catch (error) {}
      }

      const embed = this.createEmbed(panelConfig);
      const actionRows = this.buttonManager.createActionRows(
        panelConfig.buttons
      );

      const message = await channel.send({
        embeds: [embed],
        components: actionRows,
      });

      this.configManager.updatePanel(panelId, { messageId: message.id });
      return true;
    } catch (error) {
      console.error(`Failed to deploy panel: ${error.message}`);
      return false;
    }
  }

  async deployAllPanels() {
    const panels = this.configManager.getAllPanels().filter((p) => p.channelId);
    const results = [];

    for (const panel of panels) {
      const result = await this.deployPanel(panel.id);
      results.push({ panelId: panel.id, success: result });
    }

    return results;
  }
}

export default PanelManager;
