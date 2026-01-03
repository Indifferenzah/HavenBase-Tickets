export function replaceVariables(str, variables) {
  let result = str;
  Object.entries(variables).forEach(([key, value]) => {
    result = result.replace(new RegExp(`{${key}}`, "g"), value);
  });
  return result;
}

export function formatTimestamp(timestamp) {
  return new Date(timestamp).toLocaleString();
}

export function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

export function validateConfig(config) {
  if (!config.panels || !Array.isArray(config.panels)) {
    return { valid: false, error: "Missing or invalid panels array" };
  }

  for (const panel of config.panels) {
    if (!panel.id || !panel.title || !panel.buttons) {
      return {
        valid: false,
        error: `Invalid panel configuration: ${panel.id}`,
      };
    }

    if (!Array.isArray(panel.buttons)) {
      return {
        valid: false,
        error: `Panel ${panel.id} has invalid buttons array`,
      };
    }

    for (const button of panel.buttons) {
      if (!button.id || !button.label || !button.action) {
        return { valid: false, error: `Invalid button in panel ${panel.id}` };
      }
    }
  }

  return { valid: true };
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
