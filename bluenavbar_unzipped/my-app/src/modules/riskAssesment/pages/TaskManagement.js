import React, { useState, useEffect } from "react";
import InputField from "../components/inputs/InputField";
import SelectField from "../components/inputs/SelectField";
import TextAreaField from "../components/inputs/TextAreaField";
import taskService from "../services/taskService";
import riskService from "../services/riskService";

const TaskManagement = ({
  riskId: parentRiskId,
  employees = ["Alice", "Bob", "Charlie"],
}) => {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const loadTasks = async () => {
      try {
        const fetchedTasks = await taskService.getAllTasks();
        const filteredTasks = parentRiskId
          ? fetchedTasks.filter((t) => t.riskId === parentRiskId)
          : fetchedTasks;
        setTasks(Array.isArray(filteredTasks) ? filteredTasks : []);
      } catch (err) {
        console.error("Failed to load tasks:", err);
        setTasks([]);
      }
    };
    loadTasks();
  }, [parentRiskId]);

  const [risks, setRisks] = useState([]);
  const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

  // Fetch risks once on mount
  useEffect(() => {
    async function loadRisks() {
      try {
        const data = await riskService.getAllRisks();
        setRisks(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load risks:", err);
        setRisks([]);
      }
    }
    loadRisks();
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return "";
    const [year, month, day] = dateString.split("-");
    return `${day}-${month}-${year}`;
  };

  const [formData, setFormData] = useState({
    riskId: parentRiskId || "",
    employee: "",
    description: "",
    startDate: today,
    endDate: "",
  });

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const addTask = async () => {
    if (
      !formData.riskId ||
      !formData.employee ||
      !formData.startDate ||
      !formData.endDate
    ) {
      alert("Please fill all required fields!");
      return;
    }

    const relatedRisk = risks.find((r) => r.riskId === formData.riskId);

    if (
      relatedRisk &&
      (formData.startDate < relatedRisk.startDate ||
        formData.endDate > relatedRisk.endDate)
    ) {
      alert(
        `Task dates must be within the risk period (${relatedRisk.startDate} → ${relatedRisk.endDate})`
      );
      return;
    }

    // Generate simpler Task ID per risk
    const existingTasksForRisk = tasks.filter(
      (t) => t.riskId === formData.riskId
    );
    const newTaskId = `T-${existingTasksForRisk.length + 1}`; // e.g., T-1, T-2 per risk

    const newTask = {
      ...formData,
      riskId: parentRiskId || formData.riskId,
      taskId: newTaskId,
      status: "Pending",
    };

    try {
      await taskService.saveTask(newTask);
      const updatedTasks = await taskService.getAllTasks();
      const filteredTasks = parentRiskId
        ? updatedTasks.filter((t) => t.riskId === parentRiskId)
        : updatedTasks;
      setTasks(filteredTasks);
    } catch (err) {
      console.error("Failed to add task", err);
    }

    setFormData({
      riskId: parentRiskId || "",
      employee: "",
      description: "",
      startDate: today,
      endDate: "",
    });
  };

  // Dropdown options
  const riskOptions = (Array.isArray(risks) ? risks : []).map((r) => ({
    value: r.riskId,
    label: `${r.riskId} - ${r.riskDescription.slice(0, 30)}...`,
  }));

  const employeeOptions = employees.map((emp) => ({
    value: emp,
    label: emp,
  }));

  const markTaskComplete = async (taskId) => {
    try {
      const taskToUpdate = tasks.find((t) => t.taskId === taskId);
      if (!taskToUpdate) return;

      const updatedTask = { ...taskToUpdate, status: "Completed" };

      // Correct call with two arguments
      await taskService.updateTask(taskId, updatedTask);

      // Update local state immediately
      setTasks((prevTasks) =>
        prevTasks.map((t) => (t.taskId === taskId ? updatedTask : t))
      );
    } catch (err) {
      console.error("Failed to update task", err);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      const updatedTasks = tasks.filter((task) => task.taskId !== taskId);
      await taskService.deleteTask(taskId);

      const reloadedTasks = await taskService.getAllTasks();
      const filteredTasks = parentRiskId
        ? reloadedTasks.filter((t) => t.riskId === parentRiskId)
        : reloadedTasks;
      setTasks(filteredTasks);

      // ✅ persist
    } catch (err) {
      console.error("Failed to delete task", err);
    }
  };
  
  const buttonStyle = {
    minWidth: "50px",
    padding: "4px 8px",
    borderRadius: "5px",
    border: "none",
    fontSize: "13px",
    color: "#fff",
    cursor: "pointer",
  };

  return (
    <div style={{ padding: "30px", maxWidth: "1000px", margin: "auto" }}>
      <h2 style={{ marginBottom: "20px", textAlign: "center" }}>
        📌 Treatment Plan
      </h2>

      {/* Form */}
      <div style={{ display: "grid", gap: "20px", marginBottom: "30px" }}>
        <SelectField
          label="Related Risk"
          name="riskId"
          value={formData.riskId}
          onChange={handleInputChange}
          options={riskOptions}
          placeholder="Select related risk"
        />

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr", // 2 columns
            gap: "20px",
            marginBottom: "20px",
          }}
        >
          <SelectField
            label="Assign To"
            name="employee"
            value={formData.employee}
            onChange={handleInputChange}
            options={employeeOptions}
            placeholder="Select employee"
          />

          <TextAreaField
            label="Task Description"
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Describe the mitigation task..."
            rows={1}
          />
        </div>

        {/* Start Date & End Date side by side */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr", // 2 columns
            gap: "20px",
            marginBottom: "20px",
          }}
        >
          <InputField
            label="Start Date"
            type="date"
            name="startDate"
            value={formData.startDate}
            onChange={handleInputChange}
          />

          <InputField
            label="End Date"
            type="date"
            name="endDate"
            value={formData.endDate}
            onChange={handleInputChange}
          />
        </div>

        <button
          onClick={addTask}
          style={{
            background: "#3498db",
            color: "#fff",
            border: "none",
            padding: "12px",
            borderRadius: "8px",
            cursor: "pointer",
          }}
        >
          ➕ Add Task
        </button>
      </div>

      {/* Task List */}
      <div>
        <h3>📋 Assigned Tasks</h3>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            marginTop: "15px",
          }}
        >
          <thead>
            <tr style={{ background: "#f4f6f8" }}>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Task ID
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Risk
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Employee
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Start Date
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                End Date
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Description
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Status
              </th>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => {
              const relatedRisk = risks.find((r) => r.riskId === task.riskId);
              return (
                <tr key={task.taskId}>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {task.taskId}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {relatedRisk
                      ? `${
                          relatedRisk.riskId
                        } - ${relatedRisk.riskDescription.slice(0, 30)}...`
                      : task.riskId}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {task.employee}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {formatDate(task.startDate)}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {formatDate(task.endDate)}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {task.description}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    {task.status}
                  </td>
                  <td style={{ padding: "8px", border: "1px solid #ddd" }}>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        onClick={() => markTaskComplete(task.taskId)}
                        disabled={task.status === "Completed"}
                        style={{
                          ...buttonStyle,
                          background:
                            task.status === "Completed" ? "#95a5a6" : "#2ecc71",
                          cursor:
                            task.status === "Completed"
                              ? "not-allowed"
                              : "pointer",
                        }}
                      >
                        ✅
                      </button>

                      <button
                        onClick={() => deleteTask(task.taskId)}
                        style={{
                          ...buttonStyle,
                          background: "#e74c3c",
                        }}
                      >
                        ❌
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default TaskManagement;
