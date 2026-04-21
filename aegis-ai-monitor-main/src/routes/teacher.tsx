import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/teacher")({
  component: TeacherLayout,
});

function TeacherLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const role = localStorage.getItem("examrisk_role");
    if (role !== "teacher") {
      navigate({ to: "/", replace: true });
    }
  }, [navigate]);

  return <Outlet />;
}
