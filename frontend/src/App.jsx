import { useState } from "react";

const API_URL = "http://localhost:8000/api/analyze-bom";

const emptyComponent = {
  name: "",
  category: "",
  quantity: 1,
  unit_cost: 0,
  co2_factor: 0,
};

function App() {
  const [productName, setProductName] = useState("");
  const [targetCost, setTargetCost] = useState("");
  const [components, setComponents] = useState([
    { ...emptyComponent },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const handleComponentChange = (index, field, value) => {
    setComponents((prev) => {
      const updated = [...prev];
      const comp = { ...updated[index] };

      if (["quantity", "unit_cost", "co2_factor"].includes(field)) {
        comp[field] = value === "" ? "" : Number(value);
      } else {
        comp[field] = value;
      }

      updated[index] = comp;
      return updated;
    });
  };

  const addComponent = () => {
    setComponents((prev) => [...prev, { ...emptyComponent }]);
  };

  const removeComponent = (index) => {
    setComponents((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAnalyze = async () => {
    setError("");
    setResult(null);

    const filteredComponents = components.filter(
      (c) => c.name.trim() && Number(c.quantity) > 0
    );

    if (!productName.trim()) {
      setError("Please enter a product name.");
      return;
    }

    if (filteredComponents.length === 0) {
      setError("Please add at least one component with a name and quantity > 0.");
      return;
    }

    const payload = {
      product_name: productName,
      components: filteredComponents.map((c) => ({
        name: c.name,
        category: c.category || null,
        quantity: Number(c.quantity) || 0,
        unit_cost: Number(c.unit_cost) || 0,
        co2_factor: Number(c.co2_factor) || 0,
      })),
    };

    if (targetCost !== "") {
      payload.target_cost = Number(targetCost) || 0;
    }

    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        throw new Error(errorBody.detail || `Request failed with status ${res.status}`);
      }

      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || "Unknown error");
    } finally {
      setLoading(false);
    }
  };

  const formatNumber = (n) => {
    if (n === null || n === undefined || n === "") return "-";
    return Number(n).toFixed(2);
  };

  return (
    <div className="app-root">
      <div className="app-container">
        <header className="app-header">
          <div>
            <h1>EcoCost Advisor</h1>
            <p className="subtitle">
              Simple Cost & CO₂ analysis of products BOMs with an LLM-based analysis
            </p>
          </div>
          <div className="badge">In Work</div>
        </header>

        <main className="app-main">

          <section className="card card-input">
            <h2>Bill of Materials</h2>
            <p className="card-description">
              Define your product and its components
            </p>

            <div className="field-grid">
              <div className="field">
                <label>Product name</label>
                <input
                  type="text"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Notebook"
                />
              </div>
              <div className="field">
                <label>Target cost (€) (optional)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={targetCost}
                  onChange={(e) => setTargetCost(e.target.value)}
                  placeholder="e.g. 1000"
                />
              </div>
            </div>

            <div className="components-header">
              <h3>Components</h3>
              <button type="button" className="secondary-btn" onClick={addComponent}>
                + Add component
              </button>
            </div>

            <div className="components-table-wrapper">
              <table className="components-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Category (optional)</th>
                    <th>Quantity</th>
                    <th>Unit cost (€)</th>
                    <th>CO₂ factor (kg / unit)</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {components.map((comp, index) => (
                    <tr key={index}>
                      <td>
                        <input
                          type="text"
                          value={comp.name}
                          onChange={(e) =>
                            handleComponentChange(index, "name", e.target.value)
                          }
                          placeholder="e.g. Aluminium"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={comp.category}
                          onChange={(e) =>
                            handleComponentChange(index, "category", e.target.value)
                          }
                          placeholder="e.g. Material"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={comp.quantity}
                          onChange={(e) =>
                            handleComponentChange(index, "quantity", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={comp.unit_cost}
                          onChange={(e) =>
                            handleComponentChange(index, "unit_cost", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={comp.co2_factor}
                          onChange={(e) =>
                            handleComponentChange(index, "co2_factor", e.target.value)
                          }
                        />
                      </td>
                      <td>
                        {components.length > 1 && (
                          <button
                            type="button"
                            className="icon-btn"
                            onClick={() => removeComponent(index)}
                            title="Remove component"
                          >
                            ✕
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {error && <div className="alert alert-error">{error}</div>}

            <div className="actions">
              <button
                type="button"
                className="primary-btn"
                onClick={handleAnalyze}
                disabled={loading}
              >
                {loading ? "Analyzing..." : "Analyze"}
              </button>
              <p className="hint">
                  Using <code>LangChain</code> with <code>Llama 3.1</code>
              </p>
            </div>
          </section>

          <section className="card card-output">
            <h2>Cost & CO₂ Analysis</h2>

            {!result && !loading && (
              <p className="placeholder">
                Run an analysis to see cost & CO₂ metrics and the LLM report
              </p>
            )}

            {loading && (
              <div className="loader">
                <div className="spinner" />
                <span>Running analysis…</span>
              </div>
            )}

            {result && (
              <div className="results">
                <div className="metrics-grid">
                  <div className="metric-card">
                    <span className="metric-label">Total cost</span>
                    <span className="metric-value">
                      {formatNumber(result.total_cost)} €
                    </span>
                  </div>
                  <div className="metric-card">
                    <span className="metric-label">Total CO₂</span>
                    <span className="metric-value">
                      {formatNumber(result.total_co2)} kg
                    </span>
                  </div>
                  {result.target_cost !== null && (
                    <div className="metric-card">
                      <span className="metric-label">Target cost</span>
                      <span className="metric-value">
                        € {formatNumber(result.target_cost)}
                      </span>
                      <span
                        className={
                          (result.target_cost_gap ?? 0) >= 0
                            ? "metric-chip positive"
                            : "metric-chip negative"
                        }
                      >
                        Gap: {formatNumber(result.target_cost_gap)} €
                      </span>
                    </div>
                  )}
                </div>

                <div className="drivers-grid">
                  <div className="drivers-card">
                    <h3>Top cost drivers</h3>
                    {result.top_cost_drivers?.length ? (
                      <ul>
                        {result.top_cost_drivers.map((d, i) => (
                          <li key={i}>
                            <strong>{d.name}</strong>
                            <span>{formatNumber(d.share_percent)}%</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="placeholder-small">No cost drivers available</p>
                    )}
                  </div>
                  <div className="drivers-card">
                    <h3>Top CO₂ drivers</h3>
                    {result.top_co2_drivers?.length ? (
                      <ul>
                        {result.top_co2_drivers.map((d, i) => (
                          <li key={i}>
                            <strong>{d.name}</strong>
                            <span>{formatNumber(d.share_percent)}%</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="placeholder-small">No CO₂ drivers available</p>
                    )}
                  </div>
                </div>

                {result.llm_analysis && (
                  <div className="llm-section">
                    <h3>LLM Report</h3>

                    <div className="llm-block">
                      <h4>Management summary</h4>
                      <p>{result.llm_analysis.management_summary}</p>
                    </div>

                    <div className="llm-block">
                      <h4>Cost drivers</h4>
                      <p>{String(result.llm_analysis.cost_drivers_analysis)}</p>
                    </div>

                    <div className="llm-block">
                      <h4>CO₂ drivers</h4>
                      <p>{String(result.llm_analysis.co2_drivers_analysis)}</p>
                    </div>

                    <div className="llm-block">
                      <h4>Optimization suggestions</h4>
                      {result.llm_analysis.optimization_suggestions?.length ? (
                        <ul>
                          {result.llm_analysis.optimization_suggestions.map((s, i) => (
                            <li key={i}>{s}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="placeholder-small">
                          No suggestions can be provided
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </main>

        <footer className="app-footer">
          <span>
            Built with React, Vite, and FastAPI · Eric B.
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
