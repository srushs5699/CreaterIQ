import os
import json
import numpy as np
import pandas as pd
from pipeline.db import SessionLocal
from pipeline.models import Post, StrategyChunk
from pipeline.embedder import get_embedder

DATA_DIR = os.path.join(os.path.dirname(__file__), "../data")

STRATEGY_DOCS = [
    {
        "content": "Posting consistently at peak hours (7-9am, 12-1pm, 6-9pm) increases engagement by up to 40%. Audience availability determines reach, not just content quality.",
        "source": "Social Media Strategy Research 2024",
    },
    {
        "content": "Short-form video content (15-30 seconds) drives 3x higher engagement than static image posts on TikTok and Instagram Reels. Hook the viewer in the first 2 seconds.",
        "source": "Creator Economy Report 2024",
    },
    {
        "content": "Carousel posts on Instagram generate 3x more reach than single-image posts. Each slide should deliver standalone value while leading to the next.",
        "source": "Instagram Algorithm Analysis 2024",
    },
    {
        "content": "Content with personal storytelling gets 22% more comments and saves than purely informational posts. Vulnerability and authenticity are the strongest engagement drivers.",
        "source": "Audience Psychology in Creator Platforms",
    },
    {
        "content": "Using 3-5 niche hashtags outperforms using 20-30 broad hashtags. Targeted hashtags put content in front of engaged communities rather than flooding generic feeds.",
        "source": "Hashtag Strategy Research 2024",
    },
    {
        "content": "Reply to every comment within the first 60 minutes of posting. Early engagement signals boost algorithmic distribution by up to 50% on most platforms.",
        "source": "Algorithm Behavior Study 2024",
    },
    {
        "content": "Educational content with a clear takeaway gets 45% more saves on Instagram. Saves are the strongest signal for algorithmic amplification.",
        "source": "Content Format Performance Analysis",
    },
    {
        "content": "Cross-posting the same content across platforms with minor adaptations increases total reach by 2.5x without proportional extra effort.",
        "source": "Multi-Platform Creator Strategy Guide",
    },
    {
        "content": "Collaborating with creators in adjacent niches exposes your content to warm audiences. Co-created content averages 65% higher reach than solo posts.",
        "source": "Creator Collaboration Impact Study",
    },
    {
        "content": "Content that asks a direct question in the caption receives 120% more comments. Questions create an open loop the audience wants to close.",
        "source": "Engagement Trigger Research 2024",
    },
]


def seed_data():
    db = SessionLocal()
    try:
        if db.query(Post).count() > 0:
            print("✅ Data already seeded, skipping.")
            return

        embedder = get_embedder()
        print("🌱 Seeding database with post data...")

        # ── Load CSV if available, else use synthetic data ──────────────────
        csv_path = os.path.join(DATA_DIR, "social_media_engagement.csv")
        posts_data = []

        if os.path.exists(csv_path):
            df = pd.read_csv(csv_path)
            df.columns = [c.lower().replace(" ", "_") for c in df.columns]
            for _, row in df.head(200).iterrows():
                posts_data.append(
                    {
                        "platform": str(row.get("platform", "Instagram")),
                        "content_type": str(row.get("content_type", row.get("post_type", "Image"))),
                        "caption": str(row.get("caption", row.get("content", f"Post about {row.get('platform', 'social media')}"))),
                        "likes": int(row.get("likes", row.get("like_count", np.random.randint(100, 10000)))),
                        "comments": int(row.get("comments", row.get("comment_count", np.random.randint(10, 500)))),
                        "shares": int(row.get("shares", row.get("share_count", np.random.randint(5, 200)))),
                        "reach": int(row.get("reach", row.get("impressions", np.random.randint(1000, 50000)))),
                        "engagement_rate": float(row.get("engagement_rate", np.random.uniform(0.01, 0.15))),
                    }
                )
        else:
            posts_data = _generate_synthetic_posts(100)

        for p in posts_data:
            caption = p["caption"] or f"{p['platform']} {p['content_type']} post"
            embedding = embedder.encode(caption[:512]).tolist()
            post = Post(**p, embedding=embedding)
            db.add(post)

        # ── Seed strategy knowledge base ─────────────────────────────────────
        print("🧠 Seeding strategy knowledge base...")
        for doc in STRATEGY_DOCS:
            embedding = embedder.encode(doc["content"]).tolist()
            chunk = StrategyChunk(content=doc["content"], source=doc["source"], embedding=embedding)
            db.add(chunk)

        db.commit()
        print(f"✅ Seeded {len(posts_data)} posts and {len(STRATEGY_DOCS)} strategy chunks")
    except Exception as e:
        print(f"❌ Seeding error: {e}")
        db.rollback()
    finally:
        db.close()


def _generate_synthetic_posts(n: int) -> list:
    platforms = ["Instagram", "TikTok", "YouTube", "LinkedIn", "Twitter"]
    content_types = ["Reel", "Carousel", "Static Image", "Story", "Video", "Thread"]
    captions = [
        "Behind the scenes of my morning routine — this changed everything for my productivity",
        "3 things I wish I knew before starting my creator journey",
        "POV: you finally figured out the algorithm — here's what actually works",
        "Day in the life of a full-time creator — the real numbers",
        "How I went from 0 to 10K followers in 90 days (no paid ads)",
        "The content strategy that doubled my engagement in 30 days",
        "Stop making this mistake with your Reels — do this instead",
        "Why your engagement dropped and exactly how to fix it",
        "My honest review of every scheduling tool I've tried",
        "Tutorial: how I edit my videos in under 20 minutes",
    ]
    posts = []
    rng = np.random.default_rng(42)
    for i in range(n):
        platform = platforms[i % len(platforms)]
        ct = content_types[i % len(content_types)]
        caption = captions[i % len(captions)]
        likes = int(rng.integers(200, 15000))
        comments = int(rng.integers(20, 800))
        shares = int(rng.integers(10, 400))
        reach = int(rng.integers(2000, 80000))
        engagement_rate = round((likes + comments + shares) / max(reach, 1), 4)
        posts.append(
            {
                "platform": platform,
                "content_type": ct,
                "caption": caption,
                "likes": likes,
                "comments": comments,
                "shares": shares,
                "reach": reach,
                "engagement_rate": engagement_rate,
            }
        )
    return posts
