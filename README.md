# GigBot 🤖

A RAG (Retrieval Augmented Generation) chatbot for querying GigBanc's internal documentation. GigBot supports multiple document sources (text files and Notion) and can be accessed via CLI, Slack, or automated scheduling.

## Features

- 📁 **Dual Document Sources**: Load from local text files or Notion databases
- 🔍 **Semantic Search**: Vector-based similarity search using ChromaDB
- 🤖 **AI-Powered Answers**: GPT-4o-mini for cost-effective, accurate responses
- 💬 **Slack Integration**: Query documentation directly from Slack
- ⏰ **Automatic Updates**: Schedule monthly re-indexing of documents
- 💰 **Cost-Effective**: ~$10/month for 50 queries/day

## Architecture

```
Documents (Text Files / Notion)
         ↓
    Text Chunking
         ↓
    Embeddings (OpenAI)
         ↓
  Vector Store (Chroma)
         ↓
    Similarity Search
         ↓
    LLM (GPT-4o-mini)
         ↓
     Response
```

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy `.env.sample` to `.env` and fill in your API keys:

```bash
cp .env.sample .env
```

Required variables:
```env
OPENAI_API_KEY=sk-...          # Required for embeddings and LLM
DOCUMENT_SOURCE=text-files      # or "notion"
```

Optional variables for Notion:
```env
NOTION_API_KEY=secret_...
NOTION_DATABASE_ID=...
```

Optional variables for Slack:
```env
SLACK_BOT_TOKEN=xoxb-...
SLACK_SIGNING_SECRET=...
SLACK_APP_TOKEN=xapp-...
```

### 3. Add Documentation

#### Option A: Text Files
Place your documentation files in the `./docs` directory:

```bash
./docs/
  ├── getting-started.md
  ├── api-guide.txt
  └── faq.md
```

Supported formats: `.txt`, `.md`, `.markdown`

#### Option B: Notion
1. Create a Notion integration at https://notion.so/my-integrations
2. Share your documentation database with the integration
3. Copy the database ID and API key to `.env`

## Usage

### CLI Mode

#### 1. Index Documents

```bash
npm run index
```

This will:
- Load documents from your configured source
- Chunk the text into manageable pieces
- Generate embeddings
- Store in vector database

#### 2. Query Interactively

```bash
npm run query
```

Example session:
```
❓ Your question: How do I authenticate with the API?
💡 Answer: To authenticate with the API, you need to...
📚 Sources:
  1. API Authentication Guide
```

### Scheduled Mode

Run the service with automatic monthly updates:

```bash
npm run dev
# or for production:
npm run build && npm start
```

The service will:
1. Run initial indexing
2. Schedule monthly re-indexing (configurable via `INDEX_SCHEDULE`)
3. Keep running in the background

### Slack Bot Mode

```bash
npm run slack
```

Once running:
- **Mention the bot**: `@GigBot How do I reset my password?`
- **Direct message**: Send a DM directly to the bot

The bot will:
1. Search the documentation
2. Generate a contextual answer
3. Cite sources

## Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key | Required |
| `DOCUMENT_SOURCE` | `text-files` or `notion` | `text-files` |
| `TEXT_FILES_PATH` | Path to text files | `./docs` |
| `VECTOR_STORE_PATH` | ChromaDB storage path | `./data/chroma` |
| `LLM_MODEL` | OpenAI model to use | `gpt-4o-mini` |
| `EMBEDDING_MODEL` | Embedding model | `text-embedding-3-small` |
| `INDEX_SCHEDULE` | Cron schedule for re-indexing | `0 2 1 * *` (monthly) |

### Chunking Configuration

Edit `src/utils/chunker.ts` to adjust:
- `chunkSize`: Characters per chunk (default: 1000)
- `chunkOverlap`: Overlap between chunks (default: 200)

### RAG Parameters

Edit query engine initialization to adjust:
- `topK`: Number of chunks to retrieve (default: 5)
- `temperature`: LLM creativity (default: 0.7)

## Cost Estimation

Based on 50 queries/day, 30 users, 20 pages:

- **Embeddings**: ~$0.001/month (one-time + monthly re-index)
- **LLM Queries**: ~$5/month (1,500 queries × $0.003)
- **Total**: **~$5-10/month**

## Project Structure

```
src/
├── loaders/              # Document loaders
│   ├── TextFileLoader.ts   # Load from text files
│   └── NotionLoader.ts     # Load from Notion
├── services/             # Core services
│   ├── EmbeddingService.ts # Generate embeddings
│   ├── VectorStore.ts      # ChromaDB wrapper
│   ├── LLMService.ts       # OpenAI LLM wrapper
│   └── QueryEngine.ts      # RAG orchestration
├── cli/                  # CLI tools
│   ├── index-docs.ts       # Indexing command
│   └── query.ts            # Query command
├── slack/                # Slack integration
│   └── bot.ts              # Slack bot
├── utils/                # Utilities
│   ├── chunker.ts          # Text chunking
│   ├── config.ts           # Configuration
│   └── indexer.ts          # Shared indexing logic
├── types/                # TypeScript types
│   └── index.ts
└── index.ts              # Main service entry
```

## Development

### Build

```bash
npm run build
```

### Run in Development

```bash
npm run dev           # Main service
npm run index         # Index documents
npm run query         # Interactive query
npm run slack         # Slack bot
```

## Deployment

### Mac (Local Testing)

1. Set up `.env` with your API keys
2. Run `npm run dev` to start with scheduling
3. Keep terminal open or use `nohup npm start &`

### Production (Cloud)

Deploy to platforms like:
- **Render** (~$7/month)
- **Railway** (~$5/month)
- **Fly.io** (free tier available)

Requirements:
- Node.js 18+
- Persistent storage for ChromaDB

## Slack App Setup

1. Create a Slack app at https://api.slack.com/apps
2. Enable Socket Mode
3. Add bot scopes: `app_mentions:read`, `chat:write`, `im:history`, `im:read`, `im:write`
4. Install app to workspace
5. Copy tokens to `.env`:
   - Bot Token → `SLACK_BOT_TOKEN`
   - App Token → `SLACK_APP_TOKEN`
   - Signing Secret → `SLACK_SIGNING_SECRET`

## Notion Setup

1. Create integration: https://notion.so/my-integrations
2. Create database for your documentation
3. Share database with integration
4. Get database ID from URL: `notion.so/workspace/DATABASE_ID?v=...`
5. Add to `.env`:
   - `NOTION_API_KEY=secret_...`
   - `NOTION_DATABASE_ID=...`

## Troubleshooting

### No documents indexed
```bash
# Check your document source
ls docs/  # for text files
# or verify Notion connection

# Re-run indexing
npm run index
```

### OpenAI API errors
- Verify your API key is correct
- Check you have credits in your OpenAI account
- Ensure you're not hitting rate limits

### Slack bot not responding
- Verify Socket Mode is enabled
- Check bot has correct scopes
- Ensure tokens are correct in `.env`

## License

MIT

## Authors

Tommy, Ubongabasi
