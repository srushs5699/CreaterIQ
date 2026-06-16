# CreatorIQ — AI Content Performance Analyzer & Growth Pattern Intelligence Engine

> 50M people call themselves creators. Fewer than 2% ever figure out what actually works for their specific audience. CreatorIQ is the AI pipeline that analyzes every post, finds the pattern, and tells you exactly what to do next.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CreatorIQ Stack                          │
├─────────────┬──────────────────────┬────────────────────────────┤
│  Frontend   │       Backend        │      Infrastructure        │
│  React      │  FastAPI (Python)    │  PostgreSQL + pgvector     │
│  Recharts   │  LangChain RAG       │  Prometheus                │
│  React      │  OpenTelemetry       │  Grafana                   │
│  Router     │  Prometheus Client   │  Docker Compose            │
└─────────────┴──────────────────────┴────────────────────────────┘
```

### Data Flow
1. Post data ingested → FastAPI endpoint
2. Caption embedded via `sentence-transformers/all-MiniLM-L6-v2`
3. Vector search over historical posts + strategy knowledge base via **pgvector**
4. **LangChain** builds prompt from retrieved context
5. **LLM inference** (mocked — swap 3 lines for Claude/OpenAI)
6. **OpenTelemetry** traces every inference call
7. **Prometheus** scrapes metrics every 15s
8. **Grafana** dashboards LLM latency, token usage, RAG retrievals

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | FastAPI, Python, LangChain, sentence-transformers |
| Database | PostgreSQL + pgvector |
| Observability | OpenTelemetry, Prometheus, Grafana |
| Frontend | React, Recharts, React Router |
| Infrastructure | Docker, Docker Compose |
| CI/CD | GitHub Actions |

---

## Quick Start

### Prerequisites
- Docker + Docker Compose installed
- Git

### Run

```bash
git clone https://github.com/srushs5699/CreaterIQ.git
cd CreaterIQ
docker compose up --build
```

### Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs | http://localhost:8000/docs |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 (admin/admin) |

---

## Optional: Add Real Dataset

1. Download [Social Media Engagement Dataset](https://www.kaggle.com/datasets) from Kaggle
2. Save as `backend/data/social_media_engagement.csv`
3. Restart the backend — it auto-loads on startup

---

## Optional: Enable Real LLM

To switch from mocked to real Claude API, edit `backend/pipeline/rag.py`:

```python
# Replace mock_llm_call with:
from anthropic import Anthropic
client = Anthropic(api_key="your-key")
response = client.messages.create(model="claude-sonnet-4-6", max_tokens=1000, messages=[{"role": "user", "content": prompt_text}])
```

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stats` | Dashboard stats |
| GET | `/api/posts` | All tracked posts |
| POST | `/api/posts` | Add a new post |
| POST | `/api/analyze` | Run RAG pipeline on a post |
| GET | `/api/playbook/{platform}` | Platform growth playbook |
| GET | `/api/observability` | LLM metrics summary |
| GET | `/metrics` | Prometheus metrics endpoint |

---

## Project Structure

```
creatoriq/
├── frontend/
│   └── src/
│       ├── pages/          # Dashboard, Analyzer, Playbook, Posts, Observability
│       ├── components/     # Layout, Sidebar
│       └── utils/          # API client
├── backend/
│   ├── main.py             # FastAPI app + OpenTelemetry setup
│   ├── api/routes.py       # All API endpoints
│   ├── pipeline/
│   │   ├── rag.py          # LangChain RAG pipeline
│   │   ├── models.py       # SQLAlchemy models (Post, StrategyChunk)
│   │   ├── seed.py         # Data seeder
│   │   ├── embedder.py     # Sentence transformer
│   │   └── db.py           # PostgreSQL + pgvector setup
│   └── observability/
│       └── metrics.py      # Prometheus metrics definitions
├── infra/
│   ├── prometheus/         # Prometheus config
│   └── grafana/            # Grafana datasources + dashboards
├── .github/workflows/      # GitHub Actions CI/CD
└── docker-compose.yml
```
