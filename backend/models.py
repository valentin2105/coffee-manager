from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator


TransactionType = Literal[
    "CREDIT_ADD",
    "CREDIT_DEDUCT",
    "STOCK_ADD",
    "STOCK_DEDUCT",
    "ADJUSTMENT",
]


class ErrorResponse(BaseModel):
    error_code: str
    message: str
    details: Optional[dict] = None


class AgentCreate(BaseModel):
    name: str = Field(min_length=1)
    email: Optional[str] = None

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        value = v.strip()
        if not value:
            raise ValueError("Name must not be empty")
        return value


class AgentUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    is_active: Optional[bool] = None

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return v
        value = v.strip()
        if not value:
            raise ValueError("Name must not be empty")
        return value


class AgentOut(BaseModel):
    id: int
    name: str
    email: Optional[str]
    is_active: bool
    created_at: datetime
    credits_balance: int


class StockAction(BaseModel):
    amount: int = Field(gt=0)
    note: Optional[str] = None


class StockAdjust(BaseModel):
    amount_delta: int
    note: Optional[str] = None


class CreditAdd(BaseModel):
    agent_id: int
    amount: int = Field(gt=0)
    note: Optional[str] = None


class CreditAdjust(BaseModel):
    agent_id: int
    amount_delta: int
    note: Optional[str] = None


class ConsumeRequest(BaseModel):
    agent_id: int
    count: int = Field(default=1, gt=0)
    note: Optional[str] = None


class TransactionOut(BaseModel):
    id: int
    type: TransactionType
    agent_id: Optional[int]
    agent_name: Optional[str]
    credits_delta: Optional[int]
    stock_delta: Optional[int]
    note: Optional[str]
    created_at: datetime


class StockOut(BaseModel):
    stock_unit: Literal["grams", "units"]
    available: int
    updated_at: datetime


class SettingItem(BaseModel):
    key: str
    value: str


class SettingsUpdate(BaseModel):
    credits_per_coffee: int = Field(gt=0)
    stock_unit: Literal["grams", "units"]
    grams_per_coffee: int = Field(gt=0)
    low_stock_threshold: int = Field(ge=0)


class StatsOut(BaseModel):
    top_consumers_30d: list[dict]
    credits_added_30d: int
    credits_consumed_30d: int
    stock_added_30d: int
    stock_consumed_30d: int
    consumption_weekly_12w: list[dict]
    consumption_monthly_12m: list[dict]
