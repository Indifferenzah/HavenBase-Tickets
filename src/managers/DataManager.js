import fs from "fs";
import path from "path";

class DataManager {
  constructor(dataPath = "./data") {
    this.dataPath = dataPath;
    this.ticketsFile = path.join(dataPath, "tickets.json");
    this.usersFile = path.join(dataPath, "users.json");
    this.blacklistFile = path.join(dataPath, "blacklist.json");
    this.tickets = {};
    this.users = {};
    this.blacklist = [];
    this.ensureDataDir();
    this.load();
  }

  ensureDataDir() {
    if (!fs.existsSync(this.dataPath)) {
      fs.mkdirSync(this.dataPath, { recursive: true });
    }
  }

  load() {
    try {
      if (fs.existsSync(this.ticketsFile)) {
        this.tickets = JSON.parse(fs.readFileSync(this.ticketsFile, "utf8"));
      }
      if (fs.existsSync(this.usersFile)) {
        this.users = JSON.parse(fs.readFileSync(this.usersFile, "utf8"));
      }
      if (fs.existsSync(this.blacklistFile)) {
        this.blacklist = JSON.parse(
          fs.readFileSync(this.blacklistFile, "utf8")
        );
      }
    } catch (error) {
      console.error(`Failed to load data: ${error.message}`);
    }
  }

  save() {
    try {
      fs.writeFileSync(this.ticketsFile, JSON.stringify(this.tickets, null, 2));
      fs.writeFileSync(this.usersFile, JSON.stringify(this.users, null, 2));
      fs.writeFileSync(
        this.blacklistFile,
        JSON.stringify(this.blacklist, null, 2)
      );
    } catch (error) {
      console.error(`Failed to save data: ${error.message}`);
    }
  }

  createTicket(channelId, userId, ticketType, panelId) {
    this.tickets[channelId] = {
      id: channelId,
      userId,
      ticketType,
      panelId,
      status: "open",
      claimedBy: null,
      createdAt: Date.now(),
      lastActivity: Date.now(),
    };
    this.save();
    return this.tickets[channelId];
  }

  getTicket(channelId) {
    return this.tickets[channelId];
  }

  updateTicket(channelId, updates) {
    if (this.tickets[channelId]) {
      this.tickets[channelId] = {
        ...this.tickets[channelId],
        ...updates,
        lastActivity: Date.now(),
      };
      this.save();
      return this.tickets[channelId];
    }
    return null;
  }

  closeTicket(channelId) {
    if (this.tickets[channelId]) {
      this.tickets[channelId].status = "closed";
      this.tickets[channelId].closedAt = Date.now();
      this.save();
      return true;
    }
    return false;
  }

  deleteTicket(channelId) {
    if (this.tickets[channelId]) {
      delete this.tickets[channelId];
      this.save();
      return true;
    }
    return false;
  }

  getUserTickets(userId) {
    return Object.values(this.tickets).filter(
      (t) => t.userId === userId && t.status === "open"
    );
  }

  getUserTicketCount(userId) {
    return this.getUserTickets(userId).length;
  }

  getAllTickets() {
    return this.tickets;
  }

  updateUserData(userId, data) {
    if (!this.users[userId]) {
      this.users[userId] = {};
    }
    this.users[userId] = { ...this.users[userId], ...data };
    this.save();
  }

  getUserData(userId) {
    return this.users[userId] || {};
  }

  isBlacklisted(userId) {
    return this.blacklist.includes(userId);
  }

  addToBlacklist(userId) {
    if (!this.isBlacklisted(userId)) {
      this.blacklist.push(userId);
      this.save();
      return true;
    }
    return false;
  }

  removeFromBlacklist(userId) {
    const index = this.blacklist.indexOf(userId);
    if (index > -1) {
      this.blacklist.splice(index, 1);
      this.save();
      return true;
    }
    return false;
  }

  getBlacklist() {
    return this.blacklist;
  }
}

export default DataManager;
