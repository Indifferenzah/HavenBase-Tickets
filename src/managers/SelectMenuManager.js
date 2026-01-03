import {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
} from "discord.js";

class SelectMenuManager {
  constructor(client) {
    this.client = client;
  }

  createSelectMenu(menuConfig) {
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId(menuConfig.id)
      .setPlaceholder(menuConfig.placeholder || "Seleziona un'opzione...")
      .setMinValues(menuConfig.minValues || 1)
      .setMaxValues(menuConfig.maxValues || 1);

    if (menuConfig.disabled) {
      selectMenu.setDisabled(true);
    }

    const options = menuConfig.options.map((option) => {
      const selectOption = new StringSelectMenuOptionBuilder()
        .setValue(option.value)
        .setLabel(option.label)
        .setDescription(option.description || "");

      if (option.emoji) {
        selectOption.setEmoji(option.emoji);
      }

      if (option.default) {
        selectOption.setDefault(true);
      }

      return selectOption;
    });

    selectMenu.addOptions(options);
    return selectMenu;
  }

  createActionRow(menuConfig) {
    const row = new ActionRowBuilder();
    row.addComponents(this.createSelectMenu(menuConfig));
    return row;
  }

  createActionRows(menus) {
    const rows = [];
    menus.forEach((menuConfig) => {
      rows.push(this.createActionRow(menuConfig));
    });
    return rows;
  }

  getOptionConfig(value, menuOptions) {
    return menuOptions.find((o) => o.value === value);
  }
}

export default SelectMenuManager;
