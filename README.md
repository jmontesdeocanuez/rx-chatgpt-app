# Rx Finder — ChatGPT App Demo

A demo ChatGPT app built with the [ChatGPT Apps SDK](https://developers.openai.com/apps-sdk/quickstart/) that showcases how to build a prescription assistant with pharmacy finding, drug pricing, and interaction checking — all displayed in an interactive map UI inside ChatGPT.

This project uses **mock data** and is intended as a learning resource for building ChatGPT apps with the MCP (Model Context Protocol) standard.

![ChatGPT Apps SDK](https://img.shields.io/badge/ChatGPT-Apps%20SDK-10a37f?style=flat-square)
![MCP](https://img.shields.io/badge/Protocol-MCP-blue?style=flat-square)
![Node.js](https://img.shields.io/badge/Node.js-ES%20Modules-339933?style=flat-square)

## What it does

Users can ask ChatGPT natural language questions about prescriptions and pharmacies. The app exposes MCP tools that ChatGPT calls automatically, and renders results in a rich UI with an interactive map (Leaflet.js + OpenStreetMap).

### Tools

| Tool | Description |
|------|-------------|
| `find_nearby_pharmacies` | Find pharmacies near a location. Supports filters: `open_now`, `has_drive_through`, `has_delivery`, `is_24hr`. |
| `get_pharmacy_details` | Get full details for a specific pharmacy (address, phone, hours, features). |
| `ask_rx` | Ask about any prescription drug in plain language — returns coverage tier, copay, generic alternatives, savings, and prior authorization status. |
| `compare_drug_prices` | Compare prices for a drug across nearby pharmacies. Map markers are color-coded: green (cheapest), yellow (mid), red (most expensive). |
| `check_drug_interactions` | Check for known interactions between two or more drugs. Returns severity level (high/moderate/low) and descriptions. |

### Mock data included

- **8 pharmacies** across San Francisco with coordinates, hours, and feature flags
- **10-drug formulary** (Lipitor, Ozempic, Metformin, Eliquis, Adderall, etc.) with tiers, copays, and generic alternatives
- **10 drug interaction pairs** with severity levels
- **Per-pharmacy pricing** for 6 drugs across all pharmacies

## Architecture

```
rx-chatgpt-app/
├── server.js              # MCP server (Node.js) — tools, mock data, HTTP transport
├── public/
│   └── pharmacy-map.html  # UI component — Leaflet.js map + info cards (rendered in ChatGPT iframe)
└── package.json
```

The app follows the standard ChatGPT Apps SDK pattern:

1. **MCP Server** (`server.js`) — Exposes tools and a UI resource over HTTP at `/mcp` using the [Streamable HTTP transport](https://modelcontextprotocol.io/specification/2025-03-26/basic/transports#streamable-http). Built with `@modelcontextprotocol/sdk` and `@modelcontextprotocol/ext-apps`.
2. **Web Component** (`public/pharmacy-map.html`) — A single HTML file with inline CSS/JS rendered inside ChatGPT via an iframe. Communicates with ChatGPT using the MCP Apps bridge (JSON-RPC over `postMessage`).

## Getting started

### Prerequisites

- Node.js 18+
- A ChatGPT account with [developer mode](https://platform.openai.com/docs/guides/developer-mode) enabled

### Install and run

```bash
npm install
node server.js
# → Pharmacy Rx Assistant MCP server listening on http://localhost:8787/mcp
```

### Test locally with MCP Inspector

```bash
npx @modelcontextprotocol/inspector@latest --server-url http://localhost:8787/mcp --transport http
```

### Connect to ChatGPT

1. Expose your local server to the internet (e.g. with [ngrok](https://ngrok.com/)):
   ```bash
   ngrok http 8787
   ```
2. In ChatGPT, go to **Settings → Apps & Connectors → Advanced settings** and enable **Developer mode**.
3. Go to **Settings → Connectors → Create** and paste your public URL with `/mcp` (e.g. `https://abc123.ngrok.app/mcp`).
4. Open a new chat, add your connector from the **+** menu, and try a prompt like:
   - *"Find pharmacies near Union Square in San Francisco"*
   - *"Is Ozempic covered by my plan?"*
   - *"Compare metformin prices near downtown SF"*
   - *"Check interactions between warfarin and aspirin"*

## Example prompts

```
Find me a 24-hour pharmacy nearby
How much does Lipitor cost? Is there a generic?
Compare atorvastatin prices near 37.78, -122.42
I take warfarin and aspirin — any interactions?
Tell me about Eliquis coverage
Which pharmacies near the Mission have delivery?
```

## How this was built

This project was built with [Claude Code](https://claude.ai/code) (Anthropic's CLI agent) using the [OpenAI Developer Docs MCP server](https://developers.openai.com/resources/docs-mcp/) to access the ChatGPT Apps SDK documentation directly during development. The Docs MCP server made it possible to search, browse, and fetch the latest SDK docs without leaving the development workflow.

## Learn more

- [ChatGPT Apps SDK Quickstart](https://developers.openai.com/apps-sdk/quickstart/)
- [Building MCP Servers for ChatGPT](https://developers.openai.com/api/docs/mcp/)
- [MCP Apps UI Standard](https://developers.openai.com/apps-sdk/mcp-apps-in-chatgpt)
- [OpenAI Developer Docs MCP](https://developers.openai.com/resources/docs-mcp/)
- [Model Context Protocol](https://modelcontextprotocol.io/)

## License

MIT
