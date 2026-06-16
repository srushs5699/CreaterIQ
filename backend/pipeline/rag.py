import time
import random
from opentelemetry import trace
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_core.runnables import RunnableLambda, RunnablePassthrough

from pipeline.embedder import get_embedder
from pipeline.models import Post, StrategyChunk
from pipeline.db import SessionLocal
from observability.metrics import (
    LLM_LATENCY,
    LLM_TOKEN_COUNTER,
    RAG_RETRIEVAL_COUNTER,
    INSIGHT_REQUEST_COUNTER,
)

tracer = trace.get_tracer("creatoriq.rag")

# ── Prompt Template ──────────────────────────────────────────────────────────
GROWTH_PROMPT = PromptTemplate.from_template(
    """You are a world-class social media growth strategist with deep expertise in creator analytics.

A creator has submitted a post for analysis. Based on the post data and relevant strategy research below,
generate a personalized, specific growth playbook — not generic advice.

## Post Data
Platform: {platform}
Content Type: {content_type}
Caption: {caption}
Likes: {likes} | Comments: {comments} | Shares: {shares}
Reach: {reach} | Engagement Rate: {engagement_rate:.1%}

## Relevant Strategy Research
{strategy_context}

## Similar High-Performing Posts
{similar_posts}

## Your Task
Provide:
1. Performance Assessment (2-3 sentences on what worked and what didn't)
2. Top 3 Growth Actions (specific, actionable, numbered)
3. Predicted Next Post Format (what to post next and why)
4. Engagement Score (0-100) with reasoning

Be specific. Reference the actual numbers. Avoid generic advice.
"""
)

# ── Mocked LLM responses ─────────────────────────────────────────────────────
MOCK_INSIGHTS = [
    {
        "assessment": "Your {content_type} on {platform} hit a {engagement_rate:.1%} engagement rate — {performance_label}. The caption's direct hook is working, but shares are underperforming relative to likes, which suggests the content is resonating but not triggering the 'send this to someone' reflex.",
        "actions": [
            "Add a share-trigger CTA in the last 3 seconds of your next Reel — something like 'Tag someone who needs to hear this.' Share rate typically jumps 25-40% with explicit prompts.",
            "Repost this content as a carousel with each key point as its own slide. Carousels on {platform} get 3x more reach from the algorithm because they track time-on-content.",
            "Reply to every comment in the first 60 minutes after your next post. Early comment velocity is the #1 signal {platform}'s algorithm uses for distribution decisions.",
        ],
        "next_post": "Post a 'What I got wrong' follow-up to this content. Contrarian or corrective content on the same topic consistently outperforms the original by 40-60% because it re-engages everyone who saw the first post.",
        "score": None,
    },
    {
        "assessment": "This {content_type} generated {likes} likes but only {comments} comments — a like-to-comment ratio of {like_comment_ratio:.0f}:1. Healthy creator content targets a 10:1 ratio or lower. The content is visually appealing but not sparking dialogue.",
        "actions": [
            "Open your next caption with a direct question before delivering value. 'What's your biggest struggle with X?' primes the audience to respond before they've even finished reading.",
            "Your {engagement_rate:.1%} engagement rate is {performance_label} for {platform}. To push into the top 10%, increase posting frequency to 5x/week for the next 30 days — consistency compounds faster than quality alone.",
            "Identify your top 3 comments on this post and create a dedicated response video or post. Responding to audience questions publicly builds parasocial trust and generates follow-up content ideas.",
        ],
        "next_post": "Create a 'Responding to your comments' video using the top questions from this post. This format consistently drives 50-80% higher comment rates because the audience sees their input matters.",
        "score": None,
    },
    {
        "assessment": "With {reach} reach and {shares} shares, your viral coefficient (shares/reach) is {viral_coef:.3f}. For content to spread organically, you need a coefficient above 0.005. Your content is currently a closed loop — people consume but don't distribute.",
        "actions": [
            "Restructure your next post around a 'steal this' framework. Give the audience something concrete they can take and use immediately — a template, a checklist, a script. Utility-driven content has 3x higher share rates.",
            "Add text overlays to the first 2 seconds of your next video. 68% of {platform} users watch with sound off — if your hook isn't readable without audio, you're losing more than half your potential audience before they decide to stay.",
            "Test posting at 7am local time for your next 5 posts. Your current engagement pattern suggests your audience skews to morning consumption, and you're likely missing the peak window.",
        ],
        "next_post": "Build a 'before and after' post showing a real transformation in your niche. Before/after content generates the highest save rates of any format because people bookmark it for reference.",
        "score": None,
    },
]


def score_engagement(engagement_rate: float, platform: str) -> int:
    benchmarks = {
        "Instagram": 0.035,
        "TikTok": 0.06,
        "YouTube": 0.04,
        "LinkedIn": 0.025,
        "Twitter": 0.015,
    }
    benchmark = benchmarks.get(platform, 0.035)
    ratio = engagement_rate / benchmark
    if ratio >= 2.0:
        return random.randint(88, 97)
    elif ratio >= 1.5:
        return random.randint(75, 87)
    elif ratio >= 1.0:
        return random.randint(60, 74)
    elif ratio >= 0.5:
        return random.randint(40, 59)
    else:
        return random.randint(20, 39)


def performance_label(engagement_rate: float, platform: str) -> str:
    benchmarks = {"Instagram": 0.035, "TikTok": 0.06, "YouTube": 0.04, "LinkedIn": 0.025, "Twitter": 0.015}
    benchmark = benchmarks.get(platform, 0.035)
    ratio = engagement_rate / benchmark
    if ratio >= 2.0:
        return "exceptional"
    elif ratio >= 1.5:
        return "above average"
    elif ratio >= 1.0:
        return "on par with platform average"
    elif ratio >= 0.5:
        return "below average"
    else:
        return "significantly underperforming"


# ── Vector retrieval ─────────────────────────────────────────────────────────
def retrieve_similar_posts(caption: str, platform: str, limit: int = 3) -> list:
    with tracer.start_as_current_span("vector_search.posts"):
        db = SessionLocal()
        try:
            embedder = get_embedder()
            query_vec = embedder.encode(caption).tolist()
            results = (
                db.query(Post)
                .filter(Post.platform == platform)
                .order_by(Post.embedding.cosine_distance(query_vec))
                .limit(limit)
                .all()
            )
            RAG_RETRIEVAL_COUNTER.labels(type="posts").inc()
            return results
        finally:
            db.close()


def retrieve_strategy_chunks(caption: str, limit: int = 3) -> list:
    with tracer.start_as_current_span("vector_search.strategy"):
        db = SessionLocal()
        try:
            embedder = get_embedder()
            query_vec = embedder.encode(caption).tolist()
            results = (
                db.query(StrategyChunk)
                .order_by(StrategyChunk.embedding.cosine_distance(query_vec))
                .limit(limit)
                .all()
            )
            RAG_RETRIEVAL_COUNTER.labels(type="strategy").inc()
            return results
        finally:
            db.close()


# ── Mocked LLM call ──────────────────────────────────────────────────────────
def mock_llm_call(prompt_text: str, post_data: dict) -> dict:
    with tracer.start_as_current_span("llm.inference"):
        start = time.time()
        time.sleep(random.uniform(0.3, 0.8))  # simulate LLM latency

        template = random.choice(MOCK_INSIGHTS)
        er = post_data["engagement_rate"]
        platform = post_data["platform"]
        label = performance_label(er, platform)
        score = score_engagement(er, platform)
        lc_ratio = post_data["likes"] / max(post_data["comments"], 1)
        viral_coef = post_data["shares"] / max(post_data["reach"], 1)

        fmt = lambda s: s.format(
            content_type=post_data["content_type"],
            platform=platform,
            engagement_rate=er,
            performance_label=label,
            likes=post_data["likes"],
            comments=post_data["comments"],
            shares=post_data["shares"],
            reach=post_data["reach"],
            like_comment_ratio=lc_ratio,
            viral_coef=viral_coef,
        )

        latency = time.time() - start
        tokens_in = len(prompt_text.split()) * 1.3
        tokens_out = 280

        LLM_LATENCY.observe(latency)
        LLM_TOKEN_COUNTER.labels(direction="input").inc(tokens_in)
        LLM_TOKEN_COUNTER.labels(direction="output").inc(tokens_out)

        return {
            "assessment": fmt(template["assessment"]),
            "actions": [fmt(a) for a in template["actions"]],
            "next_post": fmt(template["next_post"]),
            "score": score,
            "latency_ms": round(latency * 1000, 2),
            "tokens_used": int(tokens_in + tokens_out),
        }


# ── Main RAG pipeline ────────────────────────────────────────────────────────
def run_rag_pipeline(post_data: dict) -> dict:
    with tracer.start_as_current_span("rag.pipeline"):
        INSIGHT_REQUEST_COUNTER.inc()

        caption = post_data.get("caption", "")
        platform = post_data.get("platform", "Instagram")

        # Step 1: Retrieve similar posts via vector search
        similar = retrieve_similar_posts(caption, platform)
        similar_text = "\n".join(
            [f"- [{p.platform}] {p.content_type}: {p.likes} likes, {p.engagement_rate:.1%} ER" for p in similar]
        ) or "No similar posts found in history."

        # Step 2: Retrieve strategy chunks via vector search
        strategy_chunks = retrieve_strategy_chunks(caption)
        strategy_text = "\n".join([f"• {c.content} (Source: {c.source})" for c in strategy_chunks]) or "No strategy context found."

        # Step 3: Build prompt using LangChain PromptTemplate
        prompt_text = GROWTH_PROMPT.format(
            platform=platform,
            content_type=post_data.get("content_type", "Post"),
            caption=caption,
            likes=post_data.get("likes", 0),
            comments=post_data.get("comments", 0),
            shares=post_data.get("shares", 0),
            reach=post_data.get("reach", 0),
            engagement_rate=post_data.get("engagement_rate", 0.0),
            strategy_context=strategy_text,
            similar_posts=similar_text,
        )

        # Step 4: Mocked LLM inference (swap 3 lines here for real Claude/OpenAI)
        result = mock_llm_call(prompt_text, post_data)

        return {
            **result,
            "similar_posts": [
                {"platform": p.platform, "content_type": p.content_type, "likes": p.likes, "engagement_rate": p.engagement_rate}
                for p in similar
            ],
            "strategy_context": [{"content": c.content, "source": c.source} for c in strategy_chunks],
        }
