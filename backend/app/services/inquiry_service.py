from typing import List, Optional
from app.repositories import inquiry_repo, product_repo

SHIPPING_FEE = 150  # 固定物流處理費（與前端試算一致）


def list_inquiries() -> List[dict]:
    return inquiry_repo.fetch_inquiries()


def create_inquiry(payload: dict) -> dict:
    product = product_repo.fetch_product_by_id(payload["product_id"])
    if not product:
        raise ValueError(f"找不到產品編號 {payload['product_id']}")
    if not product["is_active"]:
        raise ValueError(f"產品 {payload['product_id']} 已下架，無法詢價")

    # 金額一律由後端依目前定價計算，不採用前端送來的數字
    data = {**payload, "estimated_total": product["price"] * payload["quantity"] + SHIPPING_FEE}
    return inquiry_repo.insert_inquiry(data)


def track_inquiry(inquiry_id: int, email: str) -> Optional[dict]:
    row = inquiry_repo.fetch_inquiry_by_id(inquiry_id)
    if not row or row["email"].strip().lower() != email.strip().lower():
        return None
    return row


def reply_inquiry(inquiry_id: int, status: str, admin_reply: str) -> Optional[dict]:
    return inquiry_repo.update_inquiry_reply(inquiry_id, status=status, admin_reply=admin_reply)
