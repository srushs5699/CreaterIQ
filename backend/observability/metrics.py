from prometheus_client import Histogram, Counter, Gauge

LLM_LATENCY = Histogram(
    "creatoriq_llm_inference_latency_seconds",
    "Latency of LLM inference calls",
    buckets=[0.1, 0.25, 0.5, 1.0, 2.0, 5.0],
)

LLM_TOKEN_COUNTER = Counter(
    "creatoriq_llm_tokens_total",
    "Total LLM tokens used",
    ["direction"],  # input / output
)

RAG_RETRIEVAL_COUNTER = Counter(
    "creatoriq_rag_retrievals_total",
    "Total vector search retrievals",
    ["type"],  # posts / strategy
)

INSIGHT_REQUEST_COUNTER = Counter(
    "creatoriq_insight_requests_total",
    "Total insight generation requests",
)

ACTIVE_USERS = Gauge(
    "creatoriq_active_users",
    "Estimated active users (based on API activity)",
)


def setup_metrics():
    # Pre-initialize label combinations to avoid missing series in Grafana
    LLM_TOKEN_COUNTER.labels(direction="input")
    LLM_TOKEN_COUNTER.labels(direction="output")
    RAG_RETRIEVAL_COUNTER.labels(type="posts")
    RAG_RETRIEVAL_COUNTER.labels(type="strategy")
    print("✅ Prometheus metrics initialized")
