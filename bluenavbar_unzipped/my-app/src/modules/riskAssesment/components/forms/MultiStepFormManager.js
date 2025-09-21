import React, { useState, useEffect } from "react";
import { useHistory, useLocation } from "react-router-dom";
import RiskDetailsForm from "./RiskDetailsForm";
import TreatmentPlanForm from "./TreatmentPlanForm";
import ResidualRiskForm from "./ResidualRiskForm";
import riskService from "../../services/riskService";

const MultiStepFormManager = ({ onSubmit, focusArea = "risk" }) => {
  const history = useHistory();
  const location = useLocation();

  // Check if we're editing an existing risk
  const existingRiskId = location.state?.editRiskId;
  const isEditing = !!existingRiskId;

  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1 - Risk Details
    riskId: "",
    department: "",
    date: "",
    riskType: "",
    assetType: "",
    location: "",
    riskDescription: "",
    confidentiality: "",
    threat: "",
    vulnerability: "",
    integrity: "",
    availability: "",
    probability: "",
    existingControls: "",
    additionalNotes: "",

    // Step 2 - Treatment Plan
    controlReference: "",
    additionalControls: "",

    // Step 3 - Residual Risk & Task Assignment
    numberOfDays: "",
    deadlineDate: "",
  });

  const [existingRiskIds, setExistingRiskIds] = useState([]);

  // Load existing risk data if editing
  useEffect(() => {
    async function loadRisks() {
      const allRiskIds = await riskService.getAllRiskIds();
      setExistingRiskIds(allRiskIds);

      if (isEditing && existingRiskId) {
        const existingRisk = await riskService.getRiskById(existingRiskId);
        if (existingRisk) {
          setFormData(existingRisk);
        }
      } else if (!formData.riskId) {
        generateRiskId(allRiskIds);
      }
    }

    loadRisks();
  }, [isEditing, existingRiskId]);

  const generateRiskId = (excludeIds = []) => {
    const currentYear = new Date().getFullYear();
    let nextNumber = 1;
    let newRiskId = "";

    const riskIdsToCheck = excludeIds.length > 0 ? excludeIds : existingRiskIds;

    do {
      const paddedNumber = nextNumber.toString().padStart(3, "0");
      newRiskId = `RR-${currentYear}-${paddedNumber}`;
      nextNumber++;
    } while (riskIdsToCheck.includes(newRiskId));

    setFormData((prevData) => ({
      ...prevData,
      riskId: newRiskId,
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const isStep1Valid = () => {
    const duplicateCheck = isEditing
      ? existingRiskIds
          .filter((id) => id !== existingRiskId)
          .includes(formData.riskId)
      : existingRiskIds.includes(formData.riskId);

    return (
      formData.riskId &&
      formData.department &&
      formData.date &&
      formData.riskType &&
      formData.assetType &&
      formData.location &&
      formData.riskDescription &&
      formData.confidentiality &&
      formData.integrity &&
      formData.availability &&
      formData.probability &&
      !duplicateCheck
    );
  };

  const isStep2Valid = () => {
    return formData.controlReference && formData.additionalControls;
  };

  const isStep3Valid = () => {
    return formData.numberOfDays && parseInt(formData.numberOfDays) > 0;
  };

  const handleNext = () => {
    if (currentStep < 3) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      const savedRisk = await riskService.saveRisk(formData);

      console.log("Risk Assessment Saved:", savedRisk);

      if (isEditing) {
        alert("🎉 Risk Assessment Updated Successfully!");
      } else {
        alert("🎉 Risk Assessment Created Successfully!");
      }

      if (onSubmit) {
        onSubmit(savedRisk);
      }

      setTimeout(() => {
        history.push("/risk-assessment/saved");
      }, 1000);
    } catch (error) {
      console.error("Error saving risk:", error);
      alert("❌ Error saving risk assessment. Please try again.");
    }
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <RiskDetailsForm
            formData={formData}
            handleInputChange={handleInputChange}
            generateRiskId={() => generateRiskId()}
            existingRiskIds={existingRiskIds}
            isEditing={isEditing}
            originalRiskId={existingRiskId}
          />
        );
      case 2:
        return (
          <TreatmentPlanForm
            formData={formData}
            handleInputChange={handleInputChange}
          />
        );
      case 3:
        return (
          <ResidualRiskForm
            formData={formData}
            handleInputChange={handleInputChange}
          />
        );
      default:
        return null;
    }
  };

  const getStepLabel = (step) => {
    const labels = [
      "Risk Details",
      "Treatment Plan & Tasks",
      "Residual Risk & Tasks",
    ];
    if (step === 2 && focusArea === "task") {
      return "🎯 Treatment Plan & Tasks";
    }
    return labels[step - 1];
  };

  const getNextButtonDisabled = () => {
    switch (currentStep) {
      case 1:
        return !isStep1Valid();
      case 2:
        return !isStep2Valid();
      case 3:
        return !isStep3Valid();
      default:
        return false;
    }
  };

  const getPageTitle = () => {
    if (isEditing) {
      return `Edit Risk Assessment - ${formData.riskId}`;
    }
    if (focusArea === "task") {
      return "Create Treatment Plan & Tasks";
    }
    return "Add New Risk Assessment";
  };

  const getPageSubtitle = () => {
    if (isEditing) {
      return "Update the risk assessment details and save changes";
    }
    if (focusArea === "task") {
      return "Start with risk details, then define treatment plans and task assignments";
    }
    return "Complete all steps to create a comprehensive risk assessment";
  };

  return (
    <div
      style={{
        maxWidth: "1000px",
        margin: "0 auto",
        padding: "20px",
        minHeight: "70vh",
        position: "relative",
      }}
    >
      {/* Page Header */}
      <div
        style={{
          background: "white",
          borderRadius: "15px",
          padding: "25px",
          marginBottom: "20px",
          boxShadow: "0 5px 20px rgba(0, 0, 0, 0.08)",
          border: "1px solid #e9ecef",
          textAlign: "center",
          marginTop: "80px",
        }}
      >
        <h1
          style={{
            color: "#2c3e50",
            marginBottom: "10px",
            display: "flex",
            alignItems: "center",
            gap: "10px",
            justifyContent: "center",
          }}
        >
          <span>{isEditing ? "✏️" : focusArea === "task" ? "📋" : "🔍"}</span>
          {getPageTitle()}
        </h1>
        <p style={{ color: "#7f8c8d" }}>{getPageSubtitle()}</p>

        {isEditing && (
          <div
            style={{
              background: "rgba(52, 152, 219, 0.1)",
              border: "1px solid rgba(52, 152, 219, 0.3)",
              borderRadius: "8px",
              padding: "12px",
              margin: "15px auto",
              maxWidth: "500px",
              fontSize: "14px",
              color: "#2980b9",
            }}
          >
            💡 <strong>Editing Mode</strong> - Make changes to any step and they
            will be saved when you submit.
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div
        style={{
          background: "white",
          borderRadius: "15px",
          padding: "25px",
          marginBottom: "30px",
          boxShadow: "0 5px 20px rgba(0, 0, 0, 0.08)",
          border: "1px solid #e9ecef",
        }}
      >
        <div
          style={{
            textAlign: "center",
            marginBottom: "20px",
            color: "#2c3e50",
            fontSize: "18px",
            fontWeight: "600",
          }}
        >
          Step {currentStep} of 3
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "15px",
            marginBottom: "15px",
          }}
        >
          {[1, 2, 3].map((step) => (
            <React.Fragment key={step}>
              <div
                style={{
                  width: "50px",
                  height: "50px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: currentStep >= step ? "#3498db" : "#ecf0f1",
                  color: currentStep >= step ? "white" : "#7f8c8d",
                  fontWeight: "700",
                  fontSize: "18px",
                  transform: currentStep === step ? "scale(1.1)" : "scale(1)",
                  transition: "all 0.4s ease",
                  boxShadow:
                    currentStep >= step
                      ? "0 4px 15px rgba(52, 152, 219, 0.3)"
                      : "none",
                }}
              >
                {step}
              </div>
              {step < 3 && (
                <div
                  style={{
                    width: "60px",
                    height: "4px",
                    backgroundColor: currentStep > step ? "#3498db" : "#ecf0f1",
                    borderRadius: "2px",
                    transition: "all 0.4s ease",
                  }}
                />
              )}
            </React.Fragment>
          ))}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            maxWidth: "500px",
            margin: "15px auto 0",
          }}
        >
          {[1, 2, 3].map((step) => (
            <div
              key={step}
              style={{
                fontSize: "13px",
                fontWeight: focusArea === "task" && step === 2 ? "700" : "500",
                color:
                  focusArea === "task" && step === 2 ? "#e67e22" : "#7f8c8d",
                textAlign: "center",
                flex: "1",
              }}
            >
              {getStepLabel(step)}
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      <div style={{ marginBottom: "120px" }}>{renderCurrentStep()}</div>

      {/* Navigation */}
      <div
        style={{
          position: "fixed",
          bottom: "30px",
          right: "30px",
          display: "flex",
          gap: "15px",
          zIndex: 100,
          flexDirection: "row",
        }}
      >
        {currentStep !== 3 && (
          <button
            onClick={handleSubmit}
            style={{
              padding: "15px 30px",
              backgroundColor: !isStep1Valid()
                ? "#bdc3c7"
                : isEditing
                ? "#e67e22"
                : "#27ae60",
              background: !isStep1Valid()
                ? "#bdc3c7"
                : isEditing
                ? "linear-gradient(45deg, #e67e22, #f39c12)"
                : "linear-gradient(45deg, #27ae60, #2ecc71)",
              color: "white",
              border: "none",
              borderRadius: "50px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: !isStep1Valid() ? "not-allowed" : "pointer",
              minWidth: "140px",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
            }}
          >
            {isEditing ? "💾 Update" : "🚀 Submit"}
          </button>
        )}
        {currentStep > 1 && (
          <button
            onClick={handlePrevious}
            style={{
              padding: "15px 30px",
              backgroundColor: "white",
              color: "#7f8c8d",
              border: "2px solid #ecf0f1",
              borderRadius: "50px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: "pointer",
              minWidth: "140px",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
            }}
          >
            ← Previous
          </button>
        )}
        {currentStep < 3 ? (
          <button
            onClick={handleNext}
            disabled={getNextButtonDisabled()}
            style={{
              padding: "15px 30px",
              backgroundColor: getNextButtonDisabled() ? "#bdc3c7" : "#3498db",
              color: "white",
              border: "none",
              borderRadius: "50px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: getNextButtonDisabled() ? "not-allowed" : "pointer",
              minWidth: "140px",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
            }}
          >
            Next Step →
          </button>
        ) : (
          <button
            onClick={handleSubmit}
            style={{
              padding: "15px 30px",
              backgroundColor: !isStep3Valid()
                ? "#bdc3c7"
                : isEditing
                ? "#e67e22"
                : "#27ae60",
              background: !isStep3Valid()
                ? "#bdc3c7"
                : isEditing
                ? "linear-gradient(45deg, #e67e22, #f39c12)"
                : "linear-gradient(45deg, #27ae60, #2ecc71)",
              color: "white",
              border: "none",
              borderRadius: "50px",
              fontSize: "16px",
              fontWeight: "600",
              cursor: !isStep3Valid() ? "not-allowed" : "pointer",
              minWidth: "140px",
              transition: "all 0.3s ease",
              boxShadow: "0 4px 15px rgba(0, 0, 0, 0.1)",
            }}
          >
            {isEditing ? "💾 Update" : "🚀 Submit"}
          </button>
        )}
      </div>
    </div>
  );
};

export default MultiStepFormManager;
