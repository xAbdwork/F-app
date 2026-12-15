import { FamilyDashboard } from "@/components/family-dashboard";
import { AuthGate } from "@/components/auth-gate";

export default function Home() {
  return <AuthGate><FamilyDashboard /></AuthGate>;
}
