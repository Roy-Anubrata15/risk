import React, { useState, useEffect } from "react";
import { useHistory } from "react-router-dom";
import riskService from "../services/riskService";
import documentationService from "../../documentation/services/documentationService";
import { DOCUMENT_MAPPING } from "../../documentation/constants";
import { CONTROL_MAPPING } from "../constants";

const SavedRisksPage = () => {
  const history = useHistory();
  const [savedRisks, setSavedRisks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSavedRisks();
  }, []);

  const loadSavedRisks = async () => {
    try {
      setLoading(true);
      const risks = await riskService.getAllRisks(); // ✅ wait for Promise
      setSavedRisks(Array.isArray(risks) ? risks : []); // ✅ always set array
    } catch (error) {
      console.error("Error loading risks:", error);
      setSavedRisks([]);
    } finally {
      setLoading(false);
    }
  };

  const handleEditRisk = (riskId) => {
    history.push("/risk-assessment/add", { editRiskId: riskId });
  };

  const handleDeleteRisk = async (riskId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this risk?"
    );
    if (!confirmed) return;

    const success = await riskService.deleteRisk(riskId);
    if (success) {
      setSavedRisks((prev) => prev.filter((r) => r.riskId !== riskId));
    }
  };

  const getRiskLevelColor = (riskLevel) => {
    switch (riskLevel) {
      case "Low":
        return { bgColor: "#d5f4e6", color: "#155724" };
      case "Medium":
        return { bgColor: "#fef9e7", color: "#856404" };
      case "High":
        return { bgColor: "#fdf2e9", color: "#721c24" };
      case "Critical":
        return { bgColor: "#fadbd8", color: "#721c24" };
      default:
        return { bgColor: "#e9ecef", color: "#495057" };
    }
  };

  const calculateRiskLevel = (risk) => {
    const impact = Math.max(
      parseInt(risk.confidentiality) || 0,
      parseInt(risk.integrity) || 0,
      parseInt(risk.availability) || 0
    );
    const probability = parseInt(risk.probability) || 0;
    const riskScore = impact * probability;

    if (riskScore <= 5) return "Low";
    if (riskScore <= 15) return "Medium";
    if (riskScore <= 20) return "High";
    return "Critical";
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch (error) {
      return "Invalid Date";
    }
  };

  // ✅ Safer comparator (handles numbers + letters like "A.5.1")
  const compareControls = (a, b) => {
    const aParts = a.split(".").map((p) => (isNaN(p) ? p : Number(p)));
    const bParts = b.split(".").map((p) => (isNaN(p) ? p : Number(p)));

    for (let i = 0; i < Math.max(aParts.length, bParts.length); i++) {
      const aVal = aParts[i] ?? 0;
      const bVal = bParts[i] ?? 0;

      if (typeof aVal === "number" && typeof bVal === "number") {
        if (aVal !== bVal) return aVal - bVal;
      } else {
        const result = String(aVal).localeCompare(String(bVal));
        if (result !== 0) return result;
      }
    }
    return 0;
  };

  const getTaskAssignmentText = (risk) => {
    if (!risk.date) return null;

    const startDate = new Date(risk.date);
    const today = new Date();

    // Calculate difference in days
    const diffTime = today - startDate; // milliseconds
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      // Future start date
      return `📅 Task starts in ${Math.abs(diffDays)} day${
        Math.abs(diffDays) !== 1 ? "s" : ""
      }`;
    }

    if (risk.numberOfDays) {
      const deadlineDate = new Date(startDate);
      deadlineDate.setDate(deadlineDate.getDate() + Number(risk.numberOfDays));
      const remaining = Math.floor(
        (deadlineDate - today) / (1000 * 60 * 60 * 24)
      );

      if (remaining >= 0) {
        return `📅 ${remaining} day${
          remaining !== 1 ? "s" : ""
        } left until deadline`;
      } else {
        return `📅 Deadline missed by ${Math.abs(remaining)} day${
          Math.abs(remaining) !== 1 ? "s" : ""
        }`;
      }
    }

    // No numberOfDays → just show days since start
    return `📅 Started ${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
  };

  const pageStyle = {
    marginTop: "80px",
    padding: "20px",
    maxWidth: "1200px",
    margin: "80px auto 0",
  };

  const headerStyle = {
    background: "white",
    borderRadius: "15px",
    padding: "30px",
    marginBottom: "30px",
    boxShadow: "0 5px 20px rgba(0, 0, 0, 0.08)",
    border: "1px solid #e9ecef",
    textAlign: "center",
  };

  const riskGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))",
    gap: "20px",
  };

  const riskCardStyle = {
    background: "white",
    borderRadius: "12px",
    boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
    padding: "25px",
    border: "1px solid #e9ecef",
    transition: "all 0.3s ease",
    cursor: "pointer",
  };

  if (loading) {
    return (
      <div style={{ ...pageStyle, textAlign: "center", paddingTop: "100px" }}>
        <div style={{ fontSize: "48px", marginBottom: "20px" }}>⏳</div>
        <h2>Loading Saved Risk Assessments...</h2>
      </div>
    );
  }

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <h1 style={{ color: "#2c3e50", marginBottom: "10px" }}>
          📁 Saved Risk Assessments
        </h1>
        <p style={{ color: "#7f8c8d", fontSize: "16px" }}>
          View, edit, and manage your completed risk assessments
        </p>
      </div>

      {/* Risk Cards */}
      {savedRisks.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            background: "white",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0, 0, 0, 0.08)",
          }}
        >
          <div style={{ fontSize: "64px", marginBottom: "20px" }}>📋</div>
          <h2 style={{ color: "#2c3e50", marginBottom: "15px" }}>
            No Saved Risk Assessments
          </h2>
          <p style={{ color: "#7f8c8d", marginBottom: "25px" }}>
            Create your first risk assessment to see it appear here.
          </p>
          <button
            onClick={() => history.push("/risk-assessment/add")}
            style={{
              background: "linear-gradient(45deg, #3498db, #2980b9)",
              color: "white",
              border: "none",
              padding: "15px 30px",
              borderRadius: "50px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer",
              transition: "all 0.3s ease",
            }}
          >
            🚀 Create First Risk Assessment
          </button>
        </div>
      ) : (
        <div style={riskGridStyle}>
          {savedRisks.map((risk) => {
            const riskLevel = calculateRiskLevel(risk);
            const riskColors = getRiskLevelColor(riskLevel);

            return (
              <div
                key={risk.riskId}
                style={riskCardStyle}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "translateY(-2px)";
                  e.currentTarget.style.boxShadow =
                    "0 8px 25px rgba(0, 0, 0, 0.15)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "translateY(0)";
                  e.currentTarget.style.boxShadow =
                    "0 4px 15px rgba(0, 0, 0, 0.08)";
                }}
              >
                {/* Card Header */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "15px",
                  }}
                >
                  <h3 style={{ margin: 0, color: "#2c3e50", fontSize: "18px" }}>
                    {risk.riskId}
                  </h3>
                  <span
                    style={{
                      ...riskColors,
                      padding: "4px 12px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: "600",
                      textTransform: "uppercase",
                    }}
                  >
                    {riskLevel}
                  </span>
                </div>

                {/* Card Content */}
                <div style={{ marginBottom: "15px" }}>
                  <p
                    style={{
                      margin: "5px 0",
                      fontSize: "14px",
                      color: "#5d6d7e",
                    }}
                  >
                    <strong>Department:</strong> {risk.department}
                  </p>
                  <p
                    style={{
                      margin: "5px 0",
                      fontSize: "14px",
                      color: "#5d6d7e",
                    }}
                  >
                    <strong>Type:</strong> {risk.riskType}
                  </p>
                  <p
                    style={{
                      margin: "5px 0",
                      fontSize: "14px",
                      color: "#5d6d7e",
                    }}
                  >
                    <strong>Asset Type:</strong> {risk.assetType}
                  </p>
                  <p
                    style={{
                      margin: "5px 0",
                      fontSize: "14px",
                      color: "#5d6d7e",
                    }}
                  >
                    <strong>Asset:</strong> {risk.location}
                  </p>
                  <p
                    style={{
                      margin: "5px 0",
                      fontSize: "14px",
                      color: "#5d6d7e",
                    }}
                  >
                    <strong>Date:</strong> {formatDate(risk.date)}
                  </p>
                </div>

                {/* Risk Description */}
                <p
                  style={{
                    color: "#7f8c8d",
                    fontSize: "13px",
                    lineHeight: "1.4",
                    marginBottom: "15px",
                    height: "40px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                  }}
                >
                  {risk.riskDescription}
                </p>

                {/* Treatment Plan Info */}
                {risk.controlReference && (
                  <div
                    style={{
                      background: "rgba(230, 126, 34, 0.1)",
                      padding: "10px",
                      borderRadius: "6px",
                      marginBottom: "10px",
                    }}
                  >
                    <p
                      style={{ margin: 0, fontSize: "12px", color: "#d35400" }}
                    >
                      🛡️ Control: {risk.controlReference.substring(0, 50)}...
                    </p>
                  </div>
                )}

                {/* Task Info */}
                {risk.date && (
                  <div
                    style={{
                      background: "rgba(155, 89, 182, 0.1)",
                      padding: "10px",
                      borderRadius: "6px",
                      marginBottom: "15px",
                    }}
                  >
                    <p
                      style={{ margin: 0, fontSize: "12px", color: "#8e44ad" }}
                    >
                      {getTaskAssignmentText(risk)}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div
                  style={{
                    display: "flex",
                    gap: "10px",
                    justifyContent: "space-between",
                  }}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEditRisk(risk.riskId);
                    }}
                    style={{
                      flex: 1,
                      background: "linear-gradient(45deg, #3498db, #2980b9)",
                      color: "white",
                      border: "none",
                      padding: "8px 16px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.transform = "translateY(-1px)";
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.transform = "translateY(0)";
                    }}
                  >
                    ✏️ Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteRisk(risk.riskId);
                    }}
                    style={{
                      background: "transparent",
                      color: "#e74c3c",
                      border: "1px solid #e74c3c",
                      padding: "8px 16px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: "600",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                    }}
                    onMouseEnter={(e) => {
                      e.target.style.background = "#e74c3c";
                      e.target.style.color = "white";
                    }}
                    onMouseLeave={(e) => {
                      e.target.style.background = "transparent";
                      e.target.style.color = "#e74c3c";
                    }}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Button (Floating) */}
      <div
        style={{
          position: "fixed",
          bottom: "30px",
          left: "30px",
          zIndex: 100,
        }}
      >
        <button
          onClick={() => history.push("/risk-assessment/add")}
          style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: "linear-gradient(45deg, #27ae60, #2ecc71)",
            color: "white",
            border: "none",
            fontSize: "24px",
            cursor: "pointer",
            boxShadow: "0 4px 15px rgba(39, 174, 96, 0.3)",
            transition: "all 0.3s ease",
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = "scale(1.1)";
            e.target.style.boxShadow = "0 6px 20px rgba(39, 174, 96, 0.4)";
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = "scale(1)";
            e.target.style.boxShadow = "0 4px 15px rgba(39, 174, 96, 0.3)";
          }}
          title="Add New Risk Assessment"
        >
          +
        </button>
      </div>

      {/* Generate SoA Button (Floating) */}
      <div
        style={{
          position: "fixed",
          bottom: "30px",
          right: "30px",
          zIndex: 100,
        }}
      >
        <button
          onClick={async () => {
            if (savedRisks.length === 0) {
              alert("No risks available to generate SoA ❌");
              return;
            }

            try {
              for (const risk of savedRisks) {
                if (risk.controlReference) {
                  // Normalize controlReference to an array
                  let controlRefs = [];
                  if (Array.isArray(risk.controlReference)) {
                    controlRefs = risk.controlReference;
                  } else if (typeof risk.controlReference === "string") {
                    controlRefs = risk.controlReference
                      .split(",")
                      .map((ref) => ref.trim())
                      .filter((ref) => ref.length > 0);
                  }

                  // ✅ This is where you should fetch existing controls
                  // and skip ones that already exist
                  const existingControls =
                    await documentationService.getControls();
                  const existingCategories = new Set(
                    existingControls.map((c) => c.category)
                  );

                  // Deduplicate + Sort
                  controlRefs = [...new Set(controlRefs)].sort(compareControls);

                  for (const ref of controlRefs) {
                    // Skip if already exists
                    if (existingCategories.has(ref)) {
                      console.log(`⚠️ Control ${ref} already exists, skipping`);
                      continue;
                    }

                    const description =
                      CONTROL_MAPPING[ref] || "No description available";

                    const addedControl = await documentationService.addControl({
                      category: ref,
                      description,
                    });

                    const docRefs = DOCUMENT_MAPPING[ref] || ["N/A"];
                    await documentationService.addSoAEntry({
                      controlId: addedControl.id,
                      category: addedControl.category,
                      description: addedControl.description,
                      status: "Planned",
                      documentRef: docRefs,
                      createdAt: new Date().toISOString(),
                    });

                    console.log(
                      `✅ Added Control: ${ref} for Risk ${risk.riskId}`
                    );
                  }
                }
              }

              alert("Controls added to Control Library & SoA generated ✅");
              history.push("/documentation");
            } catch (error) {
              console.error("Error generating SoA:", error);
              alert("⚠️ Failed to generate SoA. Check console.");
            }
          }}
          style={{
            padding: "12px 25px",
            borderRadius: "50px",
            background: "linear-gradient(45deg, #8e44ad, #9b59b6)",
            color: "white",
            border: "none",
            fontSize: "16px",
            fontWeight: "600",
            cursor: "pointer",
            boxShadow: "0 4px 15px rgba(155, 89, 182, 0.3)",
            transition: "all 0.3s ease",
          }}
          title="Generate Statement of Applicability"
        >
          📄 Generate SoA
        </button>
      </div>
    </div>
  );
};

export default SavedRisksPage;
