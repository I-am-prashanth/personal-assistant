
import Navbar from "@/components/layout/Navbar";

export default function DashboardHeader({
  today,
}: {
  today: string;
}) {
  return (
    <header className="top">
      <p className="date">{today || "\u00A0"}</p>
      <Navbar />
    </header>
  );
}
