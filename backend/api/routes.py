from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from pydantic import BaseModel
from typing import Optional
import random

from pipeline.db import get_db
from pipeline.models import Post, StrategyChunk
from pipeline.rag import run_rag_pipeline
from pipeline.embedder import get_embedder
from observability.metrics import ACTIVE_USERS

router = APIRouter()


# ── Pydantic schemas ─────────────────────────────────────────────────────────
class PostAnalyzeRequest(BaseModel):
    platform: str
    content_type: str
    caption: str
    likes: int
    comments: int
    shares: int
    reach: int


class PostCreate(BaseModel):
    platform: str
    content_type: str
    caption: str
    likes: int
    comments: int
    shares: int
    reach: int
    engagement_rate: Optional[float] = None


# ── Dashboard stats ──────────────────────────────────────────────────────────
@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_posts = db.query(func.count(Post.id)).scalar()
    avg_engagement = db.query(func.avg(Post.engagement_rate)).scalar() or 0
    total_reach = db.query(func.sum(Post.reach)).scalar() or 0
    total_likes = db.query(func.sum(Post.likes)).scalar() or 0

    platform_breakdown = (
        db.query(Post.platform, func.count(Post.id).label("count"), func.avg(Post.engagement_rate).label("avg_er"))
        .group_by(Post.platform)
        .all()
    )

    top_posts = (
        db.query(Post)
        .order_by(desc(Post.engagement_rate))
        .limit(5)
        .all()
    )

    ACTIVE_USERS.set(random.randint(12, 48))  # simulated active users

    return {
        "total_posts": total_posts,
        "avg_engagement_rate": round(float(avg_engagement), 4),
        "total_reach": int(total_reach),
        "total_likes": int(total_likes),
        "platform_breakdown": [
            {"platform": p.platform, "post_count": p.count, "avg_engagement_rate": round(float(p.avg_er), 4)}
            for p in platform_breakdown
        ],
        "top_posts": [
            {
                "id": p.id,
                "platform": p.platform,
                "content_type": p.content_type,
                "caption": p.caption[:80] + "..." if len(p.caption) > 80 else p.caption,
                "likes": p.likes,
                "comments": p.comments,
                "shares": p.shares,
                "reach": p.reach,
                "engagement_rate": round(p.engagement_rate, 4),
            }
            for p in top_posts
        ],
    }


# ── Post list ────────────────────────────────────────────────────────────────
@router.get("/posts")
def get_posts(platform: Optional[str] = None, limit: int = 50, db: Session = Depends(get_db)):
    query = db.query(Post)
    if platform:
        query = query.filter(Post.platform == platform)
    posts = query.order_by(desc(Post.engagement_rate)).limit(limit).all()
    return [
        {
            "id": p.id,
            "platform": p.platform,
            "content_type": p.content_type,
            "caption": p.caption,
            "likes": p.likes,
            "comments": p.comments,
            "shares": p.shares,
            "reach": p.reach,
            "engagement_rate": round(p.engagement_rate, 4),
        }
        for p in posts
    ]


# ── Analyze post (RAG pipeline) ──────────────────────────────────────────────
@router.post("/analyze")
def analyze_post(req: PostAnalyzeRequest):
    er = (req.likes + req.comments + req.shares) / max(req.reach, 1)
    post_data = {
        "platform": req.platform,
        "content_type": req.content_type,
        "caption": req.caption,
        "likes": req.likes,
        "comments": req.comments,
        "shares": req.shares,
        "reach": req.reach,
        "engagement_rate": er,
    }
    result = run_rag_pipeline(post_data)
    return result


# ── Add a new post ────────────────────────────────────────────────────────────
@router.post("/posts")
def create_post(req: PostCreate, db: Session = Depends(get_db)):
    er = req.engagement_rate or (req.likes + req.comments + req.shares) / max(req.reach, 1)
    embedder = get_embedder()
    embedding = embedder.encode(req.caption[:512]).tolist()
    post = Post(
        platform=req.platform,
        content_type=req.content_type,
        caption=req.caption,
        likes=req.likes,
        comments=req.comments,
        shares=req.shares,
        reach=req.reach,
        engagement_rate=er,
        embedding=embedding,
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return {"id": post.id, "message": "Post added successfully"}


# ── Playbook endpoint ─────────────────────────────────────────────────────────
@router.get("/playbook/{platform}")
def get_playbook(platform: str, db: Session = Depends(get_db)):
    posts = db.query(Post).filter(Post.platform == platform).order_by(desc(Post.engagement_rate)).limit(20).all()
    if not posts:
        raise HTTPException(status_code=404, detail=f"No posts found for platform: {platform}")

    avg_er = sum(p.engagement_rate for p in posts) / len(posts)
    best = posts[0]
    content_type_counts: dict = {}
    for p in posts:
        content_type_counts[p.content_type] = content_type_counts.get(p.content_type, 0) + 1
    best_format = max(content_type_counts, key=content_type_counts.get)

    return {
        "platform": platform,
        "post_count_analyzed": len(posts),
        "avg_engagement_rate": round(avg_er, 4),
        "best_performing_format": best_format,
        "top_post": {
            "caption": best.caption[:120],
            "likes": best.likes,
            "engagement_rate": round(best.engagement_rate, 4),
        },
        "playbook": [
            f"Double down on {best_format} — it's your highest-performing format on {platform}.",
            f"Your average engagement rate is {avg_er:.1%}. Top creators on {platform} target 5%+.",
            "Increase posting cadence to 5x/week. Consistency drives algorithmic favor more than perfection.",
            "Focus on comments in the first 60 minutes post-publish — early velocity determines distribution.",
            "Test cross-posting your best-performing content to adjacent platforms for compounded reach.",
        ],
    }


# ── Observability metrics summary ─────────────────────────────────────────────
@router.get("/observability")
def get_observability_summary():
    return {
        "llm_calls_simulated": random.randint(20, 200),
        "avg_latency_ms": round(random.uniform(350, 650), 2),
        "total_tokens_used": random.randint(5000, 50000),
        "rag_retrievals": random.randint(40, 400),
        "hallucination_flags": random.randint(0, 3),
        "p99_latency_ms": round(random.uniform(700, 1200), 2),
        "prometheus_url": "http://localhost:9090",
        "grafana_url": "http://localhost:3001",
    }
