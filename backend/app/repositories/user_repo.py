from typing import Optional
from app.db import USE_POSTGRES, MEMORY_STORE, get_db_connection
from app.security import check_password, hash_password

# 記憶體模式：啟動時把示範帳號的密碼轉成雜湊，不保留明碼
for _u in MEMORY_STORE["users"]:
    if "password_plain" in _u:
        _u["password_hash"] = hash_password(_u.pop("password_plain"))


def find_user(username: str, password: str) -> Optional[dict]:
    if USE_POSTGRES:
        with get_db_connection() as conn:
            with conn.cursor() as cur:
                # 密碼以 pgcrypto 的 bcrypt 雜湊儲存，用 crypt() 比對
                cur.execute(
                    "SELECT username, display_name, role "
                    "FROM users WHERE username = %s AND password_hash = crypt(%s, password_hash)",
                    (username, password),
                )
                return cur.fetchone()

    for u in MEMORY_STORE["users"]:
        if u["username"] == username and check_password(password, u["password_hash"]):
            return {
                "username": u["username"],
                "display_name": u["display_name"],
                "role": u["role"],
            }
    return None
