# HavenBase Ticket Bot

Bot Discord enterprise-level per la gestione di ticket completamente modulare e configurabile.

## 🚀 Caratteristiche

- **100% Configurabile**: Nessun valore hard-coded, tutto tramite file di configurazione JSON
- **Sistema Panel Multipli**: Crea quanti panel vuoi con pulsanti o menu dropdown
- **Bottoni o Select Menu**: Scegli l'interfaccia che preferisci per ogni panel
- **Pulsanti Annidati**: I pulsanti possono aprire altri panel in sequenza
- **Gestione Ticket Completa**: Creazione, chiusura, claim, transcript automatici
- **Modal con Domande**: Raccogli informazioni dagli utenti tramite form interattivi
- **Sistema Blacklist**: Blocca utenti dall'aperire ticket con comando toggle
- **Sistema di Logging**: Log di tutte le azioni in canale dedicato
- **Transcript Automatici**: Salvataggio conversazioni al momento della chiusura
- **Permessi Granulari**: Controllo completo su chi può vedere e usare i ticket
- **Architettura Modulare**: Codice pulito e facilmente estendibile

## 📁 Struttura Progetto

```
Tickets/
├── src/
│   ├── index.js                      # Entry point del bot
│   ├── handlers/
│   │   ├── CommandHandler.js         # Gestione slash commands
│   │   └── InteractionHandler.js    # Gestione interazioni button
│   ├── managers/
│   │   ├── ButtonManager.js          # Creazione e gestione pulsanti
│   │   ├── SelectMenuManager.js      # Creazione e gestione menu dropdown
│   │   ├── ConfigManager.js          # Caricamento e gestione config
│   │   ├── DataManager.js            # Storage dati ticket e utenti
│   │   ├── ModalManager.js           # Gestione modal e form
│   │   ├── PanelManager.js           # Deploy e gestione panel
│   │   └── TicketManager.js          # Logica ticket (create/close/claim)
│   └── utils/
│       └── helpers.js                # Funzioni utility
├── config/
│   └── config.example.json           # Template configurazione
├── data/                             # Database JSON locale
│   ├── tickets.json                  # Dati ticket
│   ├── users.json                    # Dati utenti
│   └── blacklist.json                # Utenti bloccati
├── .env.example                      # Template variabili ambiente
└── package.json
```

## ⚙️ Installazione

### 1. Prerequisiti

- Node.js v18 o superiore
- Un bot Discord creato nel [Discord Developer Portal](https://discord.com/developers/applications)

### 2. Setup Bot Discord

1. Vai su https://discord.com/developers/applications
2. Crea una nuova applicazione
3. Vai in "Bot" e crea un bot
4. Attiva questi **Privileged Gateway Intents**:
   - Server Members Intent
   - Message Content Intent
5. Copia il token del bot
6. Vai in "OAuth2" > "URL Generator"
7. Seleziona:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Administrator` (o permessi specifici: Manage Channels, Manage Roles, Send Messages, etc.)
8. Usa l'URL generato per invitare il bot nel tuo server

### 3. Installazione Dipendenze

```bash
npm install
```

### 4. Configurazione

#### A) File `.env`

Copia `.env.example` in `.env` e compila:

```env
DISCORD_TOKEN=il_tuo_token_bot
CLIENT_ID=il_tuo_client_id
```

#### B) File `config/config.json`

Copia `config/config.example.json` in `config/config.json` e personalizza:

```json
{
  "panels": [...],
  "settings": {
    "maxTicketsPerUser": 3,
    "transcriptChannelId": "ID_CANALE_TRANSCRIPT",
    "staffRoles": ["ID_RUOLO_STAFF"],
    "logChannelId": "ID_CANALE_LOG",
    "closeAfterInactivityHours": 48,
    "allowReopenTickets": true,
    "transcriptFormat": "txt"
  }
}
```

### 5. Avvio Bot

```bash
npm start
```

Per development con auto-reload:

```bash
npm run dev
```

## 📋 Configurazione Dettagliata

### Struttura Panel

Un panel è composto da:

```json
{
  "id": "identificatore_univoco",
  "channelId": "ID_CANALE_DOVE_MANDARE_PANEL",
  "messageId": null,
  "title": "Titolo Panel",
  "description": "Descrizione panel",
  "color": "#5865F2",
  "thumbnail": "URL_IMMAGINE_PICCOLA",
  "image": "URL_IMMAGINE_GRANDE",
  "ephemeral": true,
  "buttons": [...]
}
```

**Campi Panel:**

- `id`: Identificatore univoco (obbligatorio)
- `channelId`: ID canale dove fare deploy (facoltativo se panel solo per ephemeral)
- `messageId`: ID messaggio (gestito automaticamente)
- `title`: Titolo embed (obbligatorio)
- `description`: Descrizione embed (obbligatorio)
- `color`: Colore embed in hex (default: #5865F2)
- `thumbnail`: URL thumbnail (facoltativo)
- `image`: URL immagine (facoltativo)
- `ephemeral`: Se true, panel viene inviato come messaggio effimero (facoltativo)
- `type`: Tipo di interfaccia - `"buttons"` (default) o `"selectMenu"` (facoltativo)
- `buttons`: Array di pulsanti (obbligatorio se type non è selectMenu)
- `selectMenus`: Array di menu dropdown (obbligatorio se type è selectMenu)

### Panel con Bottoni vs Select Menu

**Panel con Bottoni (default):**

```json
{
  "id": "panel_buttons",
  "buttons": [
    {
      "id": "btn1",
      "label": "Pulsante 1",
      "style": "Primary",
      "action": {...}
    }
  ]
}
```

**Panel con Select Menu:**

```json
{
  "id": "panel_menu",
  "type": "selectMenu",
  "selectMenus": [
    {
      "id": "menu_id",
      "placeholder": "Seleziona un'opzione...",
      "options": [
        {
          "label": "Opzione 1",
          "value": "opt1",
          "description": "Descrizione opzione",
          "emoji": "🎫",
          "action": {...}
        }
      ]
    }
  ]
}
```

**Campi Select Menu:**

- `id`: Identificatore univoco (obbligatorio)
- `placeholder`: Testo quando nessuna opzione è selezionata (facoltativo)
- `minValues`: Minimo opzioni selezionabili (default: 1)
- `maxValues`: Massimo opzioni selezionabili (default: 1)
- `options`: Array di opzioni (obbligatorio, max 25)

**Campi Option:**

- `label`: Testo opzione (obbligatorio, max 100 caratteri)
- `value`: Valore univoco (obbligatorio, max 100 caratteri)
- `description`: Descrizione opzione (facoltativo, max 100 caratteri)
- `emoji`: Emoji da mostrare (facoltativo)
- `default`: Se true, opzione preselezionata (facoltativo)
- `action`: Azione da eseguire (obbligatorio)

### Struttura Button

```json
{
  "id": "button_id",
  "label": "Testo Pulsante",
  "emoji": "🎫",
  "style": "Primary",
  "action": {
    "type": "create_ticket",
    ...
  }
}
```

**Stili Button:**

- `Primary` (blu)
- `Secondary` (grigio)
- `Success` (verde)
- `Danger` (rosso)

### Tipi di Azioni

#### 1. Create Ticket

Crea un nuovo canale ticket:

```json
{
  "type": "create_ticket",
  "categoryId": "ID_CATEGORIA",
  "channelName": "ticket-{username}",
  "ticketType": "general",
  "pingRoles": ["ID_RUOLO_1", "ID_RUOLO_2"],
  "embed": {
    "title": "Ticket Creato",
    "description": "Descrivi il tuo problema",
    "color": "#00FF00"
  },
  "buttons": [
    {
      "id": "close_ticket",
      "label": "Chiudi",
      "emoji": "🔒",
      "style": "Danger",
      "action": { "type": "close_ticket" }
    }
  ]
}
```

**Variabili disponibili per `channelName`:**

- `{username}`: Nome utente
- `{userid}`: ID utente
- `{timestamp}`: Timestamp Unix

**Con Modal (domande):**

Per raccogliere informazioni dall'utente prima di creare il ticket, aggiungi `modal`:

```json
{
  "type": "create_ticket",
  "categoryId": "ID_CATEGORIA",
  "channelName": "ticket-{username}",
  "ticketType": "general",
  "pingRoles": ["ID_RUOLO"],
  "modal": {
    "title": "Informazioni Ticket",
    "questions": [
      {
        "id": "question1",
        "label": "Qual è il problema?",
        "style": "short",
        "placeholder": "Descrizione breve...",
        "required": true,
        "maxLength": 100
      },
      {
        "id": "question2",
        "label": "Descrizione dettagliata",
        "style": "paragraph",
        "placeholder": "Spiega in dettaglio...",
        "required": true,
        "minLength": 10,
        "maxLength": 1000
      }
    ]
  },
  "embed": {
    "title": "Ticket Creato",
    "description": "Un membro dello staff ti assisterà a breve.",
    "color": "#00FF00"
  },
  "buttons": [...]
}
```

**Opzioni domanda modal:**

- `id`: Identificatore univoco (obbligatorio)
- `label`: Testo della domanda (obbligatorio, max 45 caratteri)
- `style`: `"short"` (una riga) o `"paragraph"` (più righe)
- `placeholder`: Testo segnaposto (facoltativo)
- `required`: `true` o `false` (default: true)
- `minLength`: Lunghezza minima risposta (facoltativo)
- `maxLength`: Lunghezza massima risposta (facoltativo, max 4000)
- `value`: Valore precompilato (facoltativo)

Le risposte verranno automaticamente aggiunte all'embed del ticket.

#### 2. Send Panel

Invia un altro panel (per creare menu annidati):

```json
{
  "type": "send_panel",
  "panelId": "id_altro_panel"
}
```

Il panel di destinazione può avere `"ephemeral": true` per renderlo visibile solo all'utente.

#### 3. Close Ticket

Chiude il ticket corrente:

```json
{
  "type": "close_ticket"
}
```

#### 4. Claim Ticket

Permette allo staff di prendere in carico un ticket:

```json
{
  "type": "claim_ticket",
  "allowedRoles": ["ID_RUOLO_STAFF"]
}
```

#### 5. Add/Remove User

Aggiunge o rimuove utenti dal ticket:

```json
{
  "type": "add_user",
  "userId": "ID_UTENTE"
}
```

```json
{
  "type": "remove_user",
  "userId": "ID_UTENTE"
}
```

## 🎮 Comandi Slash

### `/deploy [panel]`

Deploy panel nel canale specificato nella config.

- Senza argomenti: deploya tutti i panel
- Con `panel`: deploya solo il panel specificato

```
/deploy
/deploy panel:main_support
```

### `/reload`

Ricarica il file di configurazione senza riavviare il bot.

```
/reload
```

### `/stats`

Mostra statistiche sui ticket (aperti, chiusi, totali).

```
/stats
```

### `/close`

Chiude il ticket corrente (utilizzabile solo in canali ticket).

```
/close
```

### `/add <user>`

Aggiunge un utente al ticket corrente.

```
/add @utente
```

### `/remove <user>`

Rimuove un utente dal ticket corrente.

```
/remove @utente
```

### `/blacklist <user>`

Aggiunge o rimuove un utente dalla blacklist (toggle). Gli utenti in blacklist non possono aprire ticket.

```
/blacklist @utente
```

**Funzionamento:**

- Se l'utente NON è in blacklist: lo aggiunge (non potrà più aprire ticket)
- Se l'utente è GIÀ in blacklist: lo rimuove (potrà tornare ad aprire ticket)

**Permessi richiesti:** Staff roles configurati o Administrator

## 🔧 Settings Configurabili

```json
{
  "settings": {
    "maxTicketsPerUser": 3,
    "transcriptChannelId": "ID_CANALE",
    "staffRoles": ["ID_RUOLO_1", "ID_RUOLO_2"],
    "logChannelId": "ID_CANALE_LOG",
    "closeAfterInactivityHours": 48,
    "allowReopenTickets": true,
    "transcriptFormat": "txt"
  }
}
```

**Settings:**

- `maxTicketsPerUser`: Numero massimo di ticket aperti per utente
- `transcriptChannelId`: Canale dove salvare i transcript
- `staffRoles`: Array di ID ruoli staff (hanno accesso a tutti i ticket)
- `logChannelId`: Canale per log azioni (creazione, chiusura, claim)
- `closeAfterInactivityHours`: Ore di inattività prima della chiusura automatica (non implementato, estendibile)
- `allowReopenTickets`: Permetti riapertura ticket (non implementato, estendibile)
- `transcriptFormat`: Formato transcript (txt/html - attualmente solo txt)

## 💡 Esempi di Utilizzo

### Esempio 1: Panel Semplice con 3 Pulsanti

```json
{
  "id": "support_main",
  "channelId": "123456789",
  "title": "🎫 Supporto HavenBase",
  "description": "Scegli una categoria",
  "color": "#5865F2",
  "buttons": [
    {
      "id": "btn_general",
      "label": "Supporto Generale",
      "emoji": "💬",
      "style": "Primary",
      "action": {
        "type": "create_ticket",
        "categoryId": "987654321",
        "channelName": "ticket-{username}",
        "ticketType": "general",
        "pingRoles": ["111222333"],
        "embed": {
          "title": "Ticket Aperto",
          "description": "Descrivi il problema",
          "color": "#00FF00"
        },
        "buttons": [
          {
            "id": "btn_close",
            "label": "Chiudi",
            "emoji": "🔒",
            "style": "Danger",
            "action": { "type": "close_ticket" }
          }
        ]
      }
    }
  ]
}
```

### Esempio 2: Menu Annidato (Panel → Sub-Panel)

**Panel Principale:**

```json
{
  "id": "main_menu",
  "channelId": "123456789",
  "title": "Menu Principale",
  "description": "Seleziona una categoria",
  "buttons": [
    {
      "id": "btn_technical",
      "label": "Supporto Tecnico",
      "emoji": "⚙️",
      "style": "Primary",
      "action": {
        "type": "send_panel",
        "panelId": "technical_submenu"
      }
    }
  ]
}
```

**Sub-Panel (Ephemeral):**

```json
{
  "id": "technical_submenu",
  "ephemeral": true,
  "title": "Supporto Tecnico",
  "description": "Scegli il tipo di problema",
  "buttons": [
    {
      "id": "btn_bug",
      "label": "Report Bug",
      "emoji": "🐛",
      "style": "Danger",
      "action": {
        "type": "create_ticket",
        "categoryId": "987654321",
        "channelName": "bug-{username}",
        "ticketType": "bug",
        "pingRoles": ["DEV_ROLE_ID"],
        "embed": {
          "title": "Report Bug",
          "description": "Descrivi il bug",
          "color": "#FF0000"
        },
        "buttons": [
          {
            "id": "close_bug",
            "label": "Chiudi",
            "emoji": "🔒",
            "style": "Danger",
            "action": { "type": "close_ticket" }
          }
        ]
      }
    },
    {
      "id": "btn_back",
      "label": "Indietro",
      "emoji": "⬅️",
      "style": "Secondary",
      "action": {
        "type": "send_panel",
        "panelId": "main_menu"
      }
    }
  ]
}
```

### Esempio 3: Ticket con Modal (Domande)

```json
{
  "buttons": [
    {
      "id": "btn_application",
      "label": "Candidatura Staff",
      "emoji": "📝",
      "style": "Primary",
      "action": {
        "type": "create_ticket",
        "categoryId": "CAT_ID",
        "channelName": "candidatura-{username}",
        "ticketType": "application",
        "pingRoles": ["ADMIN_ROLE"],
        "modal": {
          "title": "Candidatura Staff",
          "questions": [
            {
              "id": "name",
              "label": "Nome e Età",
              "style": "short",
              "placeholder": "Es: Mario, 20 anni",
              "required": true,
              "maxLength": 50
            },
            {
              "id": "experience",
              "label": "Esperienza precedente",
              "style": "paragraph",
              "placeholder": "Descrivi la tua esperienza come staff...",
              "required": true,
              "minLength": 50,
              "maxLength": 1000
            },
            {
              "id": "motivation",
              "label": "Perché vuoi entrare nello staff?",
              "style": "paragraph",
              "placeholder": "Spiega le tue motivazioni...",
              "required": true,
              "minLength": 30,
              "maxLength": 500
            },
            {
              "id": "availability",
              "label": "Disponibilità oraria",
              "style": "short",
              "placeholder": "Es: 15:00-22:00 tutti i giorni",
              "required": true,
              "maxLength": 100
            }
          ]
        },
        "embed": {
          "title": "Candidatura Staff Ricevuta",
          "description": "Grazie per la candidatura! Un amministratore la valuterà a breve.",
          "color": "#0099FF"
        },
        "buttons": [
          {
            "id": "close_app",
            "label": "Chiudi",
            "emoji": "🔒",
            "style": "Danger",
            "action": { "type": "close_ticket" }
          }
        ]
      }
    }
  ]
}
```

### Esempio 4: Ticket con Claim Staff

```json
{
  "buttons": [
    {
      "id": "btn_support",
      "label": "Apri Ticket",
      "style": "Primary",
      "action": {
        "type": "create_ticket",
        "categoryId": "CAT_ID",
        "channelName": "support-{username}",
        "ticketType": "support",
        "pingRoles": ["STAFF_ROLE"],
        "embed": {
          "title": "Ticket Supporto",
          "description": "In attesa di assistenza",
          "color": "#FFA500"
        },
        "buttons": [
          {
            "id": "claim_btn",
            "label": "Prendi in carico",
            "emoji": "✋",
            "style": "Success",
            "action": {
              "type": "claim_ticket",
              "allowedRoles": ["STAFF_ROLE"]
            }
          },
          {
            "id": "close_btn",
            "label": "Chiudi",
            "emoji": "🔒",
            "style": "Danger",
            "action": { "type": "close_ticket" }
          }
        ]
      }
    }
  ]
}
```

## 🔐 Permessi

Il bot richiede i seguenti permessi:

- **Manage Channels**: Per creare canali ticket
- **Manage Roles/Permissions**: Per gestire permessi canali
- **Send Messages**: Per inviare messaggi
- **Embed Links**: Per inviare embed
- **Attach Files**: Per transcript
- **Read Message History**: Per transcript
- **Use Slash Commands**: Per comandi

## 📊 Sistema di Storage

Il bot salva i dati in file JSON locali:

**`data/tickets.json`:**

```json
{
  "CHANNEL_ID": {
    "id": "CHANNEL_ID",
    "userId": "USER_ID",
    "ticketType": "general",
    "panelId": "main_support",
    "status": "open",
    "claimedBy": null,
    "createdAt": 1234567890,
    "lastActivity": 1234567890
  }
}
```

**`data/users.json`:**

```json
{
  "USER_ID": {
    "totalTickets": 5,
    "lastTicketAt": 1234567890
  }
}
```

## 🛠️ Estendibilità

### Aggiungere Nuove Azioni

1. Apri `src/handlers/InteractionHandler.js`
2. Aggiungi un nuovo case nello switch:

```javascript
case 'custom_action':
  await this.handleCustomAction(interaction, action);
  break;
```

3. Implementa la logica in un nuovo metodo

### Aggiungere Nuovi Comandi

1. Apri `src/handlers/CommandHandler.js`
2. Aggiungi il comando in `setupCommands()`:

```javascript
this.commands.set("mycommand", {
  data: new SlashCommandBuilder()
    .setName("mycommand")
    .setDescription("Description"),
  execute: async (interaction) => {
    // Logic
  },
});
```

### Aggiungere Database Esterno

Sostituisci `DataManager.js` con un'implementazione che usa MongoDB, PostgreSQL, etc.

## 🐛 Troubleshooting

### Bot non risponde

- Verifica che il token nel `.env` sia corretto
- Controlla che gli intent siano attivati nel Developer Portal
- Verifica che il bot abbia i permessi necessari nel server

### Comandi non appaiono

- Controlla che il `CLIENT_ID` nel `.env` sia corretto
- Attendi qualche minuto (i comandi possono impiegare tempo per propagarsi)
- Riavvia il bot dopo aver modificato i comandi

### Panel non viene deployato

- Verifica che il `channelId` nel config sia corretto
- Controlla che il bot possa scrivere nel canale
- Verifica che il file config sia un JSON valido

### Ticket non si crea

- Verifica che la `categoryId` esista
- Controlla che il bot abbia permessi `Manage Channels`
- Verifica che i `staffRoles` esistano nel server

## 📝 Note Finali

- **Backup**: Fai backup regolari della cartella `data/`
- **Sicurezza**: Non condividere mai il file `.env`
- **Updates**: Controlla regolarmente aggiornamenti di `discord.js`
- **Performance**: Per server grandi, considera un database esterno invece di JSON

## 📄 Licenza

MIT License - Usa e modifica liberamente questo codice.

## 🤝 Supporto

Per problemi o domande, contatta l'amministrazione di HavenBase.
