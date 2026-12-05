from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query
from app.models import InquiryCreate, InquiryOut, InquiryReplyUpdate
from app.security import require_admin
from app.services import inquiry_service

router = APIRouter(prefix="/api/inquiries", tags=["inquiries"])


@router.get("", response_model=List[InquiryOut], dependencies=[Depends(require_admin)])
def get_inquiries():
    return inquiry_service.list_inquiries()


@router.get("/track/{inquiry_id}", response_model=InquiryOut)
def track_inquiry(inquiry_id: int, email: str = Query(..., min_length=3)):
    """客戶用「單號 + 填單 Email」查詢自己的詢價單，不會看到別人的資料。"""
    row = inquiry_service.track_inquiry(inquiry_id, email)
    if not row:
        raise HTTPException(status_code=404, detail="找不到該筆詢價單")
    return row


@router.post("", response_model=InquiryOut, status_code=201)
def post_inquiry(payload: InquiryCreate):
    try:
        return inquiry_service.create_inquiry(payload.model_dump())
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.patch("/{inquiry_id}", response_model=InquiryOut, dependencies=[Depends(require_admin)])
def patch_inquiry(inquiry_id: int, payload: InquiryReplyUpdate):
    updated = inquiry_service.reply_inquiry(
        inquiry_id=inquiry_id,
        status=payload.status,
        admin_reply=payload.admin_reply,
    )
    if not updated:
        raise HTTPException(status_code=404, detail="找不到該筆詢價單")
    return updated
