# kosa8 for Raycast

**[kosa8](https://kosa8.com): Zero Trust cybersecurity infrastructure for AI agents.** Every agent sealed in its own microVM. Every action verified and recorded.

Run commands in sealed [kosa8](https://kosa8.com) microVM sandboxes, and manage your kosa8 Cloud sandboxes, from Raycast.

- **Run Command in Sandbox:** type a shell command, for example `python3 -c 'print(6 * 7)'`. It runs in a fresh sandbox that is removed afterwards, and you see stdout, stderr and the exit code.
- **Search Sandboxes:** list your sandboxes. From each one you can open it in the dashboard, copy its id, put it to sleep or delete it.
- **Raycast AI:** `@kosa8` gives Raycast AI a sandbox to run code in, away from your machine. Each run asks for your confirmation first.

Each kosa8 sandbox is a microVM with its own Linux kernel. Network rules and keys stay on the host, out of the sandbox's reach.

## Setup

1. Create an API key at [app.kosa8.com](https://app.kosa8.com), under Keys & secrets. The Starter plan is free, with no card, and includes $10 of one-time kosa8 Cloud usage. See [pricing](https://kosa8.com/pricing/).
2. Paste the key into the extension's preferences the first time you run a command.

## Development

```bash
npm install
npm run dev      # ray develop
npm test         # unit tests for the API client (node --test)
npm run lint
```

MIT licensed.
