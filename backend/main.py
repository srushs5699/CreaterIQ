from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import make_asgi_app
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor, ConsoleSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor

from api.routes import router
from observability.metrics import setup_metrics
from pipeline.db import init_db
from pipeline.seed import seed_data

# ── OpenTelemetry setup ──────────────────────────────────────────────────────
provider = TracerProvider()
provider.add_span_processor(BatchSpanProcessor(ConsoleSpanExporter()))
trace.set_tracer_provider(provider)

# ── FastAPI app ──────────────────────────────────────────────────────────────
app = FastAPI(
    title="CreatorIQ API",
    description="AI Content Performance Analyzer & Growth Pattern Intelligence Engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Prometheus metrics endpoint ──────────────────────────────────────────────
metrics_app = make_asgi_app()
app.mount("/metrics", metrics_app)

# ── Routes ───────────────────────────────────────────────────────────────────
app.include_router(router, prefix="/api")

# ── Instrument FastAPI with OpenTelemetry ────────────────────────────────────
FastAPIInstrumentor.instrument_app(app)

setup_metrics()


@app.on_event("startup")
async def startup():
    init_db()
    seed_data()


@app.get("/health")
def health():
    return {"status": "ok", "service": "CreatorIQ API"}
