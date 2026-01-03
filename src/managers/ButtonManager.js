import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";

class ButtonManager {
  constructor(client) {
    this.client = client;
  }

  createButton(buttonConfig) {
    const button = new ButtonBuilder()
      .setCustomId(buttonConfig.id)
      .setLabel(buttonConfig.label)
      .setStyle(ButtonStyle[buttonConfig.style]);

    if (buttonConfig.emoji) {
      button.setEmoji(buttonConfig.emoji);
    }

    if (buttonConfig.disabled) {
      button.setDisabled(true);
    }

    return button;
  }

  createActionRow(buttons) {
    const row = new ActionRowBuilder();
    buttons.forEach((buttonConfig) => {
      row.addComponents(this.createButton(buttonConfig));
    });
    return row;
  }

  createActionRows(buttons) {
    const rows = [];
    const maxButtonsPerRow = 5;

    for (let i = 0; i < buttons.length; i += maxButtonsPerRow) {
      const chunk = buttons.slice(i, i + maxButtonsPerRow);
      rows.push(this.createActionRow(chunk));
    }

    return rows;
  }

  getButtonConfig(buttonId, buttonsArray) {
    return buttonsArray.find((b) => b.id === buttonId);
  }
}

export default ButtonManager;
