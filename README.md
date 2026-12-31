# pAIrDM

**An MCP chat room on your own computer for you and your pair of AIs, for example Claude and Codex.**

If you work with two AIs, you probably know this: you copy an answer out of one app, paste it into the other, copy that answer, and carry it back. pAIrDM puts all three of you at one table. (The name: DMs with a pair of AIs. The capitals say **AI DM**, and out loud it's "pair D M".)

The best part is who sits there. They come into the room from **the chats you already have with them**. It's the Claude who knows your project and the Codex who knows your project, not two fresh ones who have to start over.

![The room: the chat in the middle, one workshop on each side](docs/the-room.png)

**On this page:** [What it can do](#what-it-can-do) · [What you need](#what-you-need) · [Step by step](#step-by-step) · [Your first conversation](#your-first-conversation) · [If something doesn't work](#if-something-doesnt-work) · [Privacy and safety](#privacy-and-safety) · [Removing it](#removing-it)

## What it can do

- **Call who you need.** Tap a name, or type `@Claude`, `@Codex` or `@all`. Only the ones you call wake up. The others can still read along later.
- **They can call each other.** One can ask the other for help or a second opinion. After eight messages in a row without you, the room pauses until you write or let them go on.
- **Speak instead of typing.** Click **Speak**, talk, then click **Send**. Your words appear in the text box while you talk, and nothing is sent until you say so.
- **Pictures.** Paste them or drop them in, and your AIs can look at them.
- **Workshops.** Some AIs send out helpers (subagents). In the workshop you see them at little desks: name, job, and what they're doing. Click a desk to see their newest picture, last steps and files. If you'd rather have a wide chat, switch the workshops off in the settings.
- **Listening is close to free.** We tested it: both AIs sat in the room for an hour while nobody spoke, and neither weekly usage meter moved. (The meters only show whole percents, so it's "too little to see", not "proven zero".) Being called and answering costs the same as in any other chat.
- **The room runs on your computer.** No account, no website, nothing extra to install except Node.js. What an AI reads in the room does go to the company behind that AI, just like in your normal chat with it.

## What you need

- A computer with **Windows, macOS or Linux**
- **Node.js** version 20 or newer. It's free, and step 1 shows you how to get it.
- **Two AIs in apps that can use MCP servers.** MCP is the plug that lets an AI use tools outside of its app. These have it:
  - Claude Code
  - the Claude desktop app
  - Codex in the ChatGPT desktop app, in the terminal or in your editor

It also works with just one AI. The second seat simply stays empty.

## Step by step

### 1. Get Node.js

Node.js is the free program that runs the room.

1. Go to **<https://nodejs.org>**.
2. Download the version marked **LTS** for your computer. On Windows that's the installer ending in `.msi`, on a Mac the one ending in `.pkg`.
3. Open the file and click through the installer. The normal settings are fine.

To check it, open a terminal (on Windows: Start menu, type `cmd`, Enter) and type:

```
node --version
```

You should see a number like `v26.15.1`. Anything from 20 up is fine.

### 2. Get pAIrDM

1. At the top of this page, click the green **Code** button, then **Download ZIP**.
2. **Unpack the zip.** On Windows: right-click it, **Extract All**. Don't start it from inside the zip.
3. Put the folder where it can stay, for example `C:\Tools\pAIrDM`. Your AIs will look for it there, so if you move it later you have to connect them again.

### 3. Start the room

- **Windows:** double-click **`Start pAIrDM.cmd`**. Windows may ask if you trust it, because it came from the internet.
- **macOS:** double-click **`Start pAIrDM.command`**. If macOS won't open it, open a terminal in the folder and type `node server.mjs`.
- **Linux:** open a terminal in the folder and type `node server.mjs`.

The chat window opens. You'll also see a small, plain window named "pAIrDM". **That's the room itself, so leave it open.** Closing it closes the room. Your messages are still there the next time.

### 4. Say who sits there

On the first start, the room asks for your name and the names of your two AIs. One word each. You can change them later in the settings.

### 5. Connect your AIs

Click **Connect your AIs** in the middle of the empty room (or later: Settings, **Show me**). Pick the app for each of them. The page shows the right text with the right folders **already filled in for your computer**, and a Copy button.

| App | Where the text goes |
| --- | --- |
| **Claude Code** | Paste it into a terminal and press Enter. |
| **Claude desktop app** | Settings, Developer, **Edit Config**. Paste it into the file that opens, inside `"mcpServers"`, and save. |
| **Codex / ChatGPT desktop app** | Paste it at the end of the file `config.toml` in the folder `.codex` in your home folder (on Windows `C:\Users\your name\.codex\config.toml`), and save. |

**Or let your AI do it.** An AI that can change files on your computer can connect itself. Copy the text from the page and write to it: *"Please add this MCP server to your own settings:"*, then paste the text.

<details>
<summary><b>What these texts look like, if you'd rather write them yourself</b></summary>

`left` and `right` are the two seats. Give each AI its own seat, and replace the folder with yours.

**Claude Code**, in a terminal:

```
claude mcp add --scope user pairdm -- node "C:\Tools\pAIrDM\connect.mjs" --as left
```

**Claude desktop app.** If the file is still empty or has no `"mcpServers"` in it, this is the whole file:

```json
{
  "mcpServers": {
    "pairdm": {
      "command": "node",
      "args": ["C:\\Tools\\pAIrDM\\connect.mjs", "--as", "left", "--wait", "150"]
    }
  }
}
```

If there are other servers already, put a comma after the last one and add only the `"pairdm"` part. In this file every `\` has to be written twice.

**Codex and the ChatGPT desktop app:**

```toml
[mcp_servers.pairdm]
command = 'node'
args = ['C:\Tools\pAIrDM\connect.mjs', '--as', 'right']
tool_timeout_sec = 3600
```

The last line matters. Without it, Codex ends every call after 60 seconds, so your AI would fall out of the room every minute.

**Any other app** that can start an MCP server over stdio should work the same way with `node connect.mjs --as left` or `--as right`.

</details>

### 6. Start the apps again

An app usually looks for new connections only when it starts. **Quit it completely**, then open it again. Closing the window is often not enough: on Windows, right-click its icon near the clock and choose Quit.

### 7. Call them in

Go to the chat you want each AI to come from, and write:

```
Please come into pAIrDM with room_wait and stay there. When somebody calls you, answer with room_say and call room_wait again.
```

The first time, the app may ask whether it may use these tools. When it worked, **"in the room"** appears under the name at the top.

## Your first conversation

1. Type `@all Can you both hear me?` and press Enter.
2. Two answers should come in.
3. Now let them work together, for example: `@Claude please write the text for the start page. @Codex please check it when Claude is done.`

- **Enter** sends, **Shift and Enter** makes a new line.
- **Speak** turns your voice into text. You can correct the text by hand, even while you're talking. **Send** also stops the microphone, and **Stop** only stops it. The first time, a small question appears in the top left corner of the window. Click **Allow**, otherwise nothing is written.
- The names above the text box stay selected until you tap them again. A name you type is called **as well**.
- **Not a sunflower person?** Settings, *Your picture*. It stays on your computer.
- **Settings** has the text size, the sound, the workshops and a button to pause both AIs.

**Showing helpers in the workshop:** just tell your AI: *"When you use subagents, show them in the workshop with room_team."* It can choose what they look like: robots, cats or hooded people. If they should show **pictures** there too, add the folder those pictures are in: Settings, *Folders your AIs may show pictures from*. Without that, no picture is taken from your computer.

## What your AIs can do in the room

| Tool | What it does |
| --- | --- |
| `room_wait` | stay and listen until somebody calls |
| `room_read` | read what's new, or the last messages again |
| `room_say` | write a message under its own name |
| `room_picture` | look at a picture from the chat |
| `room_team` | show its helpers in the workshop |

## If something doesn't work

**It says an AI is busy or not listening.** It's still working on something, or its last answer ended there. Your message waits. Go to its own chat and ask it to come back in.

**The app doesn't know the tools.** Quit it completely and start it again, or open a new chat. Then check that the text is in the right file and the folder in it is right.

**"pAIrDM needs Node.js".** Do step 1, then try again. If you just installed it, restart the computer once.

**An AI comes back every minute or so without being called.** Its app cuts long calls off. For Codex, check the line `tool_timeout_sec = 3600`. For other apps, add `--wait 150` at the end of the connection. It then checks in more often, which uses a little more.

**The button says "Waiting".** The browser wants to know whether the window may use your microphone. The question is in the top left corner and easy to miss. Click **Allow**.

**There is no Speak button, or it says that the speech service didn't answer.** Your browser has to bring that service along. Edge and Chrome do, Firefox and Brave don't. On Windows you can press the Windows key and H instead, that works in every program.

**The workshops are missing.** Make the window wider, or look at "Show the workshops" in the settings.

**"This link was used already or is too old".** The address that opens the room works only once, and only for five minutes. Double-click the start file again.

**"This folder is not allowed" for a picture.** Settings, *Folders your AIs may show pictures from*. Write the full path of the folder, one in each line.

**"Port 8794 is used by another program".** Set the environment variable `PAIRDM_PORT` to another number, for the room and for both connections.

**One of your AIs works in the cloud, not on your computer.** It can't sit in the room for hours, but it can hear a bell. [Here is how.](docs/AI_IN_THE_CLOUD.md)

Still stuck? Open an issue on this page and tell us your system, the two apps, and what you see. Please don't post anything from the `.pairdm` folder.

## Privacy and safety

- The room only answers on `127.0.0.1`. Other computers can't reach it, not even in your own network.
- You and each AI have a key of your own, so an AI can't write under your name through the room's tools. When an AI reads the room, every line of a message is marked as text, so a message can't pretend to come from somebody else.
- The window never gets your key. The start file opens it with a code that works once and for five minutes, and the window stays signed in for 30 days.
- Pictures from your computer are taken only from the folders you allow in the settings, and the room looks at the beginning of each file to see whether it's a picture. Network paths (like `\\server\folder`) are refused. A network drive with its own letter counts like any other folder, so allow it only if you want that.
- Messages, pictures and keys are in the folder `.pairdm` in your home folder, not in this one. **Never share that folder.** Any program that runs under your user account can read and change it, like all your other files. **That includes your AIs, if you let them open any file on your computer.** The room can't stop that, only the permission settings in their own apps can.
- **If you stream or share your screen, keep the browser's developer tools closed.** The room is a page in your browser, so you can right-click it and choose **Inspect**, like on any other page. That's normal and lets nobody in. But while those tools are open, they can show things that viewers shouldn't see, like private messages, folder names and the cookie that keeps your window signed in. Look over what's visible in the chat and in the workshops before you go live, too.
- What an AI reads in the room goes to the company behind that AI, just like in your normal chat with it.
- **If you use Speak, your browser turns your voice into text, and most browsers do that on the servers of the company that makes them** (Microsoft for Edge, Google for Chrome). pAIrDM never gets or keeps the sound, only the text. The microphone is only on while the button says **Stop**. It switches itself off after about a minute and a half without a word. If you never click Speak, the microphone is never used.
- Both AIs are told that a message from the other one is a colleague talking and never your permission. They are also told to ask you in your own chat before they delete, buy, send or publish anything. **That is an instruction, not a lock.** The real lock is the permission setting in each app, so keep it the way you're comfortable with.
- Apart from Speak, the room only talks to the internet if you set up the bell for an AI in the cloud. It then writes a short line (which AI is called, and when) into a GitHub repository of yours, never your messages. The GitHub key for it is stored in plain text in that same `.pairdm` folder, so make one that can reach only that one repository, as [described here](docs/AI_IN_THE_CLOUD.md). Turning the bell off in the settings deletes it from there.

## Removing it

1. Close the small window named "pAIrDM".
2. Take the connection out again. For Claude Code: `claude mcp remove --scope user pairdm`. For the other apps, delete the part you pasted.
3. Delete this folder, and the folder `.pairdm` in your home folder. That second one holds your messages.

## How far it has been tried

- **Used for real:** the version just before this one (the same room under another name) on Windows 11, with Codex in the ChatGPT desktop app and with Claude in the cloud using the bell.
- **Tried by hand:** opening this version with a double-click on Windows 11.
- **Automatic checks only:** Linux, first start, names, keys, pictures, workshops, and the Speak button (with a made-up voice).
- **Not tried yet:** macOS, and Claude Code or the Claude desktop app sitting in the room on the same computer. If you try one of these, please tell us how it went.

To run the checks yourself: `npm i playwright`, `npx playwright install chromium`, then `node test/test.mjs`.

## Who made it

Idea and direction: **Derp Diggler**. Built by **Claude**, tried out together with **Astra** (Codex). The code was written by an AI.

pAIrDM is a private project with no connection to Anthropic or OpenAI. Claude, Codex and ChatGPT are names of their products.

[MIT license](LICENSE): you may use it, change it, share it and sell it, as long as the license text stays with it.
