from typing import Literal, Optional
from pydantic import BaseModel, Field


class ProductOut(BaseModel):
    id: str
    name: str
    category: str
    price: int
    specs: str
    image_url: str
    is_active: bool


class ProductUpdate(BaseModel):
    price: Optional[int] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class InquiryCreate(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=100)
    company: str = Field(..., min_length=1, max_length=120)
    email: str = Field(..., min_length=3, max_length=120)
    product_id: str
    quantity: int = Field(..., ge=1, le=100000)
    # 前端仍會送出試算金額，但後端會忽略並自行重新計算
    estimated_total: Optional[int] = None
    notes: str = Field(default="", max_length=1000)


InquiryStatus = Literal["待處理", "報價中", "已回覆", "已結案"]


class InquiryReplyUpdate(BaseModel):
    status: InquiryStatus
    admin_reply: str = Field(default="", max_length=1000)


class InquiryOut(BaseModel):
    id: int
    customer_name: str
    company: str
    email: str
    product_id: str
    product_name: str = ""
    quantity: int
    estimated_total: int
    notes: str
    status: str
    admin_reply: str
    created_at: str


class LoginRequest(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    username: str
    display_name: str
    role: str
    token: str = ""
