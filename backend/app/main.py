from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .schemas import BOMRequest, BOMResponse, Driver, LLMAnalysis
from .llm import analyze_llm

app = FastAPI(
    title="EcoCost Advisor",
    description="Cost & CO2 analysis tool with LLM support",
    version="0.1.0",
)

# CORS middleware for frontend interaction
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/health")
def health_check():
    return {"status": "ok"}

@app.post("/api/analyze-bom", response_model=BOMResponse)
def analyze_bom(req: BOMRequest):
    try:
        components = []
        total_cost = 0.0
        total_co2 = 0.0

        for c in req.components:
            comp_cost = c.quantity * c.unit_cost
            comp_co2 = c.quantity * c.co2_factor
            total_cost += comp_cost
            total_co2 += comp_co2
            components.append({
                "name": c.name,
                "category": c.category,
                "quantity": c.quantity,
                "unit_cost": c.unit_cost,
                "co2_factor": c.co2_factor,
                "component_cost": comp_cost,
                "component_co2": comp_co2,
            })

        cost_sorted = sorted(components, key=lambda x: x["component_cost"], reverse=True)
        co2_sorted = sorted(components, key=lambda x: x["component_co2"], reverse=True)

        def drivers(sorted_list, total, key):
            out = []
            for comp in sorted_list[:3]:
                share = (comp[key] / total * 100) if total > 0 else 0
                out.append({"name": comp["name"], "share_percent": round(share, 1)})
            return out

        top_cost_drivers = drivers(cost_sorted, total_cost, "component_cost")
        top_co2_drivers = drivers(co2_sorted, total_co2, "component_co2")

        target_cost_gap = None
        if req.target_cost is not None:
            target_cost_gap = req.target_cost - total_cost

        llm_input = {
            "product_name": req.product_name,
            "total_cost": round(total_cost, 2),
            "total_co2": round(total_co2, 2),
            "target_cost": req.target_cost,
            "top_cost_drivers": top_cost_drivers,
            "top_co2_drivers": top_co2_drivers,
            "components": components,
        }

        llm_result = analyze_llm(llm_input)

        return BOMResponse(
            total_cost=round(total_cost, 2),
            total_co2=round(total_co2, 2),
            top_cost_drivers=[Driver(**d) for d in top_cost_drivers],
            top_co2_drivers=[Driver(**d) for d in top_co2_drivers],
            target_cost=req.target_cost,
            target_cost_gap=round(target_cost_gap, 2) if target_cost_gap is not None else None,
            llm_analysis=LLMAnalysis(**llm_result),
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
