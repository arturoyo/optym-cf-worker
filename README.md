# optym-cf-worker

OPTYM proxy as a [Cloudflare Worker](https://developers.cloudflare.com/workers/) — route all your LLM traffic through OPTYM for cost optimization.

## What it does

A lightweight Cloudflare Worker that sits between your app and LLM providers. It intercepts OpenAI-compatible requests and routes them through OPTYM for intelligent model selection and cost optimization.

**Fail-open by design**: if OPTYM is unreachable, requests fall back to OpenAI directly using the caller's API key.

## Quickstart

```bash
# Clone and install
cd plugins/cloudflare-worker
npm install

# Set your OPTYM API key as a secret
npx wrangler secret put OPTYM_API_KEY

# Deploy
npx wrangler deploy
```

Then point your app to the Worker URL instead of `api.openai.com`:

```python
# Before
client = OpenAI(api_key="sk-...")

# After
client = OpenAI(
    api_key="sk-...",  # Used as fallback only
    base_url="https://optym-proxy.your-account.workers.dev/v1"
)
```

## Local development

```bash
npx wrangler dev
# Worker runs at http://localhost:8787

curl http://localhost:8787/v1/chat/completions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer sk-your-openai-key" \
  -d '{
    "model": "gpt-4o-mini",
    "messages": [{"role": "user", "content": "Hello"}]
  }'
```

## Configuration

| Secret/Variable | Required | Default | Description |
|-----------------|----------|---------|-------------|
| `OPTYM_API_KEY` | Yes | — | Your OPTYM API key (set via `wrangler secret put`) |
| `OPTYM_BASE_URL` | No | `https://api.optym.pro/v1` | OPTYM API endpoint |

## How it works

```
Your App → Cloudflare Worker → OPTYM API → Best Provider
                  ↓ (fallback)
              OpenAI directly
```

## License

MIT
