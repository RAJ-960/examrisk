import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export const Route = createFileRoute("/student")({
  component: StudentLayout,
});

function StudentLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const role = localStorage.getItem("examrisk_role");
    if (!role || role === "teacher") {
      navigate({ to: "/", replace: true });
    }
  }, [navigate]);

  return <Outlet />;
}
