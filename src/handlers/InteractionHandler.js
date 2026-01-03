class InteractionHandler {
  constructor(
    client,
    configManager,
    dataManager,
    ticketManager,
    panelManager,
    buttonManager,
    selectMenuManager,
    modalManager
  ) {
    this.client = client;
    this.configManager = configManager;
    this.dataManager = dataManager;
    this.ticketManager = ticketManager;
    this.panelManager = panelManager;
    this.buttonManager = buttonManager;
    this.selectMenuManager = selectMenuManager;
    this.modalManager = modalManager;
  }

  async handleButtonInteraction(interaction) {
    const buttonId = interaction.customId;
    const buttonConfig = this.findButtonConfig(buttonId);

    if (!buttonConfig) {
      return await interaction.reply({
        content: "Configurazione pulsante non trovata.",
        ephemeral: true,
      });
    }

    const action = buttonConfig.action;

    switch (action.type) {
      case "create_ticket":
        if (
          action.modal &&
          action.modal.questions &&
          action.modal.questions.length > 0
        ) {
          try {
            const modalId = `modal_${buttonId}_${Date.now()}`;
            await this.modalManager.showModal(
              interaction,
              modalId,
              action.modal.title || "Informazioni Ticket",
              action.modal.questions
            );
            this.dataManager.updateUserData(interaction.user.id, {
              pendingTicket: {
                modalId,
                buttonId,
                action,
                panelId: this.findPanelIdForButton(buttonId),
                timestamp: Date.now(),
              },
            });
          } catch (error) {
            console.error("Error showing modal:", error);
            await interaction.reply({
              content: `Errore nell'apertura del form: ${error.message}`,
              ephemeral: true,
            });
          }
        } else {
          await this.ticketManager.createTicket(
            interaction,
            action,
            this.findPanelIdForButton(buttonId)
          );
        }
        break;

      case "close_ticket":
        await this.ticketManager.closeTicket(interaction);
        break;

      case "claim_ticket":
        await this.ticketManager.claimTicket(interaction, action);
        break;

      case "send_panel":
        const panelConfig = this.configManager.getPanel(action.panelId);
        const ephemeral =
          panelConfig?.ephemeral !== undefined ? panelConfig.ephemeral : true;
        await this.panelManager.sendPanel(
          action.panelId,
          interaction,
          ephemeral
        );
        break;

      case "add_user":
        if (action.userId) {
          await this.ticketManager.addUserToTicket(
            interaction.channel.id,
            action.userId
          );
          await interaction.reply({
            content: `Utente <@${action.userId}> aggiunto al ticket.`,
            ephemeral: true,
          });
        }
        break;

      case "remove_user":
        if (action.userId) {
          await this.ticketManager.removeUserFromTicket(
            interaction.channel.id,
            action.userId
          );
          await interaction.reply({
            content: `Utente <@${action.userId}> rimosso dal ticket.`,
            ephemeral: true,
          });
        }
        break;

      case "custom":
        if (action.handler) {
          await this.handleCustomAction(interaction, action);
        }
        break;

      default:
        await interaction.reply({
          content: "Azione non riconosciuta.",
          ephemeral: true,
        });
    }
  }

  findButtonConfig(buttonId, buttons = null) {
    if (!buttons) {
      for (const panel of this.configManager.getAllPanels()) {
        const found = this.searchButtonsRecursively(buttonId, panel.buttons);
        if (found) return found;
      }
      return null;
    }
    return this.searchButtonsRecursively(buttonId, buttons);
  }

  searchButtonsRecursively(buttonId, buttons) {
    if (!buttons) return null;

    for (const button of buttons) {
      if (button.id === buttonId) return button;

      if (button.action?.buttons) {
        const found = this.searchButtonsRecursively(
          buttonId,
          button.action.buttons
        );
        if (found) return found;
      }
    }
    return null;
  }

  findPanelIdForButton(buttonId) {
    for (const panel of this.configManager.getAllPanels()) {
      if (this.searchButtonsRecursively(buttonId, panel.buttons)) {
        return panel.id;
      }
    }
    return null;
  }

  async handleCustomAction(interaction, action) {
    await interaction.reply({
      content: "Azione personalizzata non implementata.",
      ephemeral: true,
    });
  }

  async handleModalSubmit(interaction) {
    const userData = this.dataManager.getUserData(interaction.user.id);
    const pendingTicket = userData?.pendingTicket;

    if (!pendingTicket) {
      return await interaction.reply({
        content: "Sessione ticket scaduta. Riprova.",
        ephemeral: true,
      });
    }

    const responses = this.modalManager.parseModalSubmit(interaction);

    await this.ticketManager.createTicket(
      interaction,
      pendingTicket.action,
      pendingTicket.panelId,
      responses
    );

    this.dataManager.updateUserData(interaction.user.id, {
      pendingTicket: null,
    });
  }

  async handleSelectMenuInteraction(interaction) {
    const menuId = interaction.customId;
    const selectedValue = interaction.values[0];

    const menuConfig = this.findSelectMenuConfig(menuId);
    if (!menuConfig) {
      return await interaction.reply({
        content: "Configurazione menu non trovata.",
        ephemeral: true,
      });
    }

    const optionConfig = this.selectMenuManager.getOptionConfig(
      selectedValue,
      menuConfig.options
    );

    if (!optionConfig || !optionConfig.action) {
      return await interaction.reply({
        content: "Opzione non valida.",
        ephemeral: true,
      });
    }

    const action = optionConfig.action;

    switch (action.type) {
      case "create_ticket":
        if (
          action.modal &&
          action.modal.questions &&
          action.modal.questions.length > 0
        ) {
          try {
            const modalId = `modal_${selectedValue}_${Date.now()}`;
            await this.modalManager.showModal(
              interaction,
              modalId,
              action.modal.title || "Informazioni Ticket",
              action.modal.questions
            );
            this.dataManager.updateUserData(interaction.user.id, {
              pendingTicket: {
                modalId,
                buttonId: selectedValue,
                action,
                panelId: this.findPanelIdForSelectMenu(menuId),
                timestamp: Date.now(),
              },
            });
          } catch (error) {
            console.error("Error showing modal:", error);
            await interaction.reply({
              content: `Errore nell'apertura del form: ${error.message}`,
              ephemeral: true,
            });
          }
        } else {
          await this.ticketManager.createTicket(
            interaction,
            action,
            this.findPanelIdForSelectMenu(menuId)
          );
        }
        break;

      case "send_panel":
        const panelConfig = this.configManager.getPanel(action.panelId);
        const ephemeral =
          panelConfig?.ephemeral !== undefined ? panelConfig.ephemeral : true;
        await this.panelManager.sendPanel(
          action.panelId,
          interaction,
          ephemeral
        );
        break;

      default:
        await interaction.reply({
          content: "Azione non riconosciuta.",
          ephemeral: true,
        });
    }
  }

  findSelectMenuConfig(menuId) {
    for (const panel of this.configManager.getAllPanels()) {
      if (panel.selectMenus) {
        const found = panel.selectMenus.find((m) => m.id === menuId);
        if (found) return found;
      }
    }
    return null;
  }

  findPanelIdForSelectMenu(menuId) {
    for (const panel of this.configManager.getAllPanels()) {
      if (panel.selectMenus) {
        const found = panel.selectMenus.find((m) => m.id === menuId);
        if (found) return panel.id;
      }
    }
    return null;
  }
}

export default InteractionHandler;
