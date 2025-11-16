import json
import os
from dotenv import load_dotenv
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate

# Load environment variables
load_dotenv()

# Initialize Groq LLM
model = ChatGroq(
    model="llama-3.1-8b-instant",
    api_key=os.environ["GROQ_API_KEY"],
)

prompt = ChatPromptTemplate.from_template("""
You are a Cost & Value Engineer in an industrial company.

Input data:
- Product name: {product_name}
- Total cost: {total_cost} EUR
- Total CO2: {total_co2} kg
- Target cost: {target_cost}
- Top cost drivers: {top_cost_drivers}
- Top CO2 drivers: {top_co2_drivers}
- Components (raw data): {components}

Create a structured analysis in the following JSON format:

{{
  "management_summary": "Short, plain text summary (string).",
  "cost_drivers_analysis": "Plain text explanation of the main cost drivers (string). Do not put nested JSON here.",
  "co2_drivers_analysis": "Plain text explanation of the main CO2 drivers (string). Do not put nested JSON here.",
  "optimization_suggestions": [
    "Suggestion 1 as plain text.",
    "Suggestion 2 as plain text."
  ]
}}

IMPORTANT:
- Every field must exactly match the type above
- Do not nest objects inside 'cost_drivers_analysis' or 'co2_drivers_analysis'
- 'optimization_suggestions' must be an array of strings
- Answer only with valid JSON
""")

def analyze_llm(payload: dict) -> dict:
    chain = prompt | model
    response = chain.invoke(payload)
    return json.loads(response.content)
