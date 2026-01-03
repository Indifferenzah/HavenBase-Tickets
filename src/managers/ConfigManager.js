import fs from "fs";
import path from "path";

class ConfigManager {
  constructor(configPath = "./config/config.json") {
    this.configPath = configPath;
    this.config = null;
    this.load();
  }

  load() {
    try {
      const data = fs.readFileSync(this.configPath, "utf8");
      this.config = JSON.parse(data);
      return true;
    } catch (error) {
      console.error(`Failed to load config: ${error.message}`);
      return false;
    }
  }

  reload() {
    return this.load();
  }

  getPanel(panelId) {
    return this.config?.panels?.find((p) => p.id === panelId);
  }

  getAllPanels() {
    return this.config?.panels || [];
  }

  getSettings() {
    return this.config?.settings || {};
  }

  getSetting(key) {
    return this.config?.settings?.[key];
  }

  updatePanel(panelId, updates) {
    const panelIndex = this.config.panels.findIndex((p) => p.id === panelId);
    if (panelIndex !== -1) {
      this.config.panels[panelIndex] = {
        ...this.config.panels[panelIndex],
        ...updates,
      };
      this.save();
      return true;
    }
    return false;
  }

  save() {
    try {
      fs.writeFileSync(this.configPath, JSON.stringify(this.config, null, 2));
      return true;
    } catch (error) {
      console.error(`Failed to save config: ${error.message}`);
      return false;
    }
  }
}

export default ConfigManager;
