import { REST, Routes, SlashCommandBuilder } from "discord.js";

class CommandHandler {
  constructor(client, configManager, panelManager, dataManager, ticketManager) {
    this.client = client;
    this.configManager = configManager;
    this.panelManager = panelManager;
    this.dataManager = dataManager;
    this.ticketManager = ticketManager;
    this.commands = new Map();
    this.setupCommands();
  }

  setupCommands() {
    this.commands.set("deploy", {
      data: new SlashCommandBuilder()
        .setName("deploy")
        .setDescription("Deploy ticket panels")
        .addStringOption((option) =>
          option
            .setName("panel")
            .setDescription("Panel ID to deploy (omit for all)")
            .setRequired(false)
        ),
      execute: async (interaction) => {
        const panelId = interaction.options.getString("panel");

        await interaction.deferReply({ ephemeral: true });

        if (panelId) {
          const result = await this.panelManager.deployPanel(panelId);
          await interaction.editReply({
            content: result
              ? `Panel ${panelId} deployed successfully.`
              : `Failed to deploy panel ${panelId}.`,
          });
        } else {
          const results = await this.panelManager.deployAllPanels();
          const successCount = results.filter((r) => r.success).length;
          await interaction.editReply({
            content: `Deployed ${successCount}/${results.length} panels.`,
          });
        }
      },
    });

    this.commands.set("reload", {
      data: new SlashCommandBuilder()
        .setName("reload")
        .setDescription("Reload configuration"),
      execute: async (interaction) => {
        const success = this.configManager.reload();
        await interaction.reply({
          content: success
            ? "Configuration reloaded successfully."
            : "Failed to reload configuration.",
          ephemeral: true,
        });
      },
    });

    this.commands.set("stats", {
      data: new SlashCommandBuilder()
        .setName("stats")
        .setDescription("Show ticket statistics"),
      execute: async (interaction) => {
        const tickets = this.dataManager.getAllTickets();
        const openTickets = Object.values(tickets).filter(
          (t) => t.status === "open"
        );
        const closedTickets = Object.values(tickets).filter(
          (t) => t.status === "closed"
        );

        await interaction.reply({
          content: `📊 **Ticket Statistics**\nOpen: ${
            openTickets.length
          }\nClosed: ${closedTickets.length}\nTotal: ${
            Object.keys(tickets).length
          }`,
          ephemeral: true,
        });
      },
    });

    this.commands.set("close", {
      data: new SlashCommandBuilder()
        .setName("close")
        .setDescription("Close current ticket"),
      execute: async (interaction) => {
        await this.ticketManager.closeTicket(interaction);
      },
    });

    this.commands.set("add", {
      data: new SlashCommandBuilder()
        .setName("add")
        .setDescription("Add user to ticket")
        .addUserOption((option) =>
          option.setName("user").setDescription("User to add").setRequired(true)
        ),
      execute: async (interaction) => {
        const user = interaction.options.getUser("user");
        const ticket = this.dataManager.getTicket(interaction.channel.id);

        if (!ticket) {
          return await interaction.reply({
            content: "This is not a ticket channel.",
            ephemeral: true,
          });
        }

        const success = await this.ticketManager.addUserToTicket(
          interaction.channel.id,
          user.id
        );
        await interaction.reply({
          content: success ? `Added ${user} to ticket.` : "Failed to add user.",
          ephemeral: true,
        });
      },
    });

    this.commands.set("remove", {
      data: new SlashCommandBuilder()
        .setName("remove")
        .setDescription("Remove user from ticket")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("User to remove")
            .setRequired(true)
        ),
      execute: async (interaction) => {
        const user = interaction.options.getUser("user");
        const ticket = this.dataManager.getTicket(interaction.channel.id);

        if (!ticket) {
          return await interaction.reply({
            content: "This is not a ticket channel.",
            ephemeral: true,
          });
        }

        const success = await this.ticketManager.removeUserFromTicket(
          interaction.channel.id,
          user.id
        );
        await interaction.reply({
          content: success
            ? `Removed ${user} from ticket.`
            : "Failed to remove user.",
          ephemeral: true,
        });
      },
    });

    this.commands.set("blacklist", {
      data: new SlashCommandBuilder()
        .setName("blacklist")
        .setDescription("Add or remove user from ticket blacklist")
        .addUserOption((option) =>
          option
            .setName("user")
            .setDescription("User to blacklist/unblacklist")
            .setRequired(true)
        ),
      execute: async (interaction) => {
        const staffRoles = this.configManager.getSetting("staffRoles") || [];
        const hasPermission = staffRoles.some((roleId) =>
          interaction.member.roles.cache.has(roleId)
        );

        if (
          !hasPermission &&
          !interaction.member.permissions.has("Administrator")
        ) {
          return await interaction.reply({
            content: "Non hai il permesso di usare questo comando.",
            ephemeral: true,
          });
        }

        const user = interaction.options.getUser("user");
        const isBlacklisted = this.dataManager.isBlacklisted(user.id);

        if (isBlacklisted) {
          this.dataManager.removeFromBlacklist(user.id);
          await interaction.reply({
            content: `✅ ${user} è stato rimosso dalla blacklist e può ora aprire ticket.`,
            ephemeral: true,
          });
        } else {
          this.dataManager.addToBlacklist(user.id);
          await interaction.reply({
            content: `🚫 ${user} è stato aggiunto alla blacklist e non può più aprire ticket.`,
            ephemeral: true,
          });
        }

        await this.ticketManager.logAction("blacklist_toggle", {
          moderatorId: interaction.user.id,
          targetUserId: user.id,
          action: isBlacklisted ? "removed" : "added",
        });
      },
    });
  }

  async registerCommands(token, clientId) {
    const rest = new REST({ version: "10" }).setToken(token);
    const commandsData = Array.from(this.commands.values()).map((cmd) =>
      cmd.data.toJSON()
    );

    try {
      console.log("Registering slash commands...");
      await rest.put(Routes.applicationCommands(clientId), {
        body: commandsData,
      });
      console.log("Slash commands registered successfully.");
    } catch (error) {
      console.error("Failed to register commands:", error);
    }
  }

  async handleCommand(interaction) {
    const command = this.commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (error) {
      console.error(
        `Error executing command ${interaction.commandName}:`,
        error
      );
      const reply = {
        content: "An error occurred while executing this command.",
        ephemeral: true,
      };

      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(reply);
      } else {
        await interaction.reply(reply);
      }
    }
  }
}

export default CommandHandler;
