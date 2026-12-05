"""登入權杖（token）與管理員權限檢查。

token 格式：base64url(JSON payload) + "." + HMAC-SHA256 簽章
密鑰優先讀取 AUTH_SECRET；未設定時由 DATABASE_URL 推導（同一部署的所有實例一致）。
"""
import base64
import hashlib
import hmac
import json
import os
import secrets
import time
from typing import Optional

from fastapi import Depends, Header, HTTPException

from app.db import DATABASE_URL

TOKEN_TTL_SECONDS = 8 * 60 * 60  # 8 小時


def _secret() -> bytes:
    explicit = os.getenv("AUTH_SECRET", "").strip()
    if explicit:
        return explicit.encode()
    if DATABASE_URL:
        return hashlib.sha256(("aero-auth:" + DATABASE_URL).encode()).digest()
    return _RANDOM_SECRET


_RANDOM_SECRET = secrets.token_bytes(32)


def _b64(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def _unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def create_token(username: str, role: str) -> str:
    payload = _b64(json.dumps({"u": username, "r": role, "exp": int(time.time()) + TOKEN_TTL_SECONDS}).encode())
    sig = _b64(hmac.new(_secret(), payload.encode(), hashlib.sha256).digest())
    return f"{payload}.{sig}"


def verify_token(token: str) -> Optional[dict]:
    try:
        payload, sig = token.split(".", 1)
        expected = _b64(hmac.new(_secret(), payload.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(sig, expected):
            return None
        data = json.loads(_unb64(payload))
        if data.get("exp", 0) < time.time():
            return None
        return {"username": data["u"], "role": data["r"]}
    except Exception:
        return None


def current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="請先登入")
    user = verify_token(authorization[7:].strip())
    if not user:
        raise HTTPException(status_code=401, detail="登入已失效，請重新登入")
    return user


def require_admin(user: dict = Depends(current_user)) -> dict:
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="需要管理員權限")
    return user


# ---- 記憶體模式用的密碼雜湊（PostgreSQL 模式改用 pgcrypto 的 crypt()） ----
def hash_password(password: str, salt: Optional[str] = None) -> str:
    salt = salt or secrets.token_hex(8)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 200_000).hex()
    return f"pbkdf2${salt}${digest}"


def check_password(password: str, stored: str) -> bool:
    try:
        _, salt, _ = stored.split("$", 2)
    except ValueError:
        return False
    return hmac.compare_digest(hash_password(password, salt), stored)
