import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} from "discord.js";

class ModalManager {
  constructor(client) {
    this.client = client;
  }

  createModal(modalId, title, questions) {
    const modal = new ModalBuilder().setCustomId(modalId).setTitle(title);

    const components = [];

    for (const question of questions) {
      const textInput = new TextInputBuilder()
        .setCustomId(question.id)
        .setLabel(question.label)
        .setStyle(
          question.style === "paragraph"
            ? TextInputStyle.Paragraph
            : TextInputStyle.Short
        )
        .setRequired(question.required !== false)
        .setPlaceholder(question.placeholder || "");

      if (question.minLength) {
        textInput.setMinLength(question.minLength);
      }

      if (question.maxLength) {
        textInput.setMaxLength(question.maxLength);
      }

      if (question.value) {
        textInput.setValue(question.value);
      }

      const row = new ActionRowBuilder().addComponents(textInput);
      components.push(row);
    }

    modal.addComponents(...components);
    return modal;
  }

  async showModal(interaction, modalId, title, questions) {
    const modal = this.createModal(modalId, title, questions);
    await interaction.showModal(modal);
  }

  parseModalSubmit(interaction) {
    const responses = {};
    interaction.fields.fields.forEach((field, key) => {
      responses[key] = field.value;
    });
    return responses;
  }

  formatResponses(responses, questions) {
    let formatted = "";
    questions.forEach((question) => {
      const answer = responses[question.id] || "N/A";
      formatted += `**${question.label}**\n> ${answer}\n\n`;
    });
    return formatted;
  }
}

export default ModalManager;
