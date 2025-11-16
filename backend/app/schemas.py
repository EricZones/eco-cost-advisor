from pydantic import BaseModel
from typing import List, Optional

class Component(BaseModel):
    name: str
    category: Optional[str] = None
    quantity: float
    unit_cost: float
    co2_factor: float

class BOMRequest(BaseModel):
    product_name: str
    target_cost: Optional[float] = None
    components: List[Component]

class Driver(BaseModel):
    name: str
    share_percent: float

class LLMAnalysis(BaseModel):
    management_summary: str
    cost_drivers_analysis: str
    co2_drivers_analysis: str
    optimization_suggestions: List[str]

class BOMResponse(BaseModel):
    total_cost: float
    total_co2: float
    top_cost_drivers: List[Driver]
    top_co2_drivers: List[Driver]
    target_cost: Optional[float] = None
    target_cost_gap: Optional[float] = None
    llm_analysis: LLMAnalysis