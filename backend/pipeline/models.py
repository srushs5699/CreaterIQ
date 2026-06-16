from sqlalchemy import Column, Integer, String, Float, DateTime, Text
from sqlalchemy.sql import func
from pgvector.sqlalchemy import Vector
from pipeline.db import Base


class Post(Base):
    __tablename__ = "posts"

    id = Column(Integer, primary_key=True, index=True)
    platform = Column(String(50))
    content_type = Column(String(50))
    caption = Column(Text)
    likes = Column(Integer, default=0)
    comments = Column(Integer, default=0)
    shares = Column(Integer, default=0)
    reach = Column(Integer, default=0)
    engagement_rate = Column(Float, default=0.0)
    posted_at = Column(DateTime, nullable=True)
    embedding = Column(Vector(384))
    created_at = Column(DateTime, server_default=func.now())


class StrategyChunk(Base):
    __tablename__ = "strategy_chunks"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(Text)
    source = Column(String(255))
    embedding = Column(Vector(384))
    created_at = Column(DateTime, server_default=func.now())
