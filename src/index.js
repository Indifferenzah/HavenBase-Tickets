import { Client, GatewayIntentBits, Partials, Events } from "discord.js";
import dotenv from "dotenv";
import ConfigManager from "./managers/ConfigManager.js";
import DataManager from "./managers/DataManager.js";
import ButtonManager from "./managers/ButtonManager.js";
import SelectMenuManager from "./managers/SelectMenuManager.js";
import PanelManager from "./managers/PanelManager.js";
import TicketManager from "./managers/TicketManager.js";
import ModalManager from "./managers/ModalManager.js";
import InteractionHandler from "./handlers/InteractionHandler.js";
import CommandHandler from "./handlers/CommandHandler.js";

dotenv.config();

class TicketBot {
  constructor() {
    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
      ],
      partials: [Partials.Channel],
    });

    this.configManager = new ConfigManager();
    this.dataManager = new DataManager();
    this.buttonManager = new ButtonManager(this.client);
    this.selectMenuManager = new SelectMenuManager(this.client);
    this.modalManager = new ModalManager(this.client);
    this.panelManager = new PanelManager(
      this.client,
      this.configManager,
      this.buttonManager,
      this.selectMenuManager
    );
    this.ticketManager = new TicketManager(
      this.client,
      this.configManager,
      this.dataManager,
      this.buttonManager,
      this.panelManager,
      this.modalManager
    );
    this.interactionHandler = new InteractionHandler(
      this.client,
      this.configManager,
      this.dataManager,
      this.ticketManager,
      this.panelManager,
      this.buttonManager,
      this.selectMenuManager,
      this.modalManager
    );
    this.commandHandler = new CommandHandler(
      this.client,
      this.configManager,
      this.panelManager,
      this.dataManager,
      this.ticketManager
    );

    this.setupEvents();
  }

  setupEvents() {
    this.client.on(Events.ClientReady, async () => {
      console.log(`Bot logged in as ${this.client.user.tag}`);

      await this.commandHandler.registerCommands(
        process.env.DISCORD_TOKEN,
        process.env.CLIENT_ID
      );

      console.log("Bot ready!");
    });

    this.client.on(Events.InteractionCreate, async (interaction) => {
      try {
        if (interaction.isChatInputCommand()) {
          await this.commandHandler.handleCommand(interaction);
        } else if (interaction.isButton()) {
          await this.interactionHandler.handleButtonInteraction(interaction);
        } else if (interaction.isStringSelectMenu()) {
          await this.interactionHandler.handleSelectMenuInteraction(
            interaction
          );
        } else if (interaction.isModalSubmit()) {
          await this.interactionHandler.handleModalSubmit(interaction);
        }
      } catch (error) {
        console.error("Error handling interaction:", error);
      }
    });

    this.client.on(Events.Error, (error) => {
      console.error("Discord client error:", error);
    });

    process.on("unhandledRejection", (error) => {
      console.error("Unhandled promise rejection:", error);
    });
  }

  async start() {
    try {
      await this.client.login(process.env.DISCORD_TOKEN);
    } catch (error) {
      console.error("Failed to login:", error);
      process.exit(1);
    }
  }
}

const bot = new TicketBot();
bot.start();

export default TicketBot;
