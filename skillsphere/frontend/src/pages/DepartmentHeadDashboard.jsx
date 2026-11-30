import React, { useEffect, useState } from "react";
import DashboardLayout from "../components/DashboardLayout.jsx";
import { useNavigate, useParams } from "react-router-dom";
import Icon from "../components/Icons.jsx";
import Alert from "../components/Alert.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { getDepartments } from "../services/platformService.js";
import { getDepartmentHeadOverview } from "../services/departmentHeadService.js";

// Import Department Head Styles
import "../styles/department-head.css";

// Import 10 Subviews
import DepartmentHeadDashboardOverviewView from "./department-head/DepartmentHeadDashboardOverviewView.jsx";
import DepartmentOverviewView from "./department-head/DepartmentOverviewView.jsx";
import DepartmentSkillMatrixView from "./department-head/DepartmentSkillMatrixView.jsx";
import DepartmentGapHeatmapView from "./department-head/DepartmentGapHeatmapView.jsx";
import WorkforceCapabilityView from "./department-head/WorkforceCapabilityView.jsx";
import LearningMentoringOverviewView from "./department-head/LearningMentoringOverviewView.jsx";
import RiskPriorityAlertsView from "./department-head/RiskPriorityAlertsView.jsx";
import DepartmentReportsAnalyticsView from "./department-head/DepartmentReportsAnalyticsView.jsx";
import DepartmentAnnouncementsView from "./department-head/DepartmentAnnouncementsView.jsx";
import DepartmentNotificationsView from "./department-head/DepartmentNotificationsView.jsx";

export const DH_NAV_GROUPS = [
  {
    category: "Strategic Overview",
    items: [
      { id: "overview", label: "Executive Dashboard", icon: "dashboard", path: "overview" },
      { id: "department", label: "Department & Teams", icon: "users", path: "department" },
      { id: "capability", label: "Workforce Capability", icon: "award", path: "capability" },
    ],
  },
  {
    category: "Competency Matrix & Heatmap",
    items: [
      { id: "skill-matrix", label: "Skill Matrix", icon: "clipboard", path: "skill-matrix" },
      { id: "heatmap", label: "Gap Heatmap", icon: "chart", path: "heatmap" },
      { id: "risks", label: "Risk & Priority Alerts", icon: "alert", path: "risks" },
    ],
  },
  {
    category: "Development & Governance",
    items: [
      { id: "learning-mentoring", label: "Learning & Mentoring", icon: "book", path: "learning-mentoring" },
      { id: "reports", label: "Reports & Analytics", icon: "file", path: "reports" },
      { id: "announcements", label: "Communications", icon: "message", path: "announcements" },
      { id: "notifications", label: "Notifications", icon: "bell", path: "notifications" },
    ],
  },
];

export const NAV_ITEMS = DH_NAV_GROUPS.flatMap((g) => g.items);

export default function DepartmentHeadDashboard() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const { tab } = useParams();

  const isAdmin = user?.role === "ADMIN";

  // Admin Department Selection state
  const [departments, setDepartments] = useState([]);
  const [selectedDeptId, setSelectedDeptId] = useState("");

  // Department Head assignment verification state
  const [unassignedState, setUnassignedState] = useState(false);
  const [checkingAssignment, setCheckingAssignment] = useState(!isAdmin);
  const [assignmentError, setAssignmentError] = useState("");

  // Active tab state synced with URL
  const [activeTab, setActiveTab] = useState(() => {
    if (!tab) return "overview";
    const found = NAV_ITEMS.find((n) => n.path === tab || n.id === tab);
    return found ? found.id : "overview";
  });

  useEffect(() => {
    if (tab) {
      const match = NAV_ITEMS.find((n) => n.path === tab || n.id === tab);
      if (match && match.id !== activeTab) {
        setActiveTab(match.id);
      }
    }
  }, [tab]);

  // If Admin, fetch all departments so admin can explicitly select which one to inspect
  useEffect(() => {
    if (isAdmin) {
      getDepartments()
        .then((depts) => {
          setDepartments(depts || []);
          if (depts && depts.length > 0 && !selectedDeptId) {
            setSelectedDeptId(String(depts[0].id));
          }
        })
        .catch(() => setDepartments([]));
    }
  }, [isAdmin]);

  // For Department Head: verify assignment safely using a single overview probe
  const verifyAssignment = async () => {
    try {
      setCheckingAssignment(true);
      setAssignmentError("");
      await getDepartmentHeadOverview();
      setUnassignedState(false);
    } catch (err) {
      if (err?.response?.status === 403 && err?.response?.data?.message?.includes("No authorized department assigned")) {
        setUnassignedState(true);
      } else {
        setAssignmentError(err?.response?.data?.message || err?.message || "Failed to verify department status.");
      }
    } finally {
      setCheckingAssignment(false);
    }
  };

  useEffect(() => {
    if (!isAdmin) {
      verifyAssignment();
    }
  }, [isAdmin]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    const item = NAV_ITEMS.find((n) => n.id === tabId);
    if (item) {
      navigate(`/department-head/${item.path}`, { replace: true });
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/login");
    } catch {
      navigate("/login");
    }
  };

  const activeItem = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  // Admin explicit department selector rendered in topbarExtra
  const adminDeptSelector = isAdmin ? (
    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
      <label style={{ fontSize: "12px", fontWeight: "600", color: "var(--dh-soft)" }}>
        Department:
      </label>
      <select
        value={selectedDeptId}
        onChange={(e) => setSelectedDeptId(e.target.value)}
        className="dh-select"
        style={{
          padding: "6px 12px",
          borderRadius: "6px",
          border: "1px solid var(--dh-border)",
          fontSize: "13px",
          fontWeight: "500",
          background: "#fff",
          cursor: "pointer",
        }}
      >
        <option value="">Select Department...</option>
        {departments.map((d) => (
          <option key={d.id} value={d.id}>
            {d.name} ({d.code})
          </option>
        ))}
      </select>
    </div>
  ) : null;

  // Determine active departmentId to pass down (number or undefined)
  const activeDeptId = isAdmin && selectedDeptId ? Number(selectedDeptId) : undefined;

  return (
    <DashboardLayout
      role="DEPARTMENT_HEAD"
      roleLabel={isAdmin ? "ADMINISTRATOR (DEPT HEAD VIEW)" : "DEPARTMENT HEAD LEADERSHIP"}
      user={user}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      navGroups={DH_NAV_GROUPS}
      topbarExtra={adminDeptSelector}
      onSignOut={handleSignOut}
      pageTitle={activeItem ? activeItem.label : "Department Head"}
    >
      <div className="dh-content" style={{ maxWidth: "100%", padding: 0 }}>
        {/* State 1: Checking assignment */}
        {checkingAssignment && (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <Icon name="refresh" className="spin" size={32} />
            <h4 style={{ marginTop: "12px", color: "var(--dh-soft)" }}>Verifying Department Leadership Assignment...</h4>
          </div>
        )}

        {/* State 2: Unassigned Department Head */}
        {!checkingAssignment && unassignedState && (
          <div className="dh-panel" style={{ maxWidth: "680px", margin: "40px auto", padding: "36px 32px" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "18px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "12px",
                  background: "#fffbeb",
                  border: "1px solid #fcd34d",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Icon name="alert" size={26} style={{ color: "#d97706" }} />
              </div>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: "20px", fontWeight: "700", color: "var(--dh-ink)", margin: "0 0 8px" }}>
                  Department Assignment Pending
                </h2>
                <p style={{ fontSize: "14px", color: "var(--dh-soft)", lineHeight: "1.6", margin: "0 0 16px" }}>
                  Your account holds <strong>Department Head</strong> leadership privileges, but is currently not assigned to head any department. To view department analytics, workforce capabilities, skill gap heatmaps, and risks, a platform administrator must assign your department.
                </p>

                <div
                  style={{
                    background: "#f8fafc",
                    borderRadius: "8px",
                    border: "1px solid var(--dh-border)",
                    padding: "14px 18px",
                    marginBottom: "20px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: "600",
                      color: "var(--dh-soft)",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      marginBottom: "8px",
                    }}
                  >
                    Account Identity
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "13.5px" }}>
                    <div><strong>Name:</strong> {user?.fullName || "—"}</div>
                    <div><strong>Email:</strong> {user?.email || "—"}</div>
                    <div><strong>Role:</strong> Department Head</div>
                    <div><strong>Status:</strong> <span style={{ color: "#d97706", fontWeight: "600" }}>Unassigned</span></div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                  <button
                    className="dh-btn dh-btn-primary"
                    onClick={verifyAssignment}
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
                  >
                    <Icon name="refresh" size={16} />
                    Check Assignment Status
                  </button>
                  <span style={{ fontSize: "13px", color: "var(--dh-soft)" }}>
                    If an administrator has recently assigned your department, click to refresh.
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* State 3: Non-403 Assignment Error */}
        {!checkingAssignment && !unassignedState && assignmentError && (
          <div style={{ padding: "20px" }}>
            <Alert type="danger" message={assignmentError} />
            <button className="dh-btn dh-btn-secondary" onClick={verifyAssignment} style={{ marginTop: "12px" }}>
              <Icon name="refresh" size={14} /> Retry Connection
            </button>
          </div>
        )}

        {/* State 4: Admin Prompt when no department selected */}
        {!checkingAssignment && isAdmin && !selectedDeptId && (
          <div className="dh-panel" style={{ textAlign: "center", padding: "60px 20px" }}>
            <Icon name="shield" size={48} style={{ color: "var(--dh-primary)", marginBottom: "16px" }} />
            <h2 style={{ fontSize: "20px", color: "var(--dh-ink)", marginBottom: "8px" }}>
              Platform Administrator Leadership Inspection
            </h2>
            <p style={{ fontSize: "14px", color: "var(--dh-soft)", maxWidth: "540px", margin: "0 auto 20px" }}>
              Select an enterprise department from the dropdown in the top bar to inspect its strategic competency metrics, heatmap, teams, and risks.
            </p>
          </div>
        )}

        {/* State 5: Active Subviews (Only mounted when assigned or when Admin has selected a department) */}
        {!checkingAssignment && !unassignedState && !assignmentError && (!isAdmin || selectedDeptId) && (
          <>
            {activeTab === "overview" && (
              <DepartmentHeadDashboardOverviewView
                onNavigateTab={handleSelectTab}
                departmentId={activeDeptId}
                onUnassignedError={() => setUnassignedState(true)}
              />
            )}
            {activeTab === "department" && (
              <DepartmentOverviewView
                onNavigateTab={handleSelectTab}
                departmentId={activeDeptId}
              />
            )}
            {activeTab === "skill-matrix" && (
              <DepartmentSkillMatrixView departmentId={activeDeptId} />
            )}
            {activeTab === "heatmap" && (
              <DepartmentGapHeatmapView departmentId={activeDeptId} />
            )}
            {activeTab === "capability" && (
              <WorkforceCapabilityView
                onNavigateTab={handleSelectTab}
                departmentId={activeDeptId}
              />
            )}
            {activeTab === "learning-mentoring" && (
              <LearningMentoringOverviewView departmentId={activeDeptId} />
            )}
            {activeTab === "risks" && (
              <RiskPriorityAlertsView departmentId={activeDeptId} />
            )}
            {activeTab === "reports" && (
              <DepartmentReportsAnalyticsView departmentId={activeDeptId} />
            )}
            {activeTab === "announcements" && (
              <DepartmentAnnouncementsView departmentId={activeDeptId} />
            )}
            {activeTab === "notifications" && (
              <DepartmentNotificationsView />
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
