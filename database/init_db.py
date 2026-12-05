import os
from pathlib import Path
from dotenv import load_dotenv
import psycopg

ROOT_DIR = Path(__file__).resolve().parents[1]
load_dotenv(ROOT_DIR / ".env")


def main():
    database_url = os.getenv("DATABASE_URL", "").strip()
    if not database_url:
        raise RuntimeError("未設定 DATABASE_URL，請先檢查 .env 檔案。")

    schema_sql = (ROOT_DIR / "database" / "schema.sql").read_text(encoding="utf-8")
    seed_sql = (ROOT_DIR / "database" / "seed.sql").read_text(encoding="utf-8")

    with psycopg.connect(database_url) as conn:
        with conn.cursor() as cur:
            cur.execute(schema_sql)
            cur.execute(seed_sql)
        conn.commit()
    print("[OK] PostgreSQL / Neon 資料庫初始化完成。")


if __name__ == "__main__":
    main()
